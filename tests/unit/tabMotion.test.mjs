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

function mountBar(labels, value, viewport) {
    const scrolls = [];
    const list = labels.map((label, index) => ({ key: `tab-${index}`, label }));
    const props = { items: list, value, onChange() {} };
    const bar = mountNativeComponent("src/components/common/BottomTabs.tsx", {
        props,
        modules: { ...theme, "@expo/vector-icons": { Ionicons: "Ionicons" } },
    });
    const scrollView = () => named(bar, "ScrollView")[0].props;
    const tabs = () => named(bar, "Pressable").filter((node) => node.props.onLayout);
    return {
        scrolls,
        tabs,
        scrollView,
        arrows: () => ["ChevronLeft", "ChevronRight"].filter((name) => named(bar, name).length),
        press: (name) =>
            named(bar, "Pressable")
                .find((node) => bar.elements(node).some((child) => child.type === name))
                .props.onPress(),
        drag: (x) => {
            scrollView().onScroll({ nativeEvent: { contentOffset: { x } } });
            bar.render();
        },
        select: (key) => {
            bar.render({ ...props, value: key });
            bar.flushEffects();
        },
        measure(widths) {
            scrollView().ref.current = { scrollTo: (target) => scrolls.push({ ...target }) };
            let x = 0;
            tabs().forEach((tab, index) => {
                tab.props.onLayout({ nativeEvent: { layout: { x, width: widths[index] } } });
                x += widths[index] + 4;
            });
            scrollView().onLayout({ nativeEvent: { layout: { width: viewport } } });
            scrollView().onContentSizeChange(Math.max(viewport, x - 4));
            bar.render();
            bar.flushEffects();
            bar.render();
        },
        limit: (index) => Object.assign({}, ...tabs()[index].props.style).maxWidth,
    };
}

test("names that fit keep their full length: nothing is cut, nothing scrolls", () => {
    const bar = mountBar(["Main", "Living room evening lights"], "tab-0", 360);
    bar.measure([142, 214]);
    assert.equal(bar.limit(1), undefined);
    assert.equal(bar.scrollView().scrollEnabled, false);
    assert.deepEqual(bar.arrows(), []);
});

test("a long name takes the space that short names leave before the bar scrolls", () => {
    const bar = mountBar(["Main", "A".repeat(64)], "tab-0", 360);
    bar.measure([62, 500]);
    assert.equal(bar.limit(1), 294);
    bar.measure([62, 294]);
    assert.equal(bar.limit(1), 294, "the cut name stays cut");
    assert.deepEqual(bar.arrows(), []);
});

test("many long names are cut, scroll, and keep the selected tab in view", () => {
    const names = ["Main", "Climate and heating", "Energy and costs", "Garden watering plan"];
    const bar = mountBar(names, "tab-3", 360);
    bar.measure([90, 170, 160, 400]);
    assert.equal(bar.limit(1), 144, "one long name cannot push the others away");
    bar.measure([90, 144, 144, 144]);
    assert.ok(
        bar.tabs().every((tab, index) => tab.props.accessibilityLabel === names[index]),
        "a screen reader gets the whole name",
    );
    assert.deepEqual(bar.scrolls.at(-1), { x: 174, animated: false }, "the end is in view");
    assert.ok(
        bar.scrolls.every((target) => !target.animated),
        "measuring never animates",
    );
    bar.drag(174);
    assert.deepEqual(bar.arrows(), ["ChevronLeft"]);
    bar.drag(80);
    assert.deepEqual(bar.arrows(), ["ChevronLeft", "ChevronRight"]);

    bar.select("tab-0");
    assert.deepEqual(bar.scrolls.at(-1), { x: 0, animated: true });
    bar.drag(0);
    assert.deepEqual(bar.arrows(), ["ChevronRight"]);
    bar.press("ChevronRight");
    assert.deepEqual(bar.scrolls.at(-1), { x: 174, animated: true }, "never past the end");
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
