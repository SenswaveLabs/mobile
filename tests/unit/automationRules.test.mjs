import assert from "node:assert/strict";
import test from "node:test";
import {
    isAutomationTrigger,
    isAutomationTriggerList,
    isLastTriggered,
    lastRunText,
    ruleSummary,
    triggerTitle,
} from "../../src/utils/automationRules.ts";

const trigger = (operationName = "Motion", overrides = {}) => ({
    id: `trigger-${operationName}`,
    type: "Operation",
    operationId: `operation-${operationName}`,
    operationName,
    configuration: {},
    ...overrides,
});
const condition = () => ({
    operationId: "operation-1",
    operationName: "Light level",
    conditionType: "BooleanCondition",
    conditionConfiguration: { isOn: true },
});
const result = (operationName = "Lamp") => ({
    operationId: "operation-2",
    operationName,
    valueToSend: "true",
});

test("trigger validation accepts saved, draft and unknown-type triggers only", () => {
    assert.equal(isAutomationTrigger(trigger()), true);
    assert.equal(isAutomationTrigger(trigger("Motion", { id: undefined })), true);
    assert.equal(isAutomationTrigger(trigger("Motion", { configuration: undefined })), true);
    assert.equal(isAutomationTrigger(trigger("Motion", { type: "Schedule" })), true);

    assert.equal(isAutomationTrigger(trigger("Motion", { operationId: undefined })), false);
    assert.equal(isAutomationTrigger(trigger("Motion", { operationName: 4 })), false);
    assert.equal(isAutomationTrigger(trigger("Motion", { type: "" })), false);
    assert.equal(isAutomationTrigger(trigger("Motion", { id: 7 })), false);
    assert.equal(isAutomationTrigger(trigger("Motion", { configuration: [] })), false);
    assert.equal(isAutomationTrigger(null), false);

    assert.equal(isAutomationTriggerList(undefined), true);
    assert.equal(isAutomationTriggerList([]), true);
    assert.equal(isAutomationTriggerList([trigger(), {}]), false);
    assert.equal(isAutomationTriggerList("triggers"), false);
});

test("last-run validation accepts a missing value or a readable date", () => {
    assert.equal(isLastTriggered(undefined), true);
    assert.equal(isLastTriggered(null), true);
    assert.equal(isLastTriggered("2026-12-21T10:55:15Z"), true);
    assert.equal(isLastTriggered("yesterday-ish"), false);
    assert.equal(isLastTriggered(12), false);
});

test("last-run text states that an automation has not run or when it ran", () => {
    assert.equal(lastRunText(undefined), "Has not run yet");
    assert.equal(lastRunText(null), "Has not run yet");
    assert.equal(lastRunText("broken"), "Has not run yet");
    const text = lastRunText("2026-12-21T10:55:15Z", "en-US");
    assert.match(text, /^Last run /);
    assert.match(text, /2026/);
});

test("trigger titles name the operation, a missing operation or an unsupported type", () => {
    assert.equal(triggerTitle(trigger("Front door")), "Front door");
    assert.equal(triggerTitle(trigger("")), "Operation not found");
    assert.equal(triggerTitle(trigger("Clock", { type: "Schedule" })), "Unsupported trigger");
});

test("rule summary reads as when, if and then for every collection size", () => {
    assert.deepEqual(ruleSummary({ triggers: [], conditions: [], results: [] }), {
        when: "No trigger yet",
        if: "No conditions, always runs",
        then: "No result yet",
    });
    assert.deepEqual(
        ruleSummary({ triggers: [trigger()], conditions: [condition()], results: [result()] }),
        { when: "Motion changes", if: "1 condition must match", then: "Lamp" },
    );
    assert.deepEqual(
        ruleSummary({
            triggers: [trigger("Motion"), trigger("Front door")],
            conditions: [condition(), condition()],
            results: [result("Lamp"), result("Heater")],
        }),
        {
            when: "Motion or Front door changes",
            if: "2 conditions, all must match",
            then: "2 results",
        },
    );
    assert.equal(
        ruleSummary({
            triggers: [trigger("A"), trigger("B"), trigger("C")],
            conditions: [],
            results: [],
        }).when,
        "3 triggers, any change",
    );
});
