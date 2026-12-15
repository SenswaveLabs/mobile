import assert from "node:assert/strict";
import test from "node:test";
import { mountNativeComponent } from "./nativeComponentHarness.mjs";

const theme = { useTheme: () => ({ current: { colors: {} } }) };

const source = (state) => ({ id: "source-a", name: "Broker", state });

function mountFrame({ device = {}, action = {}, dataSource = source("Connected"), ...props } = {}) {
    const sent = [];
    const hookProps = [];
    const full = {
        id: "device-a",
        name: "Desk lamp",
        tile: { type: "Switch", value: true },
        ...device,
    };
    const screen = mountNativeComponent("src/components/device/DevicePowerFrame.tsx", {
        props: {
            device: full,
            roomName: "Office",
            home: { id: "home-a", isOwner: true, dataSource },
            children: { type: "Dashboards", props: {} },
            ...props,
        },
        modules: {
            "expo-router": { Stack: { Screen: "StackScreen" } },
            "lucide-react-native": { Power: "Power" },
            "react-native-safe-area-context": { useSafeAreaInsets: () => ({ bottom: 24 }) },
            "@/contexts/ThemeProvider": theme,
            "@/components/common/Icon": "Icon",
            "@/components/device/dashboards/DashboardSourceNotice": "DashboardSourceNotice",
            "@/components/headers/DefaultHeader": "DefaultHeader",
            "@/hooks/useDeviceTileAction": {
                useDeviceTileAction: (options) => {
                    hookProps.push(options);
                    return {
                        value: options.tile.value,
                        pending: false,
                        feedback: "none",
                        send: (next) => sent.push(next),
                        ...action,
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
    const nodes = expand(screen.output());
    const header = nodes.find((node) => node.type === "StackScreen").props.options.header();
    const actions = header.props.trailing ? screen.elements(header.props.trailing) : [];
    return {
        sent,
        hookProps,
        header,
        dashboards: nodes.some((node) => node.type === "Dashboards"),
        notice: nodes.some((node) => node.type === "DashboardSourceNotice"),
        turnOn: nodes.find(
            (node) => node.type === "Pressable" && node.props.accessibilityRole === "switch",
        ),
        headerActions: actions.filter((node) => node.type === "Pressable").length,
        settings: actions.find((node) => node.props?.accessibilityLabel === "Device settings"),
    };
}

test("an off device shows only the power button, without dashboards or their tabs", () => {
    const off = mountFrame({
        device: { tile: { type: "Switch", value: false } },
        onSettings() {},
    });
    assert.equal(off.dashboards, false);
    assert.equal(off.header.props.subtitle, "Office");
    assert.ok(off.settings, "settings stay reachable");
    assert.equal(off.turnOn.props.accessibilityLabel, "Desk lamp power");
    off.turnOn.props.onPress();
    assert.deepEqual(off.sent, [true]);
});

test("an on device or a missing reading shows dashboards without a power control", () => {
    for (const value of [true, null]) {
        const mounted = mountFrame({
            device: { tile: { type: "Switch", value } },
            onSettings() {},
        });
        assert.equal(mounted.dashboards, true);
        assert.equal(mounted.turnOn, undefined);
        assert.equal(mounted.headerActions, 1, "the header holds settings only");
        assert.ok(mounted.settings);
        assert.equal(mounted.header.props.subtitle, "Office");
    }
});

test("other tile types keep their dashboards, even with a false value", () => {
    for (const type of ["Display", "Slider", "Options", "None"]) {
        const mounted = mountFrame({ device: { tile: { type, value: false } } });
        assert.equal(mounted.dashboards, true);
        assert.equal(mounted.turnOn, undefined);
        assert.equal(mounted.hookProps.length, 0, "no extra reads or subscriptions");
    }
});

test("offline devices, a dead data source and pending commands disable power", () => {
    const off = { tile: { type: "Switch", value: false } };
    const offline = mountFrame({ device: { ...off, presence: { value: false } } });
    assert.equal(offline.dashboards, true, "the screen's own offline message stays");
    assert.equal(offline.turnOn, undefined);
    assert.equal(offline.header.props.subtitle, "Offline · Office");
    assert.equal(offline.hookProps[0].inactive, true);

    const dead = mountFrame({ device: off, dataSource: source("Disconnected") });
    assert.equal(dead.turnOn.props.disabled, true);
    assert.equal(dead.notice, true, "explains why the button is off");
    assert.equal(dead.hookProps[0].inactive, true);

    const pending = mountFrame({ device: off, action: { pending: true, feedback: "spinner" } });
    assert.equal(pending.turnOn.props.disabled, true);
    assert.equal(pending.turnOn.props.accessibilityState.busy, true);
});

test("home tile and device screen both receive live updates, and one can leave", async () => {
    let onUpdate;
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
        },
    });
    provider.flushEffects();
    const { addDeviceTileCallback } = provider.output().props.value;
    const calls = [];
    addDeviceTileCallback("device-a", async () => calls.push("home"));
    const leave = addDeviceTileCallback("device-a", async () => calls.push("screen"));
    onUpdate("deviceTileActionUpdate", { deviceId: "device-a" });
    assert.deepEqual(calls, ["home", "screen"]);
    leave();
    onUpdate("deviceTileActionUpdate", { deviceId: "device-a" });
    assert.deepEqual(calls, ["home", "screen", "home"]);
});
