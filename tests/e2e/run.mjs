// Runs the Maestro flows against a stub API and a dedicated Metro server.
// Usage: pnpm test:e2e --device <adb serial> [flow files]
import { spawn, spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { realpathSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { CONFIRMATION, startStubApi } from "./stubApi.mjs";

const API_PORT = 7079;
const METRO_PORT = 8082;
const APP_ID = "com.develite.senswave";
const root = join(dirname(fileURLToPath(import.meta.url)), "../..");

const { values, positionals } = parseArgs({
    options: { device: { type: "string" } },
    allowPositionals: true,
});
if (!values.device) {
    console.error(
        "Pass --device <adb serial>. The flows erase the app's data on that device, so use a separate emulator.",
    );
    process.exit(2);
}

const sdk = process.env.ANDROID_HOME;
const adb = sdk ? join(sdk, "platform-tools", "adb") : "adb";
const installed = spawnSync(adb, ["-s", values.device, "shell", "pm", "path", APP_ID], {
    encoding: "utf8",
});
if (installed.status !== 0 || !installed.stdout.includes("package:")) {
    console.error(`${APP_ID} is not installed on ${values.device}. Install the debug APK first.`);
    process.exit(2);
}

const require = createRequire(realpathSync(join(root, "node_modules/expo/package.json")));
// The device reaches this computer through adb, so it needs no network.
const adbReverse = (...args) =>
    spawnSync(adb, ["-s", values.device, "reverse", ...args], { encoding: "utf8" });
let api;
let metro;
let exitCode = 1;

try {
    for (const port of [API_PORT, METRO_PORT]) {
        const result = adbReverse(`tcp:${port}`, `tcp:${port}`);
        if (result.status !== 0) throw new Error(`adb reverse failed: ${result.stderr}`);
    }
    api = await startStubApi(API_PORT);
    metro = spawn(
        process.execPath,
        [require.resolve("@expo/cli"), "start", "--dev-client", "--port", String(METRO_PORT)],
        {
            cwd: root,
            stdio: ["ignore", "ignore", "inherit"],
            env: {
                ...process.env,
                EXPO_PUBLIC_ENVIRONMENT: "Development",
                EXPO_PUBLIC_MINIMAL_API_VERSION: "1.0.0",
                EXPO_PUBLIC_SENSWAVE__API__URL: `http://localhost:${API_PORT}`,
            },
        },
    );
    await warmUpBundle();
    exitCode = await runMaestro();
} catch (error) {
    console.error(error);
} finally {
    metro?.kill();
    api?.close();
    for (const port of [API_PORT, METRO_PORT]) adbReverse("--remove", `tcp:${port}`);
}
process.exit(exitCode);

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
    const query = (value) => encodeURIComponent(value);
    const flows = positionals.length ? positionals : ["tests/e2e/flows"];
    const child = spawn(["maestro", "--device", values.device, "test", ...flows].join(" "), {
        cwd: root,
        stdio: "inherit",
        // Maestro is a .bat file on Windows, which needs a shell.
        shell: true,
        env: {
            ...process.env,
            MAESTRO_CLI_NO_ANALYTICS: "1",
            MAESTRO_CLI_ANALYSIS_NOTIFICATION_DISABLED: "true",
            MAESTRO_DISABLE_UPDATE_CHECK: "true",
            // Maestro exposes MAESTRO_* variables to the flows.
            MAESTRO_DEV_CLIENT_URL: `exp+senswave://expo-development-client/?url=${query(`http://localhost:${METRO_PORT}`)}&disableOnboarding=1`,
            MAESTRO_CONFIRM_LINK: `${APP_ID}://confirmEmail?userId=${query(CONFIRMATION.userId)}&code=${query(CONFIRMATION.code)}`,
            MAESTRO_WRONG_CONFIRM_LINK: `${APP_ID}://confirmEmail?userId=${query(CONFIRMATION.userId)}&code=wrong`,
        },
    });
    return new Promise((resolve, reject) => {
        child.once("error", reject);
        child.once("exit", (code) => resolve(code ?? 1));
    });
}
