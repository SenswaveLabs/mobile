import assert from "node:assert/strict";
import test from "node:test";
import { mountNativeComponent } from "./nativeComponentHarness.mjs";

const settle = () => new Promise((resolve) => setImmediate(resolve));

function mountProvider(start, refreshedToken = "new") {
    const session = { authenticated: true, accessToken: "old" };
    const tokens = [];
    const waits = [];
    let refreshes = 0;
    class HubConnectionBuilder {
        withUrl(_url, options) {
            this.options = options;
            return this;
        }
        build() {
            return {
                onreconnecting: () => {},
                onreconnected: () => {},
                onclose: () => {},
                stop: async () => {},
                start: async () => {
                    const token = this.options.accessTokenFactory();
                    tokens.push(token);
                    await start(token);
                },
            };
        }
    }
    const provider = mountNativeComponent("src/contexts/SignalRProvider.tsx", {
        exportName: "SignalRProvider",
        props: { children: null },
        timers: { setTimeout: (callback) => waits.push(callback), clearTimeout: () => {} },
        modules: {
            "@microsoft/signalr": { HubConnectionBuilder },
            "./SessionProvider": {
                useSession: () => ({
                    session,
                    refresh: async () => {
                        refreshes++;
                        session.accessToken = refreshedToken ?? "";
                        session.authenticated = refreshedToken !== null;
                        return refreshedToken;
                    },
                }),
            },
            "./ConfigurationProvider": {
                useConfiguration: () => ({ getSignalRUrl: (path) => `http://api/${path}` }),
            },
        },
    });
    const retry = async () => {
        provider.render();
        waits.shift()();
        await settle();
        provider.render();
        provider.flushEffects();
        await settle();
    };
    provider.flushEffects();
    return { tokens, retry, refreshes: () => refreshes };
}

const negotiationError = (status) =>
    new Error(`Failed to complete negotiation with the server: Error: : Status code '${status}'`);

test("a 401 negotiation refreshes the token before the next connection attempt", async () => {
    const hub = mountProvider(async (token) => {
        if (token === "old") throw negotiationError(401);
    });
    await settle();
    assert.equal(hub.refreshes(), 1);
    await hub.retry();
    assert.deepEqual(hub.tokens, ["old", "new"]);
    assert.equal(hub.refreshes(), 1);
});

test("a rejected refresh stops connection attempts", async () => {
    const hub = mountProvider(async () => {
        throw negotiationError(401);
    }, null);
    await settle();
    await hub.retry();
    assert.deepEqual(hub.tokens, ["old"]);
    assert.equal(hub.refreshes(), 1);
});

test("other connection failures retry without refreshing the token", async () => {
    const hub = mountProvider(async () => {
        throw negotiationError(503);
    });
    await settle();
    await hub.retry();
    assert.deepEqual(hub.tokens, ["old", "old"]);
    assert.equal(hub.refreshes(), 0);
});
