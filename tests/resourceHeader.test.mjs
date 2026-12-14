import assert from "node:assert/strict";
import test from "node:test";
import { mountNativeComponent } from "./nativeComponentHarness.mjs";

function headerProps(props) {
    const component = mountNativeComponent("src/components/headers/ResourceHeader.tsx", {
        props,
        modules: {
            "expo-router": { Stack: { Screen: "StackScreen" } },
            "./DefaultHeader": "DefaultHeader",
        },
    });
    const screen = component.elements().find((element) => element.type === "StackScreen");
    return screen.props.options.header().props;
}

test("resource headers title the screen with the resource name and its kind and context", () => {
    const props = headerProps({
        name: "Living room temperature",
        kind: "Operation",
        context: ["Number", undefined, "Pico Controller"],
    });
    assert.equal(props.titlePrefix, "Living room temperature");
    assert.equal(props.subtitle, "Operation · Number · Pico Controller");
});

test("resource headers fall back to the kind without a subtitle until the name is known", () => {
    for (const name of [undefined, "", "   "]) {
        const props = headerProps({ name, kind: "Automation", context: ["Enabled"] });
        assert.equal(props.titlePrefix, "Automation");
        assert.equal(props.subtitle, undefined);
    }
});
