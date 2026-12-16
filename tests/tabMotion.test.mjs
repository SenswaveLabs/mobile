import assert from "node:assert/strict";
import test from "node:test";
import { mountNativeComponent } from "./nativeComponentHarness.mjs";

const colors = { authPrimary: "amber", authForeground: "ink", authOnPrimary: "dark" };
const theme = { "@/contexts/ThemeProvider": { useTheme: () => ({ current: { colors } }) } };
const items = [
    { key: "devices", label: "Devices" },
    { key: "automations", label: "Automations" },
];
const named = (component, name) =>
    component.elements().filter((node) => node.type === name || node.type?.name === name);

test("bottom tabs move one measured pill and report each change once", () => {
    const changes = [];
    const props = { items, value: "devices", onChange: (key) => changes.push(key) };
    const bar = mountNativeComponent("src/components/common/BottomTabs.tsx", {
        props,
        modules: { ...theme, "@expo/vector-icons": { Ionicons: "Ionicons" } },
    });
    const tabs = () => named(bar, "Pressable");
    const filled = () =>
        tabs().map((tab) => tab.props.style.some((style) => style?.backgroundColor === "amber"));

    assert.equal(named(bar, "TabPill").length, 0);
    assert.deepEqual(filled(), [true, false], "the tab itself is filled before measuring");

    tabs()[0].props.onLayout({ nativeEvent: { layout: { x: 0, width: 150 } } });
    tabs()[1].props.onLayout({ nativeEvent: { layout: { x: 154, width: 170 } } });
    bar.render();
    assert.equal(named(bar, "TabPill")[0].props.frame.x, 0);
    assert.deepEqual(filled(), [false, false], "only the pill is filled once measured");

    tabs()[0].props.onPress();
    assert.deepEqual(changes, [], "the selected tab does nothing");
    tabs()[1].props.onPress();
    assert.deepEqual(changes, ["automations"]);

    bar.render();
    assert.equal(named(bar, "TabPill")[0].props.frame.x, 0, "a refused change returns the pill");
    bar.render({ ...props, value: "automations" });
    assert.equal(named(bar, "TabPill")[0].props.frame.x, 154);
    assert.equal(named(bar, "TabPill")[0].props.frame.width, 170);
});

test("the underline follows relative tab widths", () => {
    const line = mountNativeComponent("src/components/common/tabMotion.tsx", {
        exportName: "TabUnderline",
        props: { grow: [1, 3], index: 1, color: "ink" },
    });
    const style = Object.assign({}, ...named(line, "Animated.View")[0].props.style);
    assert.equal(style.left, "25%");
    assert.equal(style.width, "75%");
});

test("the first section appears in place and later ones enter", () => {
    const view = mountNativeComponent("src/components/common/tabMotion.tsx", {
        exportName: "SectionTransition",
        props: { section: "devices", from: "left", children: "list" },
    });
    const entering = () => named(view, "Animated.View")[0].props.entering;
    view.flushEffects();
    assert.equal(entering(), undefined);
    view.render({ section: "automations", from: "right", children: "list" });
    view.flushEffects();
    assert.ok(entering());
    view.render({ section: "devices", from: "left", children: "list" });
    assert.ok(entering(), "returning to the first section animates too");
});
