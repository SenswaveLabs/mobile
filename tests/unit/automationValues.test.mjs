import assert from "node:assert/strict";
import test from "node:test";
import { loadNativeModule } from "./nativeComponentHarness.mjs";

const v = loadNativeModule("src/utils/automationValues.ts", { modules: {} });

test("condition DTOs validate each type's configuration", () => {
    const ok = (type, configuration) =>
        v.isConditionDto({
            operationId: "o",
            operationName: "Lamp",
            type,
            configuration,
        });
    assert.equal(ok("Boolean", { value: true }), true);
    assert.equal(ok("Boolean", { value: "true" }), false);
    assert.equal(ok("Number", { min: 1, max: 2 }), true);
    assert.equal(ok("Number", { min: 1 }), false);
    assert.equal(ok("Text", { value: "on" }), true);
    assert.equal(ok("Option", { values: ["Eco"] }), true);
    assert.equal(ok("Option", { values: [] }), false);
    assert.equal(ok("BooleanCondition", { isOn: true }), false);
});

test("result DTOs require a scalar value for operation results", () => {
    const ok = (configuration, operationId = "o") =>
        v.isResultDto({
            type: "Operation",
            operationId,
            operationName: "Lamp",
            configuration,
        });
    assert.equal(ok({ value: true }), true);
    assert.equal(ok({ value: 50 }), true);
    assert.equal(ok({ value: "Eco" }), true);
    assert.equal(ok({}), false);
    assert.equal(ok({ value: [1] }), false);
    assert.equal(ok({ value: true }, null), false);
});

test("summaries describe typed values", () => {
    const c = (type, configuration) =>
        v.conditionSummary({
            operationId: "o",
            operationName: "L",
            type,
            configuration,
        });
    assert.equal(c("Boolean", { value: true }), "Is True");
    assert.equal(c("Number", { min: 20, max: 25 }), "Between 20 and 25");
    assert.equal(c("Text", { value: "#FF0000" }), "Equals #FF0000");
    assert.equal(c("Option", { values: ["Eco", "Comfort"] }), "Is one of Eco, Comfort");
    assert.equal(
        v.resultSummary({
            type: "Operation",
            operationId: "o",
            operationName: "L",
            configuration: { value: false },
        }),
        "Value: False",
    );
    assert.equal(v.hexColor("#ff0000"), "#ff0000");
    assert.equal(v.hexColor("red"), undefined);
});
