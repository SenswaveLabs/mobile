import assert from "node:assert/strict";
import test from "node:test";
import { mountNativeComponent } from "./nativeComponentHarness.mjs";

test("Initialize runs once for each home or connection, not for each state change", () => {
    const calls = [];
    const connection = { on() {}, off() {}, invoke: (...args) => calls.push(args) };
    const signalR = { data: { connection } };
    const homes = {
        current: { id: "home-1", dataSource: { id: "source-1", state: "Checking" } },
    };
    const component = mountNativeComponent("src/contexts/domain/LiveUpdateProvider.tsx", {
        exportName: "LiveUpdateProvider",
        modules: {
            "../SignalRProvider": { useSignalR: () => signalR },
            "./HomeProvider": { useHomes: () => homes },
            "../custom/DeviceProvider": { useDevice: () => ({}) },
            "../custom/DeviceListProvider": { useDeviceList: () => ({}) },
            "../custom/AutomationListProvider": { useAutomationList: () => ({}) },
        },
    });
    const update = (current) => {
        homes.current = current;
        component.render();
        component.flushEffects();
    };
    component.flushEffects();
    update({ ...homes.current, dataSource: { id: "source-1", state: "Working" } });
    assert.deepEqual(calls, [["Initialize", "home-1"]]);

    update({ id: "home-2", dataSource: null });
    assert.deepEqual(calls.at(-1), ["Initialize", "home-2"]);

    signalR.data = { connection: { ...connection } };
    update(homes.current);
    assert.equal(calls.length, 3, "a new connection joins the home again");
});
