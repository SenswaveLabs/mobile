// Runs the Maestro flows against the backend and account from .env, with a dedicated Metro server.
// Usage: pnpm test:e2e --device <adb serial> [flow files]
//        pnpm test:e2e:full --device <adb serial>
import { spawn, spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { createRequire } from "node:module";
import { existsSync, readFileSync, realpathSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs, parseEnv } from "node:util";
import { TestData } from "./testData.mjs";

const METRO_PORT = 8082;
// The developer menu and its button open over a freshly cleared app and cover the screen.
const DEV_MENU_OFF =
    "__expo_disable_onboarding=1&__expo_disable_auto_launch=1&__expo_disable_fab=1";
const APP_ID = "com.develite.senswave";
const FLOWS = "tests/e2e/flows";
const JOURNEY = "tests/e2e/journey/journey.yaml";
const BROKER_COMPOSE = "tests/mqtt/docker-compose.yaml";
// The service in BROKER_COMPOSE. With this host in .env, the runner starts the broker itself.
const LOCAL_BROKER = "senswave-e2e-broker";
const root = join(dirname(fileURLToPath(import.meta.url)), "../..");

const { values, positionals } = parseArgs({
    options: { device: { type: "string" }, full: { type: "boolean", default: false } },
    allowPositionals: true,
});
if (!values.device) {
    console.error(
        "Pass --device <adb serial>. The flows erase the app's data on that device, so use a separate emulator.",
    );
    process.exit(2);
}

const flows = values.full ? [FLOWS, JOURNEY] : positionals.length ? positionals : [FLOWS];
const hasJourney = flows.some((flow) => flow.replaceAll("\\", "/").endsWith(JOURNEY));

const env = loadEnv();
const backend = hostUrl(env.EXPO_PUBLIC_SENSWAVE__API__URL);
await checkBackend();

const sdk = process.env.ANDROID_HOME;
const adbPath = sdk ? join(sdk, "platform-tools", "adb") : "adb";
const adb = (...args) =>
    spawnSync(adbPath, ["-s", values.device, ...args], { encoding: "utf8", timeout: 30_000 });
const installed = adb("shell", "pm", "path", APP_ID);
if (installed.error) fail(`adb does not respond: ${installed.error.message}`);
if (installed.status !== 0 || !installed.stdout.includes("package:")) {
    console.error(`${APP_ID} is not installed on ${values.device}. Install the debug APK first.`);
    process.exit(2);
}

const require = createRequire(realpathSync(join(root, "node_modules/expo/package.json")));
// Ctrl+C stops Maestro and Metro, which are in the same console. Stay alive to clean up.
process.on("SIGINT", () => {});
let metro;
let testData;
let startedBroker = false;
let exitCode = 1;

try {
    if (hasJourney) {
        startedBroker = startBroker();
        testData = new TestData(backend);
        await testData.signIn(env.E2E_USER_EMAIL, env.E2E_USER_PASSWORD);
        // An interrupted run may have left its data behind.
        await testData.cleanUp();
        await testData.requireSpace();
    }
    // The device reaches Metro through adb.
    const reversed = adb("reverse", `tcp:${METRO_PORT}`, `tcp:${METRO_PORT}`);
    if (reversed.status !== 0) throw new Error(`adb reverse failed: ${reversed.stderr}`);
    metro = spawn(
        process.execPath,
        [require.resolve("@expo/cli"), "start", "--dev-client", "--port", String(METRO_PORT)],
        {
            cwd: root,
            stdio: ["ignore", "ignore", "inherit"],
            env,
        },
    );
    await warmUpBundle();
    exitCode = await runMaestro();
} catch (error) {
    console.error(error);
} finally {
    // An app that keeps calling a stopped Metro server through adb blocks adb for every device.
    adb("shell", "am", "force-stop", APP_ID);
    adb("reverse", "--remove", `tcp:${METRO_PORT}`);
    metro?.kill();
    // Keep the result of the tests, but never report success when data was left behind.
    await testData?.cleanUp().catch((error) => {
        console.error("The test data was not removed:", error);
        exitCode ||= 1;
    });
    if (startedBroker) compose("down");
}
process.exit(exitCode);

// Variables that are already set win over .env, as they do in Expo.
function loadEnv() {
    const file = join(root, ".env");
    if (!existsSync(file)) fail("Create .env from .env.template first.");
    const merged = { ...parseEnv(readFileSync(file, "utf8")), ...process.env };
    const required = ["EXPO_PUBLIC_SENSWAVE__API__URL", "E2E_USER_EMAIL", "E2E_USER_PASSWORD"];
    if (hasJourney) {
        required.push(
            "E2E_BROKER_HOST",
            "E2E_BROKER_PORT",
            "E2E_BROKER_USERNAME",
            "E2E_BROKER_PASSWORD",
            "E2E_FRIEND_EMAIL",
            "E2E_FRIEND_PASSWORD",
        );
    }
    const missing = required.filter((name) => !merged[name]);
    if (missing.length) fail(`Set ${missing.join(", ")} in .env.`);
    if (merged.EXPO_PUBLIC_ENVIRONMENT !== "Development") {
        fail("The flows run only with EXPO_PUBLIC_ENVIRONMENT=Development.");
    }
    return merged;
}

function hostUrl(address) {
    const url = new URL(address);
    // The Android emulator uses this address for the computer it runs on.
    if (url.hostname === "10.0.2.2") url.hostname = "localhost";
    return url;
}

async function checkBackend() {
    const url = new URL("/api/version", backend);
    const ready = await fetch(url, { signal: AbortSignal.timeout(5000) }).then(
        (response) => response.ok,
        () => false,
    );
    if (!ready) fail(`The backend does not respond at ${url}. Start it or correct .env.`);
}

// Returns whether this run started the broker and has to stop it.
function startBroker() {
    if (env.E2E_BROKER_HOST !== LOCAL_BROKER) return false;
    const running = compose("ps", "--quiet", "--status", "running").stdout.trim() !== "";
    const result = compose("up", "--detach", "--wait");
    if (result.status !== 0) {
        throw new Error(`The test broker did not start: ${result.stderr || result.error}`);
    }
    return !running;
}

function compose(...args) {
    return spawnSync("docker", ["compose", "--file", BROKER_COMPOSE, ...args], {
        cwd: root,
        encoding: "utf8",
    });
}

function fail(message) {
    console.error(message);
    process.exit(2);
}

// Building the first bundle takes longer than the flows wait for a screen.
async function warmUpBundle() {
    const base = `http://localhost:${METRO_PORT}`;
    const deadline = Date.now() + 60_000;
    for (;;) {
        if (metro.exitCode !== null) throw new Error("Metro stopped before it was ready.");
        const ready = await fetch(`${base}/status`).then(
            (response) => response.ok,
            () => false,
        );
        if (ready) break;
        if (Date.now() > deadline) throw new Error("Metro did not start in 60 seconds.");
        await new Promise((resolve) => setTimeout(resolve, 500));
    }
    const manifest = await (
        await fetch(base, {
            headers: { "expo-platform": "android", accept: "application/expo+json" },
        })
    ).json();
    const bundle = await fetch(manifest.launchAsset.url);
    if (!bundle.ok) throw new Error(`Metro could not build the bundle: ${await bundle.text()}`);
    await bundle.arrayBuffer();
}

function runMaestro() {
    const child = spawn(["maestro", "--device", values.device, "test", ...flows].join(" "), {
        cwd: root,
        stdio: "inherit",
        // Maestro is a .bat file on Windows, which needs a shell.
        shell: true,
        env: {
            ...env,
            MAESTRO_CLI_NO_ANALYTICS: "1",
            MAESTRO_CLI_ANALYSIS_NOTIFICATION_DISABLED: "true",
            MAESTRO_DISABLE_UPDATE_CHECK: "true",
            // Maestro exposes MAESTRO_* variables to the flows.
            MAESTRO_DEV_CLIENT_URL: `exp+senswave://expo-development-client/?url=${encodeURIComponent(`http://localhost:${METRO_PORT}`)}&${DEV_MENU_OFF}`,
            MAESTRO_USER_EMAIL: env.E2E_USER_EMAIL,
            MAESTRO_USER_PASSWORD: env.E2E_USER_PASSWORD,
            MAESTRO_BROKER_HOST: env.E2E_BROKER_HOST,
            MAESTRO_BROKER_PORT: env.E2E_BROKER_PORT,
            MAESTRO_BROKER_TLS: env.E2E_BROKER_TLS,
            MAESTRO_BROKER_USERNAME: env.E2E_BROKER_USERNAME,
            MAESTRO_BROKER_PASSWORD: env.E2E_BROKER_PASSWORD,
            MAESTRO_FRIEND_EMAIL: env.E2E_FRIEND_EMAIL,
            MAESTRO_FRIEND_PASSWORD: env.E2E_FRIEND_PASSWORD,
            // Scripts run on this computer, not on the device.
            MAESTRO_API: new URL("/api/", backend).href,
            MAESTRO_RUN_ID: randomBytes(4).toString("hex"),
        },
    });
    return new Promise((resolve, reject) => {
        child.once("error", reject);
        child.once("exit", (code) => resolve(code ?? 1));
    });
}
