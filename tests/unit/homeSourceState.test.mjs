import assert from "node:assert/strict";
import test from "node:test";
import { mountNativeComponent } from "./nativeComponentHarness.mjs";

const failure = { isSuccess: false, statusCode: 408, response: null };
const success = (body) => ({
    isSuccess: true,
    statusCode: 200,
    response: { json: async () => body },
});
const settle = () => new Promise((resolve) => setImmediate(resolve));
const state = (id, value) => success({ state: value, dataSources: [{ id, state: value }] });

function mount() {
    const requests = [];
    const stateReads = [];
    const sources = {
        "home-1": { id: "source-1", name: "Broker" },
        "home-2": { id: "source-2", name: "Garage" },
        "home-3": null,
    };
    const get = (path, options) => {
        requests.push([path, options?.timeoutMs]);
        if (path.endsWith("/datasources"))
            return new Promise((resolve, reject) => stateReads.push({ resolve, reject }));
        if (path === "v1/homes/current") return Promise.resolve(success({ id: "home-1" }));
        const id = path.split("/").at(-1);
        return Promise.resolve(
            success({
                id,
                name: id,
                icon: "home",
                permissions: { owns: false, manages: true },
                dataSources: sources[id] ? [sources[id]] : [],
                location: { latitude: 0, longitude: 0 },
                rooms: [],
            }),
        );
    };
    const component = mountNativeComponent("src/contexts/domain/HomeProvider.tsx", {
        exportName: "HomeProvider",
        modules: {
            "../HttpClientProvider": { useHttpClient: () => ({ get }) },
            "@/utils/location": { getCurrentLocation: async () => null },
        },
    });
    const value = () => {
        component.render();
        return component.elements()[0].props.value;
    };
    return { value, source: () => value().current.dataSource, requests, stateReads, sources };
}

test("a home opens before its data source state arrives", async () => {
    const homes = mount();
    assert.equal(await homes.value().setCurrent("home-1"), true);
    assert.equal(homes.value().current.isOwner, false);
    assert.equal(homes.value().current.canManage, true);
    assert.equal(homes.source().name, "Broker");
    assert.equal(homes.source().state, "Checking");
    assert.deepEqual(homes.requests, [
        ["v2/homes/home-1", undefined],
        ["v1/homes/home-1/datasources", 30000],
    ]);

    homes.stateReads[0].resolve(state("source-1", "Working"));
    await settle();
    assert.equal(homes.source().state, "Working");
    assert.equal(homes.source().name, "Broker");
});

test("initialization and refresh finish without waiting for the state", async () => {
    const homes = mount();
    assert.equal(await homes.value().initializeCurrentHome(), true);
    assert.equal(homes.value().loading, false);
    assert.equal(homes.source().state, "Checking");

    assert.equal(await homes.value().refreshCurrent(), true);
    assert.equal(homes.value().loading, false);
    assert.equal(homes.stateReads.length, 2);

    homes.stateReads[1].reject(new Error("offline"));
    await settle();
    assert.equal(homes.source().state, "Empty");
    assert.equal(homes.value().loading, false);
    assert.equal(homes.value().error, "");
});

test("a live update wins over an older state response", async () => {
    const homes = mount();
    await homes.value().setCurrent("home-1");
    await homes.value().updateHomeDataSourceState("source-1", "Stopped");
    homes.stateReads[0].resolve(state("source-1", "Working"));
    await settle();
    assert.equal(homes.source().state, "Stopped");

    await homes.value().refreshCurrent({ background: true });
    await homes.value().updateHomeDataSourceState("source-other", "Error");
    homes.stateReads[1].resolve(state("source-1", "Working"));
    await settle();
    assert.equal(homes.source().state, "Working", "another source's update is not newer");
});

test("a failed first read is unavailable and a failed refresh keeps the known state", async () => {
    const homes = mount();
    await homes.value().setCurrent("home-1");
    homes.stateReads[0].resolve(failure);
    await settle();
    assert.equal(homes.source().state, "Empty");

    await homes.value().updateHomeDataSourceState("source-1", "Working");
    homes.sources["home-1"] = { id: "source-1", name: "Renamed broker" };
    await homes.value().refreshCurrent({ background: true });
    assert.equal(homes.source().state, "Working");
    assert.equal(homes.source().name, "Renamed broker");
    homes.stateReads[1].resolve(failure);
    await settle();
    assert.equal(homes.source().state, "Working");
});

test("malformed state bodies count as failed reads", async () => {
    for (const body of [
        null,
        {},
        { state: "Working" },
        { state: "Working", dataSources: [null, { id: "source-1" }] },
        { state: "Working", dataSources: [{ id: "source-9", state: "Working" }] },
    ]) {
        const homes = mount();
        await homes.value().setCurrent("home-1");
        homes.stateReads[0].resolve(success(body));
        await settle();
        assert.equal(homes.source().state, "Empty", JSON.stringify(body));
    }
});

test("a late state cannot change another home, and no source means no request", async () => {
    const homes = mount();
    await homes.value().setCurrent("home-1");
    await homes.value().setCurrent("home-2");
    homes.stateReads[0].resolve(state("source-1", "Working"));
    await settle();
    assert.equal(homes.source().id, "source-2");
    assert.equal(homes.source().state, "Checking");

    await homes.value().setCurrent("home-3");
    assert.equal(homes.source(), null);
    assert.equal(homes.stateReads.length, 2);
    homes.stateReads[1].resolve(state("source-2", "Working"));
    await settle();
    assert.equal(homes.source(), null);
});

test("a late state cannot change another source of the same home", async () => {
    const homes = mount();
    await homes.value().setCurrent("home-1");
    homes.sources["home-1"] = { id: "source-9", name: "" };
    await homes.value().refreshCurrent({ background: true });
    homes.stateReads[0].resolve(state("source-1", "Working"));
    await settle();
    assert.equal(homes.source().id, "source-9");
    assert.equal(homes.source().name, "");
    assert.equal(homes.source().state, "Checking");
    homes.stateReads[1].resolve(state("source-9", "Error"));
    await settle();
    assert.equal(homes.source().state, "Error");
});

test("a malformed home is not selected", async () => {
    const homes = mount();
    await homes.value().setCurrent("home-1");
    homes.sources["home-2"] = { id: "source-2" };
    assert.equal(await homes.value().setCurrent("home-2"), false);
    assert.equal(homes.value().current.id, "home-1");
});
