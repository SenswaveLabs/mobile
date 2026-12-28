import assert from "node:assert/strict";
import test from "node:test";
import { mountNativeComponent } from "./nativeComponentHarness.mjs";

const settle = async () => {
    for (let index = 0; index < 5; index++) await new Promise((resolve) => setImmediate(resolve));
};

const LIFETIME_DAYS = 14;

// One device (secure storage) and one server whose refresh tokens expire, as in ASP.NET Identity.
function makeDevice(initial = {}) {
    const store = new Map(Object.entries(initial));
    let issued = 0;
    let today = 0;
    let latest = initial.refreshToken;
    const expires = new Map([[latest, LIFETIME_DAYS]]);
    const issue = () => {
        latest = `refresh-${++issued}`;
        expires.set(latest, today + LIFETIME_DAYS);
        return { tokenType: "Bearer", accessToken: `access-${issued}`, refreshToken: latest };
    };
    const reply = (status, body) => ({
        ok: status === 200,
        status,
        json: async () => body,
        text: async () => JSON.stringify(body),
    });
    const requests = [];
    const fetch = async (url, options) => {
        requests.push([new URL(url).pathname, JSON.parse(options.body)]);
        if (String(url).includes("auth/register")) return reply(200, {});
        if (String(url).includes("auth/login")) return reply(200, issue());
        const { refreshToken } = JSON.parse(options.body);
        return expires.get(refreshToken) > today ? reply(200, issue()) : reply(401, {});
    };
    const start = async () => {
        const provider = mountNativeComponent("src/contexts/SessionProvider.tsx", {
            exportName: "SessionProvider",
            props: { children: "session" },
            modules: {
                "expo-router": { useRouter: () => ({ replace: () => {} }) },
                "expo-secure-store": {
                    getItemAsync: async (key) => store.get(key) ?? null,
                    setItemAsync: async (key, value) => void store.set(key, value),
                    deleteItemAsync: async (key) => void store.delete(key),
                },
                "./ConfigurationProvider": {
                    useConfiguration: () => ({
                        getApiUrl: (path) => new URL(path, "https://api.example/"),
                        isAppCompatibleWithApi: async () => true,
                    }),
                },
            },
            timers: {
                setTimeout,
                clearTimeout,
                URL,
                AbortController,
                fetch,
                console: { debug() {}, info() {}, warn() {}, error() {} },
            },
        });
        provider.flushEffects();
        await settle();
        provider.render();
        return {
            session: () => provider.output().props.value,
            settle: async () => {
                await settle();
                provider.render();
            },
        };
    };
    return { store, requests, start, latest: () => latest, wait: (days) => (today += days) };
}

const remembered = { rememberMe: "remembered", refreshToken: "refresh-0" };

test("a remembered user who opens the app regularly stays signed in", async () => {
    const device = makeDevice(remembered);
    for (let restart = 1; restart <= 3; restart++) {
        device.wait(10);
        const app = await device.start();
        assert.equal(app.session().session.authenticated, true, `restart ${restart}`);
        assert.equal(app.session().rememberMe, true);
        assert.equal(device.store.get("refreshToken"), device.latest());
    }
});

test("the saved choice is restored when no token is stored", async () => {
    const device = makeDevice({ ...remembered, refreshToken: undefined });
    const app = await device.start();
    assert.equal(app.session().session.authenticated, false);
    assert.equal(app.session().rememberMe, true, "the checkbox shows the saved choice");
    await app.session().login("user@example.com", "password");
    await app.settle();
    assert.equal(device.store.get("refreshToken"), device.latest());
});

test("Google sign-in marks the running session as remembered", async () => {
    const device = makeDevice();
    const app = await device.start();
    await app.session().loginGoogle("id-token");
    await app.settle();
    assert.deepEqual(device.requests, [["/v2/auth/login/google", { token: "id-token" }]]);
    assert.equal(app.session().rememberMe, true);
    assert.equal((await device.start()).session().session.authenticated, true);
});

test("Google sign-in sends the ID token and rejects a sign-in without one", async () => {
    for (const [idToken, sent] of [
        ["id-token", ["id-token"]],
        [null, []],
    ]) {
        const tokens = [];
        const hook = mountNativeComponent("src/hooks/useGoogleSignIn.ts", {
            exportName: "useGoogleSignIn",
            modules: {
                "@react-native-google-signin/google-signin": {
                    GoogleSignin: {
                        hasPlayServices: async () => true,
                        signOut: async () => {},
                        signIn: async () => ({ type: "success", data: { idToken } }),
                    },
                    statusCodes: {},
                },
                "@/contexts/SessionProvider": {
                    useSession: () => ({
                        loginGoogle: async (token) => {
                            tokens.push(token);
                            return { isSuccess: true };
                        },
                    }),
                },
            },
        });
        const result = await hook.output().signIn();
        assert.deepEqual(tokens, sent);
        assert.equal(result.isSuccess, sent.length > 0);
    }
});

test("registration names the mobile app as its source", async () => {
    const device = makeDevice();
    const app = await device.start();
    const result = await app.session().register("user@example.com", "password");
    assert.equal(result.isSuccess, true);
    assert.deepEqual(device.requests, [
        [
            "/v2/auth/register",
            { email: "user@example.com", password: "password", source: "mobile" },
        ],
    ]);
});

test("a user who did not choose Remember me is not stored or signed in again", async () => {
    const device = makeDevice();
    const app = await device.start();
    await app.session().login("user@example.com", "password");
    await app.settle();
    assert.equal(app.session().session.authenticated, true);
    assert.equal(device.store.size, 0);
    assert.equal((await device.start()).session().session.authenticated, false);
});

test("a token refresh stores tokens only for a remembered user", async () => {
    const device = makeDevice();
    const app = await device.start();
    await app.session().login("user@example.com", "password");
    await app.settle();
    assert.equal(await app.session().refresh(), "access-2");
    await app.settle();
    assert.equal(app.session().session.accessToken, "access-2", "the running session continues");
    assert.equal(device.store.size, 0);

    const kept = makeDevice(remembered);
    const keptApp = await kept.start();
    await keptApp.session().refresh();
    assert.equal(kept.store.get("refreshToken"), kept.latest());
    assert.equal(kept.store.get("accessToken"), "access-2");
});

test("app start removes tokens an earlier version left for a user who is not remembered", async () => {
    const device = makeDevice({ refreshToken: "refresh-0", accessToken: "access-0" });
    const app = await device.start();
    assert.equal(app.session().session.authenticated, false);
    assert.equal(device.store.size, 0);
});
