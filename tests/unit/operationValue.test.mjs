import assert from "node:assert/strict";
import test from "node:test";
import { loadNativeModule } from "./nativeComponentHarness.mjs";

const rules = loadNativeModule("src/utils/operationValue.ts");
const op = (type, configuration = {}) => ({ type, configuration });

test("bounded range needs finite min < max and no backend sentinels", () => {
    assert.equal(rules.hasBoundedRange(op("Integer", { min: 0, max: 100 })), true);
    assert.equal(rules.hasBoundedRange(op("Number", { min: -1.5, max: 1.5 })), true);
    assert.equal(rules.hasBoundedRange(op("Integer", { min: -2147483648, max: 100 })), false);
    assert.equal(rules.hasBoundedRange(op("Integer", { min: 0, max: 2147483647 })), false);
    assert.equal(rules.hasBoundedRange(op("Number", { min: -Number.MAX_VALUE, max: 1 })), false);
    assert.equal(rules.hasBoundedRange(op("Integer", { min: 0.5, max: 10 })), false);
    assert.equal(rules.hasBoundedRange(op("Number", { min: 5, max: 5 })), false);
    assert.equal(rules.hasBoundedRange(op("Number", {})), false);
    assert.equal(rules.hasBoundedRange(op("Text", { min: 0, max: 1 })), false);
});

test("slider step is 1 for Integer and a hundredth of the span for Number", () => {
    assert.equal(rules.sliderStep(op("Integer", { min: 0, max: 1000 })), 1);
    assert.equal(rules.sliderStep(op("Number", { min: 0, max: 50 })), 0.5);
});

test("defaults follow the Button widget", () => {
    assert.equal(rules.defaultOperationValue(op("Boolean")), false);
    assert.equal(rules.defaultOperationValue(op("Integer", { min: 10, max: 20 })), 10);
    assert.equal(rules.defaultOperationValue(op("Number")), 0);
    assert.equal(rules.defaultOperationValue(op("HexColor")), "#000000");
    assert.equal(rules.defaultOperationValue(op("Options", { options: [{ name: "Eco" }] })), "Eco");
    assert.equal(rules.defaultOperationValue(op("Options", { options: [] })), undefined);
    assert.equal(rules.defaultOperationValue(op("Text")), "");
});

test("validation keeps operation types and limits", () => {
    assert.equal(rules.validateOperationValue(op("Boolean"), true), "");
    assert.equal(rules.validateOperationValue(op("Boolean"), "true"), "Choose True or False.");
    assert.equal(rules.validateOperationValue(op("Text"), "a"), "");
    assert.equal(
        rules.validateOperationValue(op("Text"), ""),
        "Enter between 1 and 64 characters.",
    );
    assert.equal(
        rules.validateOperationValue(op("Text"), "x".repeat(65)),
        "Enter between 1 and 64 characters.",
    );
    assert.equal(
        rules.validateOperationValue(op("Options", { options: [{ name: "Eco" }] }), "Eco"),
        "",
    );
    assert.equal(
        rules.validateOperationValue(op("Options", { options: [{ name: "Eco" }] }), "Boost"),
        "Choose an available operation option.",
    );
    assert.equal(rules.validateOperationValue(op("HexColor"), "#A1b2C3"), "");
    assert.equal(rules.validateOperationValue(op("HexColor"), "red"), "Choose a valid hex color.");
    assert.equal(rules.validateOperationValue(op("Number"), Number.NaN), "Enter a valid number.");
    assert.equal(rules.validateOperationValue(op("Integer"), 1.5), "Enter a whole number.");
    assert.equal(
        rules.validateOperationValue(op("Integer", { min: 0, max: 10 }), 11),
        "Enter a value within the operation range.",
    );
    assert.equal(rules.validateOperationValue(op("Number", { min: 0, max: 10 }), 10), "");
    assert.equal(
        rules.operationOptions(op("Options", { options: [{ name: "A" }, { name: "B" }] })).join(),
        "A,B",
    );
});

test("slider fits only bounded ranges within the Slider's 10,000-step cap", () => {
    assert.equal(rules.SLIDER_MAX_STEPS, 10000);
    assert.equal(rules.sliderFits(op("Integer", { min: 0, max: 100 })), true);
    assert.equal(rules.sliderFits(op("Integer", { min: 0, max: 10000 })), true);
    assert.equal(rules.sliderFits(op("Integer", { min: 0, max: 10001 })), false);
    assert.equal(rules.sliderFits(op("Integer", { min: 0, max: 65535 })), false);
    assert.equal(rules.sliderFits(op("Number", { min: 0, max: 1e12 })), true);
    assert.equal(rules.sliderFits(op("Number", {})), false);
    assert.equal(rules.sliderFits(op("Integer", { min: 0 })), false);
    assert.equal(rules.sliderFits(op("Text", { min: 0, max: 10 })), false);
});

test("slider step stays finite for unbounded operations", () => {
    for (const configuration of [{}, { min: 0 }, { min: "a", max: 1 }, { min: 5, max: 5 }])
        assert.equal(Number.isFinite(rules.sliderStep(op("Number", configuration))), true);
    assert.equal(rules.sliderStep(op("Integer", {})), 1);
});

test("slider values drop floating-point noise at the step's precision", () => {
    const tenth = op("Number", { min: 0, max: 10 });
    assert.equal(rules.roundSliderValue(tenth, 0.30000000000000004), 0.3);
    assert.equal(rules.roundSliderValue(tenth, 9.999999999999998), 10);
    const fine = op("Number", { min: 0.005, max: 1.005 });
    assert.equal(rules.roundSliderValue(fine, 0.015000000000000001), 0.015);
    assert.equal(rules.roundSliderValue(op("Integer", { min: 0, max: 10 }), 3.0000001), 3);
    assert.equal(rules.roundSliderValue(op("Number", { min: -1.5, max: 1.5 }), -0.03), -0.03);
});

test("option names drop repeats and keep their first occurrence order", () => {
    assert.equal(
        rules
            .operationOptions(
                op("Options", {
                    options: [
                        { name: "B" },
                        { name: "A" },
                        { name: "B" },
                        { name: 1 },
                        { name: "A" },
                    ],
                }),
            )
            .join(),
        "B,A",
    );
});
