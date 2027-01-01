import assert from "node:assert/strict";
import test from "node:test";
import { mountNativeComponent } from "./nativeComponentHarness.mjs";

const theme = { useTheme: () => ({ current: { colors: {} } }) };

const source = (state) => ({ id: "source-a", name: "Broker", state });

const entering = { duration: () => entering, reduceMotion: () => "fade" };

function mountFrame({ device = {}, action = {}, dataSource = source("Connected"), ...props } = {}) {
    const sent = [];
    const refreshes = [];
    const hookProps = [];
    const state = { value: undefined, pending: false, feedback: "none", ...action };
    const full = {
        id: "device-a",
        name: "Desk lamp",
        tile: { type: "Switch", value: true },
        permissions: { acts: true },
        ...device,
    };
    const screen = mountNativeComponent("src/components/device/DevicePowerFrame.tsx", {
        props: {
            device: full,
            roomName: "Office",
            home: { id: "home-a", isOwner: true, dataSource },
            children: { type: "Dashboards", props: {} },
            onRefresh: async () => refreshes.push("refresh"),
            ...props,
        },
        modules: {
            "expo-router": { Stack: { Screen: "StackScreen" } },
            "lucide-react-native": { Power: "Power" },
            "react-native-reanimated": {
                __esModule: true,
                default: { View: "AnimatedView" },
                FadeIn: entering,
                ReduceMotion: { System: "system" },
            },
            "react-native-safe-area-context": { useSafeAreaInsets: () => ({ bottom: 24 }) },
            "@/contexts/ThemeProvider": theme,
            "@/components/common/Icon": "Icon",
            "@/components/device/dashboards/DashboardSourceNotice": "DashboardSourceNotice",
            "@/components/headers/DefaultHeader": "DefaultHeader",
            "@/hooks/useDeviceTileAction": {
                useDeviceTileAction: (options) => {
                    hookProps.push(options);
                    return {
                        ...state,
                        value: state.value ?? options.tile.value,
                        send: (next) => sent.push(next),
                    };
                },
            },
        },
    });
    // Expand this file's own function components; only what they render counts as shown.
    const expand = (node) => {
        if (Array.isArray(node)) return node.flatMap(expand);
        if (!node || typeof node !== "object") return [];
        if (typeof node.type === "function") return expand(node.type(node.props));
        return [node, ...expand([node.props?.children].flat(Infinity))];
    };
    // Hooks of expanded components share the harness cursor, so always render from the top.
    let tree = [];
    const render = () => {
        for (let pass = 0; pass < 2; pass++) {
            screen.render();
            tree = expand(screen.output());
            screen.flushEffects();
        }
    };
    render();
    const nodes = () => tree;
    const button = (label) =>
        nodes().find(
            (node) => node.type === "Pressable" && node.props.accessibilityLabel === label,
        );
    const header = () =>
        nodes()
            .find((node) => node.type === "StackScreen")
            .props.options.header();
    const actions = () => screen.elements(header().props.trailing ?? []);
    const has = (type) => nodes().some((node) => node.type === type);
    return {
        sent,
        refreshes,
        hookProps,
        state,
        render,
        text: () =>
            nodes()
                .filter((node) => node.type === "Text")
                .flatMap((node) => [node.props.children].flat())
                .join(" | "),
        header,
        dashboards: () => has("Dashboards"),
        notice: () => has("DashboardSourceNotice"),
        turnOn: () => button("Turn on Desk lamp"),
        noticeTurnOn: () => button("Turn on"),
        showDashboards: () => button("Show dashboards"),
        scroll: () => nodes().find((node) => node.type === "ScrollView"),
        settings: () =>
            actions().find((node) => node.props?.accessibilityLabel === "Device settings"),
        headerActions: () => actions().filter((node) => node.type === "Pressable").length,
    };
}

const off = { tile: { type: "Switch", value: false } };

test("an off device shows only the power button, without dashboards or their tabs", () => {
    const mounted = mountFrame({ device: off, onSettings() {} });
    assert.equal(mounted.dashboards(), false);
    assert.equal(mounted.header().props.subtitle, "Office");
    assert.ok(mounted.settings(), "settings stay reachable");
    mounted.turnOn().props.onPress();
    assert.deepEqual(mounted.sent, [true]);
});

test("dashboards can be opened while the device is off, without turning it on", () => {
    const mounted = mountFrame({ device: off });
    mounted.showDashboards().props.onPress();
    mounted.render();
    assert.equal(mounted.dashboards(), true);
    assert.match(mounted.text(), /This device is off/);
    assert.deepEqual(mounted.sent, []);
    mounted.noticeTurnOn().props.onPress();
    assert.deepEqual(mounted.sent, [true]);

    mounted.state.value = true;
    mounted.render();
    assert.doesNotMatch(mounted.text(), /This device is off/);
    mounted.state.value = false;
    mounted.render();
    assert.equal(mounted.dashboards(), false, "the next off starts at the power button again");
});

test("the power button stays until the command is accepted", () => {
    const mounted = mountFrame({ device: off });
    Object.assign(mounted.state, { value: true, pending: true });
    mounted.render();
    assert.equal(mounted.dashboards(), false, "a failure must not flash the dashboards");
    assert.match(mounted.text(), /Turning on/);
    assert.equal(mounted.turnOn().props.disabled, true);

    Object.assign(mounted.state, { value: false, pending: false });
    mounted.render();
    assert.ok(mounted.turnOn(), "rejected: back to the button");

    Object.assign(mounted.state, { value: true, pending: false });
    mounted.render();
    assert.equal(mounted.dashboards(), true, "accepted: dashboards open");
});

test("the off screen can be refreshed after a missed update", async () => {
    const mounted = mountFrame({ device: off });
    mounted.scroll().props.refreshControl.props.onRefresh();
    await new Promise((resolve) => setImmediate(resolve));
    assert.deepEqual(mounted.refreshes, ["refresh"]);
});

test("an on device or a missing reading shows dashboards without a power control", () => {
    for (const value of [true, null]) {
        const mounted = mountFrame({
            device: { tile: { type: "Switch", value } },
            onSettings() {},
        });
        assert.equal(mounted.dashboards(), true);
        assert.equal(mounted.turnOn(), undefined);
        assert.equal(mounted.headerActions(), 1, "the header holds settings only");
        assert.equal(mounted.header().props.subtitle, "Office");
    }
});

test("a person who may only view an off device sees its dashboards, not a dead power button", () => {
    const mounted = mountFrame({ device: { ...off, permissions: { acts: false } } });
    assert.equal(mounted.dashboards(), true);
    assert.equal(mounted.turnOn(), undefined);
});

test("other tile types keep their dashboards, even with a false value", () => {
    for (const type of ["Display", "Slider", "Options", "None"]) {
        const mounted = mountFrame({ device: { tile: { type, value: false } } });
        assert.equal(mounted.dashboards(), true);
        assert.equal(mounted.turnOn(), undefined);
        assert.equal(mounted.hookProps.length, 0, "no extra reads or subscriptions");
    }
});

test("offline devices and a dead data source cannot be turned on", () => {
    const offline = mountFrame({ device: { ...off, presence: { value: false } } });
    assert.equal(offline.dashboards(), true, "the screen's own offline message stays");
    assert.equal(offline.turnOn(), undefined);
    assert.equal(offline.header().props.subtitle, "Offline · Office");
    assert.equal(offline.hookProps[0].inactive, true);

    const dead = mountFrame({ device: off, dataSource: source("Disconnected") });
    assert.equal(dead.turnOn().props.disabled, true);
    assert.equal(dead.notice(), true, "explains why the button is off");
    assert.ok(dead.showDashboards(), "readings stay available");
    assert.equal(dead.hookProps[0].inactive, true);
});

test("device settings turn the device on or off with the Home tile's control", () => {
    const mount = (props = {}, home = { id: "home-a", dataSource: source("Connected") }) => {
        const hookProps = [];
        const section = mountNativeComponent(
            "src/components/device/settings/DevicePowerSection.tsx",
            {
                props: {
                    device: { id: "device-a", name: "Desk lamp", tile: { type: "Switch" } },
                    disabled: false,
                    ...props,
                },
                modules: {
                    "@/contexts/ThemeProvider": theme,
                    "@/contexts/domain/HomeProvider": { useHomes: () => ({ current: home }) },
                    "@/components/common/ContentSection": "ContentSection",
                    "@/components/device/tile/SwitchDeviceTile": "SwitchDeviceTile",
                    "@/hooks/useDeviceTileAction": {
                        useDeviceTileAction: (options) => {
                            hookProps.push(options);
                            return { value: true, error: "Couldn't change this device." };
                        },
                    },
                },
            },
        );
        const find = (type) => section.elements().find((node) => node.type === type);
        return {
            section,
            hookProps,
            control: section
                .elements(find("ContentSection").props.headerAction)
                .find((node) => node.type === "SwitchDeviceTile"),
            frame: find("ContentSection"),
        };
    };
    const ready = mount();
    assert.equal(ready.control.props.name, "Desk lamp power");
    assert.equal(ready.control.props.disablePress, false);
    assert.match(ready.section.text(), /Couldn't change this device/, "errors stay in the section");
    const down = mount({}, { id: "home-a", dataSource: source("Disconnected") });
    assert.equal(down.control.props.disablePress, true);
    assert.match(down.frame.props.helper, /disconnected/);
    assert.equal(down.hookProps[0].inactive, true);
});

test("home tile and device screen both receive live updates, and one can leave", async () => {
    let onUpdate;
    const calls = [];
    const provider = mountNativeComponent("src/contexts/domain/LiveUpdateProvider.tsx", {
        exportName: "LiveUpdateProvider",
        props: { children: "app" },
        modules: {
            "../SignalRProvider": {
                useSignalR: () => ({
                    data: {
                        connection: {
                            off() {},
                            invoke() {},
                            on: (name, callback) => {
                                if (name === "Update") onUpdate = callback;
                            },
                        },
                    },
                }),
            },
            "./HomeProvider": { useHomes: () => ({ current: { id: "home-a" } }) },
            "../custom/DeviceProvider": { useDevice: () => ({}) },
            "../custom/DeviceListProvider": { useDeviceList: () => ({}) },
            "../custom/AutomationListProvider": {
                useAutomationList: () => ({
                    refresh: async (homeId) => calls.push(`automations of ${homeId}`),
                }),
            },
        },
    });
    provider.flushEffects();
    const { addDeviceTileCallback } = provider.output().props.value;
    addDeviceTileCallback("device-a", async () => calls.push("home"));
    const leave = addDeviceTileCallback("device-a", async () => calls.push("screen"));
    onUpdate("deviceTileActionUpdate", { deviceId: "device-a" });
    assert.deepEqual(calls, ["home", "screen"]);
    leave();
    onUpdate("deviceTileActionUpdate", { deviceId: "device-a" });
    assert.deepEqual(calls, ["home", "screen", "home"]);

    onUpdate("automationRequiresReview", { homeId: "home-a", automationId: "automation-a" });
    assert.equal(calls.at(-1), "automations of home-a");
});
