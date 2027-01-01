import assert from "node:assert/strict";
import test from "node:test";
import { mountNativeComponent } from "./nativeComponentHarness.mjs";

// These tests cover the widget command hook and handlers only. View QA runs on Android.
function mountAction({
    widgetId = "widget-a",
    disabled = false,
    results = [],
    onFailure,
    onSuccess,
} = {}) {
    const requests = [];
    let focusEffect;
    let blur;
    const httpClient = {
        post: (path, body) => {
            requests.push([path, body]);
            return results.shift() ?? Promise.resolve({ isSuccess: true });
        },
    };
    const component = mountNativeComponent("src/hooks/useWidgetAction.ts", {
        props: { widgetId, disabled, onFailure, onSuccess },
        exportName: "useWidgetAction",
        modules: {
            "expo-router": { useFocusEffect: (callback) => (focusEffect = callback) },
            "@/contexts/HttpClientProvider": { useHttpClient: () => httpClient },
        },
    });
    return {
        component,
        requests,
        action: () => component.output(),
        focus: () => {
            blur = focusEffect?.();
        },
        blur: () => blur?.(),
    };
}

test("widget action preserves the exact command values and endpoint", async () => {
    for (const value of ["", true, "eco.mode", "#12aBcD", 42.5]) {
        const mounted = mountAction();
        mounted.focus();

        assert.equal(await mounted.action().send(value), true);
        assert.deepEqual(JSON.parse(JSON.stringify(mounted.requests)), [
            [`v1/devices/widgets/widget-a/action`, { value }],
        ]);
    }
});

test("widget action synchronously blocks duplicates and disabled controls", async () => {
    let resolve;
    const mounted = mountAction({
        results: [new Promise((done) => (resolve = done))],
    });
    mounted.focus();
    const first = mounted.action().send(1);
    assert.equal(await mounted.action().send(2), false);
    assert.equal(mounted.requests.length, 1);
    resolve({ isSuccess: true });
    assert.equal(await first, true);

    const disabled = mountAction({ disabled: true });
    disabled.focus();
    assert.equal(await disabled.action().send(true), false);
    assert.deepEqual(disabled.requests, []);
});

test("failed and thrown widget commands keep one inline retry path and release the lock", async () => {
    const mounted = mountAction({
        results: [
            Promise.resolve({ isSuccess: false }),
            Promise.reject(new Error("offline")),
            Promise.resolve({ isSuccess: true }),
        ],
    });
    mounted.focus();

    assert.equal(await mounted.action().send(false), false);
    mounted.component.render();
    assert.equal(mounted.action().error, "Couldn't control this widget. Try again.");
    assert.equal(mounted.action().pending, false);

    assert.equal(await mounted.action().send("on"), false);
    mounted.component.render();
    assert.equal(mounted.action().error, "Couldn't control this widget. Try again.");
    assert.equal(await mounted.action().send("on"), true);
    assert.equal(mounted.requests.length, 3);
});

test("a command without the right explains it instead of the general failure", async () => {
    const failures = [];
    const mounted = mountAction({
        results: [Promise.resolve({ isSuccess: false, statusCode: 403 })],
        onFailure: (failure) => failures.push(failure.message),
    });
    mounted.focus();

    assert.equal(await mounted.action().send(true), false);
    mounted.component.render();
    const expected = "You don't have permission to do this. Ask the home owner for access.";
    assert.equal(mounted.action().error, expected);
    assert.deepEqual(failures, [expected]);
});

test("a command to an operation without a topic says what to do", async () => {
    const mounted = mountAction({
        results: [
            Promise.resolve({
                isSuccess: false,
                statusCode: 409,
                response: { json: async () => ({ errors: [{ code: "OperationNotLinked" }] }) },
            }),
        ],
    });
    mounted.focus();
    assert.equal(await mounted.action().send(true), false);
    mounted.component.render();
    assert.match(mounted.action().error, /isn't linked to a topic/);
});

test("blur and widget identity changes suppress stale command results", async () => {
    let resolve;
    const mounted = mountAction({
        results: [new Promise((done) => (resolve = done)), Promise.resolve({ isSuccess: true })],
    });
    mounted.focus();
    const stale = mounted.action().send(1);
    mounted.blur();
    resolve({ isSuccess: false });
    assert.equal(await stale, false);
    mounted.component.render();
    assert.equal(mounted.action().error, "");

    mounted.component.render({ widgetId: "widget-b", disabled: false });
    mounted.component.flushEffects();
    mounted.focus();
    assert.equal(await mounted.action().send(2), true);
    assert.equal(mounted.requests[1][0], "v1/devices/widgets/widget-b/action");
});

test("changing widgets releases only the old action lock", async () => {
    let resolveOld;
    let resolveCurrent;
    const mounted = mountAction({
        results: [
            new Promise((done) => (resolveOld = done)),
            new Promise((done) => (resolveCurrent = done)),
        ],
    });
    mounted.focus();
    const oldAction = mounted.action().send(true);
    mounted.component.render({ widgetId: "widget-b", disabled: false });
    mounted.component.flushEffects();
    const currentAction = mounted.action().send(false);
    assert.equal(mounted.action().pending, true);

    resolveOld({ isSuccess: false });
    assert.equal(await oldAction, false);
    assert.equal(mounted.action().pending, true);
    resolveCurrent({ isSuccess: true });
    assert.equal(await currentAction, true);
    mounted.component.render();
    assert.equal(mounted.action().pending, false);
    assert.equal(mounted.requests.length, 2);
});

const widget = (type, configuration = {}) => ({
    id: "widget-a",
    name: "Test widget",
    type,
    configuration,
    updatedAtUtc: "",
    createdAtUtc: "",
});

const positionedWidget = { widgetId: "widget-a", row: 0, column: 0, rowSpan: 1, columnSpan: 1 };

const commonModules = {
    "@/contexts/ThemeProvider": {
        useTheme: () => ({ current: { colors: {} } }),
    },
    "@/styles/shadowStyles": { shadowStyles: { default: {} } },
    "@/components/common/Text": "Text",
    "@/components/common/Icon": "Icon",
    "@/components/common/Loading": "Loading",
    "@/components/common/Switch": { Switch: "Switch" },
};

const findElement = (component, predicate) => component.elements().find(predicate);
const settleHandler = async () => {
    for (let index = 0; index < 8; index++) await Promise.resolve();
};
const pressableWithLabel = (component, label) =>
    findElement(
        component,
        (element) => element.type === "Pressable" && element.props.accessibilityLabel === label,
    );

test("malformed Radio options render the existing unavailable widget fallback", () => {
    const radio = mountNativeComponent("src/components/device/widgets/widgets/RadioWidget.tsx", {
        props: {
            widget: widget("Radio", { options: { name: "invalid" } }),
            positionedWidget,
            disabled: false,
            pending: false,
            onAction: async () => true,
        },
        modules: {
            ...commonModules,
            "react-native-gesture-handler": { ScrollView: "GestureScrollView" },
            "./InvalidWidget": "InvalidWidget",
        },
    });
    assert.ok(radio.elements().some((element) => element.type === "InvalidWidget"));
});

test("five-column controls keep a full 48 dp inner target at 320 dp", () => {
    const width = (320 - 32 - 4 * 8) / 5;
    for (const type of ["Slider", "Switch", "Radio"]) {
        const component = mountNativeComponent(
            `src/components/device/widgets/widgets/${type}Widget.tsx`,
            {
                props: {
                    widget: widget(type, {
                        range: { min: 0, max: 100 },
                        step: 1,
                        options: [{ optionName: "eco", displayName: "Eco", icon: "leaf" }],
                        runtime: { value: 0 },
                    }),
                    positionedWidget,
                    disabled: false,
                    pending: false,
                    onAction: async () => true,
                },
                modules: {
                    ...commonModules,
                    "@/components/common/Slider": "Slider",
                    "react-native-gesture-handler": { ScrollView: "GestureScrollView" },
                },
            },
        );
        const frame = () =>
            findElement(component, (element) => typeof element.props.onLayout === "function");
        frame().props.onLayout({ nativeEvent: { layout: { width, height: 96 } } });
        component.render();
        const style = Object.assign({}, ...frame().props.style.filter(Boolean));
        const innerWidth =
            width -
            2 * (style.paddingHorizontal ?? style.padding ?? 0) -
            2 * (style.borderWidth ?? 0);
        assert.ok(innerWidth >= 48, `${type} keeps its complete control inside the tile`);
        if (type === "Radio") {
            const option = findElement(
                component,
                (element) => element.type?.name === "RadioDisplayOption",
            );
            assert.ok(option.props.itemWidth >= 48 && option.props.itemWidth <= innerWidth);
        }
    }
});

test("button and switch handlers preserve their command value types", async () => {
    const buttonActions = [];
    const button = mountNativeComponent("src/components/device/widgets/widgets/ButtonWidget.tsx", {
        props: {
            widget: widget("Button"),
            disabled: false,
            pending: false,
            onAction: async (value) => (buttonActions.push(value), true),
        },
        modules: commonModules,
    });
    pressableWithLabel(button, "Test widget").props.onPress();
    assert.deepEqual(buttonActions, [""]);

    const switchActions = [];
    const switchWidget = mountNativeComponent(
        "src/components/device/widgets/widgets/SwitchWidget.tsx",
        {
            props: {
                widget: widget("Switch", { runtime: { value: false } }),
                disabled: false,
                pending: false,
                onAction: async (value) => (switchActions.push(value), true),
            },
            modules: commonModules,
        },
    );
    pressableWithLabel(switchWidget, "Test widget").props.onPress();
    await settleHandler();
    assert.deepEqual(switchActions, [true]);
    switchWidget.render();
    assert.equal(
        pressableWithLabel(switchWidget, "Test widget").props.accessibilityState.checked,
        true,
    );
});

test("slider and radio handlers send the configured primitive values", async () => {
    const sliderActions = [];
    const sliderProps = {
        widget: widget("Slider", {
            range: { min: 0, max: 100 },
            step: 5,
            runtime: { value: 20 },
        }),
        disabled: false,
        pending: false,
        onAction: async (value) => (sliderActions.push(value), true),
    };
    const slider = mountNativeComponent("src/components/device/widgets/widgets/SliderWidget.tsx", {
        props: sliderProps,
        modules: {
            ...commonModules,
            "@/components/common/Slider": "Slider",
        },
    });
    findElement(slider, (element) => element.type === "Slider").props.onValueSlided(35);
    await settleHandler();
    assert.deepEqual(sliderActions, [35]);
    slider.render();
    assert.ok(pressableWithLabel(slider, "Test widget, 35"));
    assert.equal(
        findElement(slider, (element) => element.type === "Slider").props.initialValue,
        35,
        "the accepted value must remain the Slider's source when pending clears",
    );
    assert.equal(findElement(slider, (element) => element.type === "Slider").props.value, 35);
    slider.render({ ...sliderProps, pending: true });
    assert.equal(
        findElement(slider, (element) => element.type === "Slider").props.initialValue,
        35,
        "pending must not reset the native track behind its accepted readout",
    );
    assert.equal(findElement(slider, (element) => element.type === "Slider").props.value, 35);
    slider.render(sliderProps);
    assert.equal(
        findElement(slider, (element) => element.type === "Slider").props.initialValue,
        35,
    );
    findElement(slider, (element) => element.type === "Slider").props.onValueSlided(20);
    await settleHandler();
    slider.render();
    assert.deepEqual(sliderActions, [35, 20]);
    assert.equal(
        findElement(slider, (element) => element.type === "Slider").props.initialValue,
        20,
    );
    assert.equal(findElement(slider, (element) => element.type === "Slider").props.value, 20);

    const radioActions = [];
    const option = { optionName: "eco.mode", displayName: "Eco", icon: "leaf" };
    const radio = mountNativeComponent("src/components/device/widgets/widgets/RadioWidget.tsx", {
        props: {
            widget: widget("Radio", { options: [option], runtime: { value: "normal" } }),
            positionedWidget,
            disabled: false,
            pending: false,
            onAction: async (value) => (radioActions.push(value), true),
        },
        modules: {
            ...commonModules,
            "react-native-gesture-handler": { ScrollView: "GestureScrollView" },
        },
    });
    const container = findElement(
        radio,
        (element) => element.type === "View" && element.props.onLayout,
    );
    container.props.onLayout({ nativeEvent: { layout: { width: 160, height: 96 } } });
    radio.render();
    const optionView = findElement(radio, (element) => element.type?.name === "RadioDisplayOption");
    optionView.props.onPress(option);
    await settleHandler();
    assert.deepEqual(radioActions, ["eco.mode"]);
    radio.render();
    assert.equal(
        findElement(radio, (element) => element.type?.name === "RadioDisplayOption").props
            .isSelected,
        true,
    );
});

const colorModules = {
    ...commonModules,
    "lucide-react-native": { Pencil: "Pencil" },
    "@/components/common/ColorPickerField": "ColorPickerField",
    "reanimated-color-picker": {
        __esModule: true,
        default: "ColorPicker",
        BrightnessSlider: "BrightnessSlider",
        HueCircular: "HueCircular",
        Preview: "Preview",
    },
};

test("Color confirms the exact hex value and leaves removal to the layout editor", async () => {
    const actions = [];
    const color = mountNativeComponent("src/components/device/widgets/widgets/ColorWidget.tsx", {
        props: {
            widget: widget("Color", { runtime: { value: "#000000" } }),
            disabled: false,
            pending: false,
            onAction: async (value) => (actions.push(value), true),
        },
        modules: colorModules,
    });
    const editor = () => findElement(color, (element) => element.type === "ColorPickerField");
    assert.equal(editor().props.variant, "tile");
    assert.equal(editor().props.value, "#000000");
    assert.deepEqual(actions, []);
    assert.equal(await editor().props.onConfirm("#Ab12Ef"), true);
    color.render();
    assert.equal(editor().props.value, "#Ab12Ef");
    assert.deepEqual(actions, ["#Ab12Ef"]);
});

test("a rejected slider action restores a newer reported value received while pending", async () => {
    const actions = [];
    let resolveCommand;
    let commandResponse = Promise.resolve(true);
    const props = {
        widget: widget("Slider", {
            range: { min: 0, max: 100 },
            step: 5,
            runtime: { value: 20 },
        }),
        disabled: false,
        pending: false,
        onAction: (value) => (actions.push(value), commandResponse),
    };
    const slider = mountNativeComponent("src/components/device/widgets/widgets/SliderWidget.tsx", {
        props,
        modules: {
            ...commonModules,
            "@/components/common/Slider": "Slider",
        },
    });
    slider.flushEffects();

    commandResponse = new Promise((resolve) => (resolveCommand = resolve));
    const submit = findElement(slider, (element) => element.type === "Slider").props.onValueSlided;
    const pendingAction = submit(35);
    const reportedProps = {
        ...props,
        widget: widget("Slider", {
            range: { min: 0, max: 100 },
            step: 5,
            runtime: { value: 50 },
        }),
        pending: true,
    };
    slider.render(reportedProps);
    slider.flushEffects();
    slider.render(reportedProps);
    resolveCommand(false);
    await pendingAction;
    slider.render(reportedProps);

    assert.deepEqual(actions, [35]);
    const control = findElement(slider, (element) => element.type === "Slider");
    assert.equal(control.props.initialValue, 50);
    assert.equal(control.props.value, 50);
    assert.ok(pressableWithLabel(slider, "Test widget, 50"));
});

test("Display and InvalidWidget are read-only", () => {
    const display = mountNativeComponent(
        "src/components/device/widgets/widgets/DisplayWidgets.tsx",
        {
            props: {
                widget: widget("Display", { runtime: { value: "21", unit: "°C" } }),
                disabled: false,
            },
            modules: commonModules,
        },
    );
    const displayControl = findElement(display, (element) => element.type === "Pressable");
    assert.equal(displayControl.props.accessibilityRole, "text");
    assert.equal(displayControl.props.onPress, undefined);
    assert.equal(displayControl.props.accessibilityActions, undefined);

    const invalid = mountNativeComponent(
        "src/components/device/widgets/widgets/InvalidWidget.tsx",
        {
            props: {
                widget: widget("Invalid"),
            },
            modules: commonModules,
        },
    );
    assert.equal(
        findElement(invalid, (element) => element.type === "Pressable"),
        undefined,
    );
    assert.ok(
        findElement(
            invalid,
            (element) => element.props.accessibilityLabel === "Test widget: unavailable",
        ),
    );
});

test("Display keeps zero and missing readings visible with the configured unit", () => {
    for (const [value, expected] of [
        [0, "0 °C"],
        [null, "—"],
        [undefined, "—"],
    ]) {
        const display = mountNativeComponent(
            "src/components/device/widgets/widgets/DisplayWidgets.tsx",
            {
                props: {
                    widget: widget("Display", { runtime: { value }, unit: "°C" }),
                    disabled: false,
                },
                modules: commonModules,
            },
        );
        const control = findElement(display, (element) => element.type === "Pressable");
        assert.equal(control.props.accessibilityLabel, `Test widget: ${expected}`);
        assert.ok(
            display
                .elements()
                .some(
                    (element) =>
                        element.type === "Text" &&
                        element.props.children.flat(Infinity).join("").includes(expected),
                ),
            `${expected} must be visible, not only announced`,
        );
    }
});

test("rejected Color confirmation keeps the reported color and forwards inline feedback", async () => {
    const actions = [];
    const props = {
        widget: widget("Color", { runtime: { value: "#000000" } }),
        disabled: false,
        pending: false,
        error: "Couldn't control this widget. Try again.",
        onAction: async (value) => (actions.push(value), false),
    };
    const color = mountNativeComponent("src/components/device/widgets/widgets/ColorWidget.tsx", {
        props,
        modules: colorModules,
    });
    const editor = () => findElement(color, (element) => element.type === "ColorPickerField");
    assert.equal(await editor().props.onConfirm("#aBcDeF"), false);
    color.render();
    assert.equal(editor().props.value, "#000000");
    assert.match(editor().props.error, /Try again/);
    assert.deepEqual(actions, ["#aBcDeF"]);
});

test("Radio keeps vertical options reachable and ignores the selected option", async () => {
    const actions = [];
    const option = { optionName: "eco.mode", displayName: "Eco", icon: "leaf" };
    const radio = mountNativeComponent("src/components/device/widgets/widgets/RadioWidget.tsx", {
        props: {
            widget: widget("Radio", { options: [option], runtime: { value: "eco.mode" } }),
            positionedWidget: { ...positionedWidget, rowSpan: 3 },
            disabled: false,
            pending: false,
            onAction: async (value) => (actions.push(value), true),
        },
        modules: {
            ...commonModules,
            "react-native-gesture-handler": { ScrollView: "GestureScrollView" },
        },
    });
    findElement(
        radio,
        (element) => element.type === "View" && element.props.onLayout,
    ).props.onLayout({ nativeEvent: { layout: { width: 66, height: 96 } } });
    radio.render();
    const scroller = findElement(radio, (element) => element.type === "GestureScrollView");
    assert.equal(scroller.props.horizontal, false);
    assert.equal(scroller.props.contentContainerStyle.flexDirection, "column");

    const optionView = findElement(radio, (element) => element.type?.name === "RadioDisplayOption");
    optionView.props.onPress(option);
    await settleHandler();
    assert.deepEqual(actions, []);
    const control = radio
        .elements(optionView.type(optionView.props))
        .find((element) => element.type === "Pressable");
    const style = Object.assign({}, ...control.props.style);
    assert.equal(control.props.accessibilityRole, "radio");
    assert.ok(style.minWidth >= 48);
    assert.ok(style.minHeight >= 48);
});

const radioLayout = ({ count, width, height, columnSpan, rowSpan, fontScale = 1 }) => {
    const options = Array.from({ length: count }, (_, index) => ({
        optionName: `option-${index}`,
        displayName: `Option ${index}`,
        icon: "bulb-outline",
    }));
    const radio = mountNativeComponent("src/components/device/widgets/widgets/RadioWidget.tsx", {
        props: {
            widget: widget("Radio", { options, runtime: { value: "option-0" } }),
            positionedWidget: { ...positionedWidget, columnSpan, rowSpan },
            disabled: false,
            pending: false,
            onAction: async () => true,
        },
        modules: {
            ...commonModules,
            "react-native": {
                View: "View",
                Text: "Text",
                Pressable: "Pressable",
                ActivityIndicator: "ActivityIndicator",
                StyleSheet: { create: (value) => value },
                useWindowDimensions: () => ({ width: 390, height: 844, scale: 1, fontScale }),
            },
            "react-native-gesture-handler": { ScrollView: "GestureScrollView" },
        },
    });
    findElement(
        radio,
        (element) => element.type === "View" && element.props.onLayout,
    ).props.onLayout({ nativeEvent: { layout: { width, height } } });
    radio.render();
    const view = findElement(radio, (element) => element.type?.name === "RadioDisplayOption");
    const badge = radio
        .elements(view.type(view.props))
        .filter((element) => element.type === "View")
        .map((element) => Object.assign({}, ...[element.props.style].flat()))
        .find((style) => style.borderRadius);
    return {
        named: radio
            .elements()
            .some(
                (element) =>
                    element.type === "Text" &&
                    [element.props.children].flat().includes("Test widget"),
            ),
        badge: badge.width,
        itemHeight: view.props.itemHeight,
        scrolls: findElement(radio, (element) => element.type === "GestureScrollView").props
            .scrollEnabled,
    };
};

test("Radio shows its name when height allows and keeps badges between 32 and 48 dp", () => {
    const oneRow = radioLayout({ count: 4, width: 288, height: 96, columnSpan: 4, rowSpan: 1 });
    assert.equal(oneRow.named, true, "a one-row tile fits the name");
    assert.ok(oneRow.badge >= 32 && oneRow.badge <= 48);
    assert.ok(oneRow.itemHeight >= 48);

    const tall = radioLayout({ count: 2, width: 288, height: 200, columnSpan: 4, rowSpan: 2 });
    assert.equal(tall.named, true);
    assert.equal(tall.badge, 48);
});

test("Radio drops its name before squeezing or scrolling the options", () => {
    const tight = radioLayout({ count: 3, width: 66, height: 200, columnSpan: 1, rowSpan: 2 });
    assert.equal(tight.named, false);
    assert.equal(tight.scrolls, false);
    assert.ok(tight.itemHeight >= 52);

    const scrolling = radioLayout({ count: 6, width: 66, height: 200, columnSpan: 1, rowSpan: 2 });
    assert.equal(scrolling.named, true, "a list that scrolls anyway keeps the name");
    assert.equal(scrolling.scrolls, true);

    const largeText = radioLayout({
        count: 4,
        width: 288,
        height: 96,
        columnSpan: 4,
        rowSpan: 1,
        fontScale: 1.3,
    });
    assert.equal(largeText.named, false, "large text leaves the row to the options");
});

test("Radio keeps only icons when there is very little room", () => {
    const layout = ({ count, width, height, columnSpan, rowSpan }) => {
        const options = Array.from({ length: count }, (_, index) => ({
            optionName: `option-${index}`,
            displayName: `Option ${index}`,
            icon: "bulb-outline",
        }));
        const radio = mountNativeComponent(
            "src/components/device/widgets/widgets/RadioWidget.tsx",
            {
                props: {
                    widget: widget("Radio", { options, runtime: { value: "option-0" } }),
                    positionedWidget: { ...positionedWidget, columnSpan, rowSpan },
                    disabled: false,
                    pending: false,
                    onAction: async () => true,
                },
                modules: {
                    ...commonModules,
                    "react-native-gesture-handler": { ScrollView: "GestureScrollView" },
                },
            },
        );
        findElement(
            radio,
            (element) => element.type === "View" && element.props.onLayout,
        ).props.onLayout({ nativeEvent: { layout: { width, height } } });
        radio.render();
        const [option] = radio
            .elements()
            .filter((element) => element.type?.name === "RadioDisplayOption");
        const nodes = radio.elements(option.type(option.props));
        return {
            labelled: nodes.some((node) => node.type === "Text"),
            name: nodes.find((node) => node.type === "Pressable").props.accessibilityLabel,
            scrolls: findElement(radio, (node) => node.type === "GestureScrollView").props
                .scrollEnabled,
        };
    };
    const iconsOnly = { labelled: false, name: "Option 0", scrolls: false };
    assert.deepEqual(
        layout({ count: 4, width: 288, height: 50, columnSpan: 4, rowSpan: 1 }),
        iconsOnly,
        "too short for labels",
    );
    assert.deepEqual(
        layout({ count: 4, width: 240, height: 96, columnSpan: 3, rowSpan: 1 }),
        iconsOnly,
        "too narrow for labels",
    );
    assert.deepEqual(
        layout({ count: 3, width: 66, height: 180, columnSpan: 1, rowSpan: 2 }),
        iconsOnly,
        "a column drops labels instead of scrolling",
    );
    assert.equal(
        layout({ count: 4, width: 360, height: 58, columnSpan: 5, rowSpan: 1 }).labelled,
        true,
        "a dense full-width row still fits labels",
    );
});

test("Radio fits every option without scrolling", () => {
    const options = ["White", "Color", "RGB", "Load"].map((name) => ({
        optionName: name.toLowerCase(),
        displayName: name,
        icon: "bulb-outline",
    }));
    const radio = mountNativeComponent("src/components/device/widgets/widgets/RadioWidget.tsx", {
        props: {
            widget: widget("Radio", { options, runtime: { value: "white" } }),
            positionedWidget: { ...positionedWidget, columnSpan: 4, rowSpan: 1 },
            disabled: false,
            pending: false,
            onAction: async () => true,
        },
        modules: {
            ...commonModules,
            "react-native-gesture-handler": { ScrollView: "GestureScrollView" },
        },
    });
    findElement(
        radio,
        (element) => element.type === "View" && element.props.onLayout,
    ).props.onLayout({ nativeEvent: { layout: { width: 288, height: 96 } } });
    radio.render();
    const views = radio.elements().filter((element) => element.type?.name === "RadioDisplayOption");
    assert.equal(views.length, 4);
    const contentWidth = 288 - 18;
    const used = views.reduce((sum, view) => sum + view.props.itemWidth, 0) + 3 * 8;
    assert.ok(used <= contentWidth + 0.01, "all four options fit the tile width");
    const scroller = findElement(radio, (element) => element.type === "GestureScrollView");
    assert.equal(scroller.props.scrollEnabled, false);
    assert.equal(scroller.props.showsHorizontalScrollIndicator, false);
    const control = radio
        .elements(views[0].type(views[0].props))
        .find((element) => element.type === "Pressable");
    const style = Object.assign({}, ...control.props.style);
    assert.notEqual(style.flexDirection, "row", "icon sits above its name");
});

test("a pending Button keeps its action name visible", () => {
    const button = mountNativeComponent("src/components/device/widgets/widgets/ButtonWidget.tsx", {
        props: {
            widget: widget("Button"),
            disabled: false,
            pending: true,
            onAction: async () => true,
        },
        modules: commonModules,
    });
    const control = pressableWithLabel(button, "Test widget");
    assert.equal(control.props.disabled, true);
    assert.equal(control.props.accessibilityState.busy, true);
    assert.ok(
        button
            .elements()
            .some(
                (element) =>
                    element.type === "Text" && element.props.children.includes("Test widget"),
            ),
    );
});

test("WidgetView publishes non-color failures without changing widget bounds", async () => {
    const failures = [];
    let focusEffect;
    const view = mountNativeComponent("src/components/device/widgets/WidgetView.tsx", {
        props: {
            calculatedWidget: widget("Button"),
            positionedWidget,
            itemWidth: 96,
            itemHeight: 96,
            gap: 8,
            disabled: false,
            onFailure: (failure) => failures.push(failure),
        },
        modules: {
            "expo-router": { useFocusEffect: (callback) => (focusEffect = callback) },
            "@/contexts/HttpClientProvider": {
                useHttpClient: () => ({ post: async () => ({ isSuccess: false }) }),
            },
            "@/components/ui/alert": { Alert: "Alert", AlertDescription: "AlertDescription" },
            "lucide-react-native": { CircleAlert: "CircleAlert" },
            "./widgets/ButtonWidget": "ButtonWidget",
            "./widgets/DisplayWidgets": "DisplayWidget",
            "./widgets/InvalidWidget": "InvalidWidget",
            "./widgets/SwitchWidget": "SwitchWidget",
            "./widgets/SliderWidget": "SliderWidget",
            "./widgets/ColorWidget": "ColorWidget",
            "./widgets/RadioWidget": "RadioWidget",
        },
    });
    focusEffect?.();
    view.flushEffects();
    const bounds = JSON.stringify(view.output().props.style);
    const renderer = findElement(view, (element) => element.type?.name === "RenderInternalWidget");
    assert.equal(await renderer.type(renderer.props).props.onAction(""), false);
    view.render();
    assert.equal(failures.length, 1);
    assert.equal(JSON.stringify(view.output().props.style), bounds);
    assert.equal(
        view.elements().some((element) => element.type === "Alert"),
        false,
    );
});

test("WidgetView keeps Color command errors in its editor only", async () => {
    const failures = [];
    let focusEffect;
    const view = mountNativeComponent("src/components/device/widgets/WidgetView.tsx", {
        props: {
            calculatedWidget: widget("Color"),
            positionedWidget,
            itemWidth: 96,
            itemHeight: 96,
            gap: 8,
            onFailure: (failure) => failures.push(failure),
        },
        modules: {
            "expo-router": { useFocusEffect: (callback) => (focusEffect = callback) },
            "@/contexts/HttpClientProvider": {
                useHttpClient: () => ({ post: async () => ({ isSuccess: false }) }),
            },
            "./widgets/ButtonWidget": "ButtonWidget",
            "./widgets/DisplayWidgets": "DisplayWidget",
            "./widgets/InvalidWidget": "InvalidWidget",
            "./widgets/SwitchWidget": "SwitchWidget",
            "./widgets/SliderWidget": "SliderWidget",
            "./widgets/ColorWidget": "ColorWidget",
            "./widgets/RadioWidget": "RadioWidget",
        },
    });
    focusEffect?.();
    view.flushEffects();
    const renderer = findElement(view, (element) => element.type?.name === "RenderInternalWidget");
    await renderer.type(renderer.props).props.onAction("#123456");
    view.render();
    assert.deepEqual(failures, []);
    assert.match(
        findElement(view, (element) => element.type?.name === "RenderInternalWidget").props.error,
        /Try again/,
    );
    assert.equal(
        view.elements().some((element) => element.type === "Alert"),
        false,
    );
});

test("failed actions publish an exact retry that cannot repeat or outlive a newer command", async () => {
    const failures = [];
    let successes = 0;
    let resolve;
    const mounted = mountAction({
        onFailure: (failure) => failures.push(failure),
        onSuccess: () => successes++,
        results: [Promise.resolve({ isSuccess: false }), new Promise((done) => (resolve = done))],
    });
    mounted.focus();
    assert.equal(await mounted.action().send("#aBc123"), false);
    assert.equal(failures.length, 1);
    assert.match(failures[0].message, /Try again/);
    const first = failures[0].retry();
    assert.equal(await failures[0].retry(), false);
    assert.deepEqual(JSON.parse(JSON.stringify(mounted.requests[1])), [
        "v1/devices/widgets/widget-a/action",
        { value: "#aBc123" },
    ]);
    resolve({ isSuccess: true });
    assert.equal(await first, true);
    assert.equal(successes, 1);
    assert.equal(await failures[0].retry(), false);
    assert.equal(mounted.requests.length, 2);
});

test("retry is invalid after blur, identity change or a disabled interval", async () => {
    for (const invalidate of [
        (mounted) => mounted.blur(),
        (mounted) => {
            mounted.component.render({ widgetId: "widget-b", disabled: false });
            mounted.component.flushEffects();
        },
        (mounted) => {
            mounted.component.render({ widgetId: "widget-a", disabled: true });
            mounted.component.flushEffects();
            mounted.component.render({ widgetId: "widget-a", disabled: false });
            mounted.component.flushEffects();
        },
    ]) {
        const failures = [];
        const mounted = mountAction({
            onFailure: (failure) => failures.push(failure),
            results: [Promise.resolve({ isSuccess: false })],
        });
        mounted.focus();
        await mounted.action().send(false);
        invalidate(mounted);
        assert.equal(await failures[0].retry(), false);
        assert.equal(mounted.requests.length, 1);
    }
});

test("a command finishing after access is disabled publishes no failure or success", async () => {
    for (const isSuccess of [false, true]) {
        let resolve;
        const failures = [],
            successes = [];
        const mounted = mountAction({
            onFailure: (failure) => failures.push(failure),
            onSuccess: () => successes.push(true),
            results: [new Promise((done) => (resolve = done))],
        });
        mounted.focus();
        const send = mounted.action().send(0);
        mounted.component.render({
            widgetId: "widget-a",
            disabled: true,
            onFailure: (failure) => failures.push(failure),
            onSuccess: () => successes.push(true),
        });
        resolve({ isSuccess });
        assert.equal(await send, false);
        assert.deepEqual(failures, []);
        assert.deepEqual(successes, []);
    }
});

test("a rejected retry publishes a fresh retry and invalidates its previous closure", async () => {
    const failures = [];
    const mounted = mountAction({
        onFailure: (failure) => failures.push(failure),
        results: [
            Promise.resolve({ isSuccess: false }),
            Promise.resolve({ isSuccess: false }),
            Promise.resolve({ isSuccess: true }),
        ],
    });
    mounted.focus();
    await mounted.action().send(false);
    assert.equal(await failures[0].retry(), false);
    assert.equal(failures.length, 2);
    assert.equal(await failures[0].retry(), false);
    assert.equal(await failures[1].retry(), true);
    assert.deepEqual(JSON.parse(JSON.stringify(mounted.requests.map(([, body]) => body.value))), [
        false,
        false,
        false,
    ]);
});

test("large Color tiles show an inline wheel that sends on release and snaps back on rejection", async () => {
    const actions = [];
    let accept = true;
    const color = mountNativeComponent("src/components/device/widgets/widgets/ColorWidget.tsx", {
        props: {
            widget: widget("Color", { runtime: { value: "#000000" } }),
            disabled: false,
            pending: false,
            onAction: async (value) => (actions.push(value), accept),
        },
        modules: colorModules,
    });
    const root = color.output();
    root.props.onLayout({ nativeEvent: { layout: { width: 180, height: 240 } } });
    color.render();
    const picker = () => findElement(color, (element) => element.type === "ColorPicker");
    assert.ok(picker());
    const editor = findElement(color, (element) => element.type === "ColorPickerField");
    assert.ok(editor.props.triggerIcon, "the wheel center opens the full HEX editor");
    assert.equal(
        findElement(color, (element) => element.props.accessible === true),
        undefined,
        "no wrapper hides the edit button from screen readers",
    );
    assert.ok(findElement(color, (element) => element.type === "HueCircular"));
    assert.ok(findElement(color, (element) => element.type === "BrightnessSlider"));

    picker().props.onCompleteJS({ hex: "#000000" });
    picker().props.onCompleteJS({ hex: "#000000", hsv: "hsv(0, 0%, 0%)" });
    assert.deepEqual(actions, [], "Releasing on the current color sends nothing");
    picker().props.onCompleteJS({ hex: "#12ab34ff" });
    await new Promise((resolve) => setImmediate(resolve));
    color.render();
    assert.deepEqual(actions, ["#12ab34"]);
    assert.equal(picker().props.value, "#12ab34");

    accept = false;
    picker().props.onCompleteJS({ hex: "#ff0000" });
    await new Promise((resolve) => setImmediate(resolve));
    color.render();
    assert.equal(picker().props.value, "#12ab34", "Rejected colors roll back");

    root.props.onLayout({ nativeEvent: { layout: { width: 120, height: 120 } } });
    color.render();
    assert.ok(
        findElement(color, (element) => element.type === "ColorPickerField"),
        "small tiles fall back to the swatch sheet",
    );
});

test("picking a hue from black, white or grey sends a vivid color", async () => {
    for (const [start, hsv, expected] of [
        ["#000000", "hsv(120, 0%, 0%)", "#00ff00"],
        ["#ffffff", "hsv(240, 0%, 100%)", "#0000ff"],
        ["#ffffff", "hsv(60, 0%, 100%)", "#ffff00"],
        ["#808080", "hsv(120, 0%, 50%)", "#008000"],
    ]) {
        const actions = [];
        const color = mountNativeComponent(
            "src/components/device/widgets/widgets/ColorWidget.tsx",
            {
                props: {
                    widget: widget("Color", { runtime: { value: start } }),
                    disabled: false,
                    pending: false,
                    onAction: async (value) => (actions.push(value), true),
                },
                modules: colorModules,
            },
        );
        color.output().props.onLayout({ nativeEvent: { layout: { width: 180, height: 240 } } });
        color.render();
        findElement(color, (element) => element.type === "ColorPicker").props.onCompleteJS({
            hex: start,
            hsv,
        });
        await settleHandler();
        assert.deepEqual(actions, [expected]);
    }
});

test("switch widget grows with its tile and keeps the standard size in small cells", () => {
    const control = (size) => {
        const component = mountNativeComponent(
            "src/components/device/widgets/widgets/SwitchWidget.tsx",
            {
                props: {
                    size,
                    widget: widget("Switch", { runtime: { value: true } }),
                    disabled: false,
                    pending: false,
                    onAction: async () => true,
                },
                modules: commonModules,
            },
        );
        const { opacity, ...rest } = findElement(component, (node) => node.type === "Switch").props
            .style;
        assert.equal(opacity, 1);
        return rest;
    };
    const standard = { width: 40, height: 24, padding: 3 };
    for (const size of [undefined, { width: 66, height: 58 }, { width: 86, height: 104 }])
        assert.deepEqual({ ...control(size) }, standard);
    assert.deepEqual(
        { ...control({ width: 225, height: 300 }) },
        { width: 80, height: 48, padding: 6 },
    );
});

test("missing readings are shown as unknown instead of minimum, off or black", async () => {
    for (const runtime of [undefined, {}, { value: null }]) {
        const sent = [];
        const props = (type) => ({
            widget: widget(type, { range: { min: 10, max: 50 }, step: 1, runtime }),
            disabled: false,
            pending: false,
            onAction: async (value) => (sent.push(value), true),
        });
        const slider = mountNativeComponent(
            "src/components/device/widgets/widgets/SliderWidget.tsx",
            {
                props: props("Slider"),
                modules: { ...commonModules, "@/components/common/Slider": "Slider" },
            },
        );
        assert.ok(pressableWithLabel(slider, "Test widget, no reading"));
        const track = () => findElement(slider, (element) => element.type === "Slider");
        assert.equal(track().props.unknown, true);
        track().props.onValueSlided(10);
        await settleHandler();
        slider.render();
        assert.ok(pressableWithLabel(slider, "Test widget, 10"));
        assert.equal(track().props.unknown, false);

        const toggle = mountNativeComponent(
            "src/components/device/widgets/widgets/SwitchWidget.tsx",
            { props: props("Switch"), modules: commonModules },
        );
        assert.equal(
            findElement(toggle, (element) => element.type === "Switch"),
            undefined,
        );
        pressableWithLabel(toggle, "Test widget, no reading").props.onPress();
        await settleHandler();
        toggle.render();
        assert.ok(findElement(toggle, (element) => element.type === "Switch"));
        assert.deepEqual(sent, [10, true]);

        const color = mountNativeComponent(
            "src/components/device/widgets/widgets/ColorWidget.tsx",
            { props: props("Color"), modules: colorModules },
        );
        color.output().props.onLayout({ nativeEvent: { layout: { width: 180, height: 240 } } });
        color.render();
        assert.equal(
            findElement(color, (element) => element.type === "ColorPicker"),
            undefined,
            "a wheel would point at a color nobody set",
        );
        assert.equal(
            findElement(color, (element) => element.type === "ColorPickerField").props.value,
            "",
        );
    }
});

test("an unknown Slider sends its minimum only when the user releases it there", () => {
    const sent = [];
    const mount = (unknown) =>
        mountNativeComponent("src/components/common/Slider.tsx", {
            props: {
                min: 0,
                max: 100,
                step: 1,
                initialValue: 0,
                value: 0,
                unknown,
                onValueSlided: (value) => sent.push(value),
            },
            modules: {
                ...commonModules,
                "@react-native-community/slider": { __esModule: true, default: "NativeSlider" },
            },
        });
    const native = (component) =>
        findElement(component, (element) => element.type === "NativeSlider").props;
    native(mount(false)).onSlidingComplete(0);
    native(mount(true)).onValueChange(0);
    assert.deepEqual(sent, []);
    native(mount(true)).onSlidingComplete(0);
    assert.deepEqual(sent, [0]);
});

test("one-cell Radio names itself, shows the selected option and lists all in a sheet", async () => {
    const sent = [];
    const options = ["White", "Color", "RGB"].map((name) => ({
        optionName: name.toLowerCase(),
        displayName: name,
        icon: "bulb-outline",
    }));
    const mount = (value) => {
        const radio = mountNativeComponent(
            "src/components/device/widgets/widgets/RadioWidget.tsx",
            {
                props: {
                    widget: widget("Radio", { options, runtime: { value } }),
                    positionedWidget,
                    disabled: false,
                    pending: false,
                    onAction: async (next) => (sent.push(next), true),
                },
                modules: {
                    ...commonModules,
                    "react-native-gesture-handler": { ScrollView: "GestureScrollView" },
                    "@/components/common/BottomSheetSelect": "BottomSheetSelect",
                },
            },
        );
        findElement(
            radio,
            (element) => element.type === "View" && element.props.onLayout,
        ).props.onLayout({ nativeEvent: { layout: { width: 60, height: 50 } } });
        radio.render();
        return radio;
    };
    const sheet = (radio) => findElement(radio, (element) => element.type === "BottomSheetSelect");
    const radio = mount("rgb");
    assert.equal(sheet(radio).props.title, "Test widget");
    assert.equal(sheet(radio).props.value, "RGB");
    assert.deepEqual(
        Array.from(sheet(radio).props.options, (option) => [option.label, option.selected]),
        [
            ["White", false],
            ["Color", false],
            ["RGB", true],
        ],
    );
    assert.equal(
        findElement(radio, (element) => element.type === "GestureScrollView"),
        undefined,
    );
    sheet(radio).props.options[0].onPress();
    await settleHandler();
    radio.render();
    assert.deepEqual(sent, ["white"]);
    assert.equal(sheet(radio).props.value, "White");
    assert.equal(sheet(mount(undefined)).props.value, "No reading");
});

test("one-cell Slider and Color keep a visible name", () => {
    const size = { width: 60, height: 50 };
    const slider = mountNativeComponent("src/components/device/widgets/widgets/SliderWidget.tsx", {
        props: {
            size,
            widget: widget("Slider", { runtime: { value: 4 } }),
            disabled: false,
            pending: false,
            onAction: async () => true,
        },
        modules: { ...commonModules, "@/components/common/Slider": "Slider" },
    });
    const color = mountNativeComponent("src/components/device/widgets/widgets/ColorWidget.tsx", {
        props: {
            size,
            widget: widget("Color", { runtime: { value: "#112233" } }),
            disabled: false,
            pending: false,
            onAction: async () => true,
        },
        modules: colorModules,
    });
    const field = findElement(color, (element) => element.type === "ColorPickerField");
    assert.equal(field.props.triggerIconOnly, true);
    for (const nodes of [slider.elements(), color.elements(field.props.triggerIcon)])
        assert.ok(
            nodes.some(
                (element) =>
                    element.type === "Text" &&
                    [element.props.children].flat().includes("Test widget"),
            ),
        );
});

test("layout editor widgets never send commands; a tap selects and a hold removes", async () => {
    const requests = [];
    const events = [];
    let focusEffect;
    const view = mountNativeComponent("src/components/device/widgets/WidgetView.tsx", {
        props: {
            calculatedWidget: widget("Button"),
            positionedWidget,
            itemWidth: 96,
            itemHeight: 96,
            gap: 8,
            selected: true,
            onSelect: () => events.push("select"),
            onRemove: () => events.push("remove"),
        },
        modules: {
            ...commonModules,
            "expo-router": { useFocusEffect: (callback) => (focusEffect = callback) },
            "@/contexts/HttpClientProvider": {
                useHttpClient: () => ({
                    post: async (path) => (requests.push(path), { isSuccess: true }),
                }),
            },
            "./widgets/ButtonWidget": "ButtonWidget",
            "./widgets/DisplayWidgets": "DisplayWidget",
            "./widgets/InvalidWidget": "InvalidWidget",
            "./widgets/SwitchWidget": "SwitchWidget",
            "./widgets/SliderWidget": "SliderWidget",
            "./widgets/ColorWidget": "ColorWidget",
            "./widgets/RadioWidget": "RadioWidget",
        },
    });
    focusEffect?.();
    view.flushEffects();
    const renderer = findElement(view, (element) => element.type?.name === "RenderInternalWidget");
    assert.equal(await renderer.type(renderer.props).props.onAction(""), false);
    assert.deepEqual(requests, []);
    const content = findElement(view, (element) => element.props.pointerEvents === "none");
    assert.equal(content.props.importantForAccessibility, "no-hide-descendants");
    const target = pressableWithLabel(view, "Test widget, row 1, column 1");
    assert.equal(target.props.accessibilityState.selected, true);
    target.props.onPress();
    target.props.onLongPress();
    assert.deepEqual(events, ["select", "remove"]);
});

test("a roomy Radio wraps labelled options into rows instead of scrolling", () => {
    const mount = (count, width, height, columnSpan = 2, rowSpan = 2) => {
        const options = Array.from({ length: count }, (_, index) => ({
            optionName: `option-${index}`,
            displayName: `Option ${index}`,
            icon: "bulb-outline",
        }));
        const radio = mountNativeComponent(
            "src/components/device/widgets/widgets/RadioWidget.tsx",
            {
                props: {
                    widget: widget("Radio", { options, runtime: { value: "option-0" } }),
                    positionedWidget: { ...positionedWidget, columnSpan, rowSpan },
                    disabled: false,
                    pending: false,
                    onAction: async () => true,
                },
                modules: {
                    ...commonModules,
                    "react-native-gesture-handler": { ScrollView: "GestureScrollView" },
                },
            },
        );
        findElement(
            radio,
            (element) => element.type === "View" && element.props.onLayout,
        ).props.onLayout({ nativeEvent: { layout: { width, height } } });
        radio.render();
        return {
            scroller: findElement(radio, (element) => element.type === "GestureScrollView").props,
            items: radio
                .elements()
                .filter((element) => element.type?.name === "RadioDisplayOption")
                .map((element) => element.props),
        };
    };
    const square = mount(4, 162, 187);
    assert.equal(square.scroller.scrollEnabled, false);
    assert.equal(square.scroller.horizontal, false);
    assert.equal(square.scroller.contentContainerStyle.flexWrap, "wrap");
    assert.equal(square.items.length, 4);
    for (const item of square.items) {
        assert.equal(item.showLabel, true);
        assert.ok(item.itemWidth * 2 + 8 <= 144, "two fit side by side");
        assert.ok(item.itemHeight >= 52);
    }
    const row = mount(4, 360, 96, 4, 1);
    assert.equal(row.scroller.contentContainerStyle.flexWrap, "nowrap", "one line when it fits");
    const crowded = mount(9, 162, 100);
    assert.equal(crowded.scroller.scrollEnabled, true, "scrolling stays the last resort");
});
