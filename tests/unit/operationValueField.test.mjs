import assert from "node:assert/strict";
import test from "node:test";
import { mountNativeComponent } from "./nativeComponentHarness.mjs";

const theme = {
    current: {
        colors: { authForeground: "fg", authMuted: "muted", error: "error" },
    },
};

function mountField(props) {
    const changes = [];
    const field = mountNativeComponent(
        "src/components/device/widgets/forms/OperationValueField.tsx",
        {
            props: {
                title: "Value to send",
                onChange: (value) => changes.push(value),
                ...props,
            },
            modules: {
                "react-native": {
                    StyleSheet: { create: (s) => s },
                    View: "View",
                    Text: "Text",
                },
                "@/contexts/ThemeProvider": { useTheme: () => theme },
                "@/components/common/Input": "Input",
                "@/components/common/InputNumber": "InputNumber",
                "@/components/common/BottomSheetSelect": "BottomSheetSelect",
                "@/components/common/ColorPickerField": "ColorPickerField",
                "@/components/common/Slider": "Slider",
            },
        },
    );
    return {
        field,
        changes,
        find: (type) => field.elements().find((node) => node.type === type),
    };
}

test("bounded numbers use a slider within the operation range", () => {
    const { find, changes } = mountField({
        operation: { type: "Integer", configuration: { min: 0, max: 100 } },
        value: 40,
    });
    const slider = find("Slider");
    assert.equal(slider.props.min, 0);
    assert.equal(slider.props.max, 100);
    assert.equal(slider.props.step, 1);
    assert.equal(find("InputNumber"), undefined);
    slider.props.onValueSlided(60);
    assert.deepEqual(changes, [60]);
});

test("unbounded numbers use a number field", () => {
    const { find } = mountField({
        operation: { type: "Number", configuration: {} },
        value: 2.5,
    });
    assert.equal(find("Slider"), undefined);
    assert.equal(find("InputNumber").props.value, 2.5);
});

test("Boolean and Options choose typed values from a sheet", () => {
    const bool = mountField({
        operation: { type: "Boolean", configuration: {} },
        value: false,
    });
    bool.find("BottomSheetSelect")
        .props.options.find((o) => o.label === "True")
        .onPress();
    assert.deepEqual(bool.changes, [true]);

    const options = mountField({
        operation: {
            type: "Options",
            configuration: { options: [{ name: "Eco" }, { name: "Comfort" }] },
        },
        value: "Eco",
    });
    options
        .find("BottomSheetSelect")
        .props.options.find((o) => o.label === "Comfort")
        .onPress();
    assert.deepEqual(options.changes, ["Comfort"]);
});

test("HexColor uses the color picker and Text an input", () => {
    const color = mountField({
        operation: { type: "HexColor", configuration: {} },
        value: "#000000",
    });
    assert.equal(color.find("ColorPickerField").props.onConfirm("#FF0000"), true);
    assert.deepEqual(color.changes, ["#FF0000"]);

    const text = mountField({
        operation: { type: "Text", configuration: {} },
        value: "",
    });
    text.find("Input").props.setValue("on");
    assert.deepEqual(text.changes, ["on"]);
});

test("read-only and disabled fields never change", () => {
    for (const lock of [{ readOnly: true }, { disabled: true }]) {
        const { find, changes } = mountField({
            operation: { type: "Integer", configuration: { min: 0, max: 10 } },
            value: 1,
            ...lock,
        });
        find("Slider").props.onValueSlided(5);
        assert.deepEqual(changes, []);
    }
    const color = mountField({
        operation: { type: "HexColor", configuration: {} },
        value: "#000000",
        readOnly: true,
    });
    assert.equal(color.find("ColorPickerField").props.onConfirm("#FF0000"), false);
    assert.deepEqual(color.changes, []);
});

test("integer ranges wider than the slider cap use a bounded number field", () => {
    const { find } = mountField({
        operation: { type: "Integer", configuration: { min: 0, max: 65535 } },
        value: 300,
    });
    assert.equal(find("Slider"), undefined);
    const input = find("InputNumber");
    assert.equal(input.props.value, 300);
    assert.equal(input.props.min, 0);
    assert.equal(input.props.max, 65535);
    assert.equal(input.props.integer, true);
});

test("Number slider values are rounded before the readout and the change", () => {
    const { field, find, changes } = mountField({
        operation: { type: "Number", configuration: { min: 0, max: 10 } },
        value: 0,
    });
    find("Slider").props.onValueChange(0.30000000000000004);
    field.render();
    const texts = field.elements().filter((node) => node.type === "Text");
    assert.ok(texts.some((node) => [].concat(node.props.children).join("") === "0.3"));
    find("Slider").props.onValueSlided(0.30000000000000004);
    assert.deepEqual(changes, [0.3]);
});

test("slider readout is visual only and shows an em dash without a value", () => {
    const { field } = mountField({
        operation: { type: "Integer", configuration: { min: 0, max: 10 } },
        value: undefined,
    });
    const texts = field.elements().filter((node) => node.type === "Text");
    assert.ok(texts.some((node) => [].concat(node.props.children).join("") === "—"));
    assert.equal(
        texts.some((node) => node.props.accessibilityLiveRegion),
        false,
        "the slider announces its own value",
    );
});

test("fieldRef reaches the focusable control of each field type", () => {
    const cases = [
        [{ type: "Text", configuration: {} }, "Input", "inputRef"],
        [{ type: "Number", configuration: {} }, "InputNumber", "inputRef"],
        [{ type: "Boolean", configuration: {} }, "BottomSheetSelect", "triggerRef"],
    ];
    for (const [operation, type, prop] of cases) {
        const fieldRef = { current: null };
        const { find } = mountField({ operation, value: undefined, fieldRef });
        assert.equal(find(type).props[prop], fieldRef, operation.type);
    }
    const fieldRef = { current: null };
    const slider = mountField({
        operation: { type: "Integer", configuration: { min: 0, max: 10 } },
        value: 1,
        fieldRef,
    });
    assert.ok(
        slider.field.elements().some((node) => node.type === "Text" && node.props.ref === fieldRef),
        "the slider label receives focus",
    );
});

test("Text submits from the keyboard done action", () => {
    let submits = 0;
    const { find } = mountField({
        operation: { type: "Text", configuration: {} },
        value: "on",
        onSubmitEditing: () => submits++,
    });
    const input = find("Input");
    assert.equal(input.props.returnKeyType, "done");
    assert.equal(input.props.submitBehavior, "submit");
    input.props.onSubmitEditing();
    assert.equal(submits, 1);
});
