import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import test from "node:test";
import { mountNativeComponent } from "./nativeComponentHarness.mjs";

const require = createRequire(import.meta.url);
const glyphs = require("@expo/vector-icons/build/vendor/react-native-vector-icons/glyphmaps/Ionicons.json");
const { version } = JSON.parse(readFileSync("app.json", "utf8")).expo;
const storageKey = "whats_new_seen_version";

async function open(storage) {
    const component = mountNativeComponent("src/components/common/WhatsNewModal.tsx", {
        exportName: "WhatsNewModal",
        modules: {
            "./Icon": "Icon",
            "./SenswaveModal": "SenswaveModal",
            "@react-native-async-storage/async-storage": {
                getItem: async (key) => storage.get(key) ?? null,
                setItem: async (key, value) => void storage.set(key, value),
            },
        },
    });
    component.flushEffects();
    await new Promise((resolve) => setImmediate(resolve));
    component.render();
    return {
        component,
        modal: () => component.elements().find((node) => node.type === "SenswaveModal"),
    };
}

test("What's New opens once for a version and stays closed after it is dismissed", async () => {
    const storage = new Map();
    const first = await open(storage);
    assert.equal(first.modal().props.visible, true);

    await first.modal().props.onClose();
    first.component.render();
    assert.equal(first.modal().props.visible, false);
    assert.equal(storage.get(storageKey), version);

    assert.equal((await open(storage)).modal().props.visible, false);
});

test("What's New opens again for people who saw the list of an older version", async () => {
    const { modal } = await open(new Map([[storageKey, "1.1.0"]]));
    assert.equal(modal().props.visible, true);
});

test("What's New entries have unique titles, a description and an existing icon", async () => {
    const { component } = await open(new Map());
    const icons = component.elements().filter((node) => node.type === "Icon");
    const texts = component.elements().filter((node) => node.type === "Text");
    const content = texts.map((node) => node.props.children[0]);
    const titles = content.filter((_text, index) => index % 2 === 0);

    assert.ok(icons.length > 0);
    assert.equal(texts.length, icons.length * 2);
    assert.equal(new Set(titles).size, titles.length);
    for (const text of content) assert.ok(text.trim());
    for (const icon of icons) assert.ok(icon.props.icon in glyphs, icon.props.icon);
});
