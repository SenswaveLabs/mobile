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

test("section titles and helpers keep one position with or without a header action", () => {
    const mount = (props) =>
        mountNativeComponent("src/components/common/ContentSection.tsx", {
            props: { title: "Rooms", helper: "Organize devices by room.", ...props },
            modules: (react) => {
                const Children = { toArray: (nodes) => [nodes].flat().filter(Boolean) };
                return { react: { ...react, Children } };
            },
        });
    const flat = (style) => Object.assign({}, ...[style].flat().filter(Boolean));
    const geometry = (section) => {
        const [header, helper] = section.output().props.children;
        const [heading, action] = header.props.children;
        const title = flat(heading.props.style).paddingTop + 28;
        // A 48 dp action must not make the header taller than the title.
        const actionHeight = action ? 48 + flat(action.props.style).marginBottom : 0;
        return {
            title,
            header: Math.max(title, actionHeight, flat(header.props.style).minHeight ?? 0),
            helperGap: flat(helper.props.style).marginTop,
        };
    };
    assert.deepEqual(geometry(mount({ headerAction: "Add" })), geometry(mount()));
    assert.equal(geometry(mount()).header, geometry(mount()).title);
});
