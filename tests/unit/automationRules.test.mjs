import assert from "node:assert/strict";
import test from "node:test";
import {
    automationErrorMessage,
    conditionSummary,
    dailyLimitReached,
    hexColor,
    isAutomationCondition,
    isAutomationResult,
    isAutomationTrigger,
    isAutomationTriggerList,
    isHomeRunLimits,
    isReview,
    isRunLimits,
    needsReview,
    reviewReason,
    reviewStep,
    reviewWarning,
    resultSummary,
    runsTodayText,
    toConditionInput,
    toResultInput,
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
    type: "Boolean",
    configuration: { value: true },
});
const result = (operationName = "Lamp", value = true) => ({
    type: "Operation",
    operationId: "operation-2",
    operationName,
    configuration: { value },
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
        { when: "Motion changes", if: "1 condition must match", then: "Lamp: True" },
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

const typed = (type, configuration) => ({
    id: "condition-1",
    operationId: "operation-1",
    operationName: "Sensor",
    type,
    configuration,
});

test("conditions validate, summarise and convert by their type", () => {
    const cases = [
        [typed("Boolean", { value: false }), "Is False", { value: false }],
        [typed("Number", { min: -2.5, max: 0 }), "Between -2.5 and 0", { min: -2.5, max: 0 }],
        [typed("Text", { value: " exact " }), "Equals  exact ", { value: " exact " }],
        [typed("Option", { values: ["Eco"] }), "Is one of Eco", { values: ["Eco"] }],
        [
            typed("Option", { values: ["Eco", "Night"] }),
            "Is one of Eco, Night",
            { values: ["Eco", "Night"] },
        ],
    ];
    for (const [item, summary, configuration] of cases) {
        assert.equal(isAutomationCondition(item), true, summary);
        assert.equal(conditionSummary(item), summary);
        assert.deepEqual(toConditionInput(item), {
            operationId: "operation-1",
            type: item.type,
            configuration,
        });
    }
    for (const item of [
        typed("Boolean", { value: "false" }),
        typed("Number", { min: 0 }),
        typed("Number", { min: 0, max: Infinity }),
        typed("Text", { value: 4 }),
        typed("Option", { values: [] }),
        typed("Option", { values: [{}] }),
        { ...typed("Boolean", { value: true }), operationId: undefined },
        { ...typed("Boolean", { value: true }), id: 3 },
    ]) {
        assert.equal(isAutomationCondition(item), false, JSON.stringify(item));
        assert.equal(conditionSummary(item), "Configuration unavailable");
        assert.equal(toConditionInput(item), undefined);
    }
    const future = typed("Schedule", { at: "07:00" });
    assert.equal(isAutomationCondition(future), true, "an unknown type stays readable");
    assert.equal(conditionSummary(future), "Unsupported condition");
    assert.equal(toConditionInput(future), undefined, "but it is never sent");
    assert.equal(toConditionInput(typed("Number", { min: 5, max: 5 })), undefined);
    assert.equal(toConditionInput(typed("Text", { value: "" })), undefined);
});

test("results keep the type of their value in validation, summary and request", () => {
    for (const [value, summary] of [
        [true, "Value: True"],
        [false, "Value: False"],
        [0, "Value: 0"],
        ["0", "Value: 0"],
        ["Eco", "Value: Eco"],
    ]) {
        const item = result("Lamp", value);
        assert.equal(isAutomationResult(item), true);
        assert.equal(resultSummary(item), summary);
        assert.deepEqual(toResultInput(item), {
            type: "Operation",
            operationId: "operation-2",
            configuration: { value },
        });
    }
    for (const value of [null, {}, [1], NaN]) {
        const item = result("Lamp", value);
        assert.equal(isAutomationResult(item), false);
        assert.equal(toResultInput(item), undefined);
    }
    const future = { ...result(), type: "Notification", configuration: { text: "Hi" } };
    assert.equal(isAutomationResult(future), true);
    assert.equal(resultSummary(future), "Unsupported result");
    assert.equal(toResultInput(future), undefined);
});

test("a result value that is a hex color gives a swatch", () => {
    assert.equal(hexColor("#ff0000"), "#ff0000");
    assert.equal(hexColor("#F00"), "#F00");
    assert.equal(hexColor("red"), undefined);
    assert.equal(hexColor(5), undefined);
});

test("run limits validate and read as runs today", () => {
    const limits = { cooldownSeconds: 30, cooldownEndsAtUtc: null, runsToday: 3, runsPerDay: 20 };
    assert.equal(isRunLimits(undefined), true);
    assert.equal(isRunLimits(limits), true);
    assert.equal(isRunLimits({ ...limits, cooldownEndsAtUtc: "2026-12-21T10:55:45Z" }), true);
    assert.equal(isRunLimits({ ...limits, runsToday: 1.5 }), false);
    assert.equal(isRunLimits({ ...limits, cooldownEndsAtUtc: "soon" }), false);
    assert.equal(isRunLimits({ runsToday: 1, runsPerDay: 2 }), false);
    assert.equal(isHomeRunLimits(undefined), true);
    assert.equal(isHomeRunLimits({ runsToday: 12, runsPerDay: 100 }), true);
    assert.equal(isHomeRunLimits({ runsToday: "12", runsPerDay: 100 }), false);
    assert.equal(isHomeRunLimits(null), false);

    assert.equal(runsTodayText(limits), "3 of 20 runs today");
    assert.equal(dailyLimitReached(limits), false);
    assert.equal(dailyLimitReached({ runsToday: 20, runsPerDay: 20 }), true);
    assert.equal(dailyLimitReached({ runsToday: 0, runsPerDay: 0 }), false);
    assert.equal(dailyLimitReached(undefined), false);
});

test("known backend error codes get their own text, everything else the fallback", async () => {
    const failed = (body) => ({ response: { json: async () => body } });
    assert.equal(
        await automationErrorMessage(
            failed({ errors: [{ code: "Other" }, { code: "ValueNotAcceptedByOperation" }] }),
            "Fallback",
        ),
        "The operation does not accept this value.",
    );
    assert.equal(
        await automationErrorMessage(
            failed({ errors: [{ code: "AutomationsLimitReached" }] }),
            "F",
        ),
        "This home has reached its automation limit. Delete an automation to add another.",
    );
    for (const body of [{ errors: [{ code: "toString" }] }, { errors: "x" }, null, "text"])
        assert.equal(await automationErrorMessage(failed(body), "Fallback"), "Fallback");
    assert.equal(await automationErrorMessage({ response: null }, "Fallback"), "Fallback");
    assert.equal(
        await automationErrorMessage(
            {
                response: {
                    json: async () => {
                        throw new Error("not JSON");
                    },
                },
            },
            "Fallback",
        ),
        "Fallback",
    );
});

test("a disabled automation needs a review, with a text for known and unknown reasons", () => {
    const review = (overrides) => ({
        requiresReview: true,
        type: "OperationDeleted",
        description: "Deleted operations: Temperature, Motion.",
        ...overrides,
    });
    assert.equal(needsReview({ isEnabled: false, review: review() }), true);
    assert.equal(needsReview({ isEnabled: true, review: review() }), false);
    assert.equal(
        needsReview({ isEnabled: false, review: review({ requiresReview: false }) }),
        false,
    );
    assert.equal(needsReview({ isEnabled: false }), false);
    assert.match(reviewReason(review()), /were deleted.*Deleted operations: Temperature, Motion\./);
    assert.equal(
        reviewReason(review({ type: "DeviceMoved" })),
        "Something that this automation used has changed, so it was disabled.",
    );
    assert.match(reviewStep(1, 1), /^Check/);
    assert.equal(reviewStep(0, 2), "Add a trigger, then enable it.");
    assert.equal(reviewStep(1, 0), "Add a result, then enable it.");
    assert.equal(reviewStep(0, 0), "Add a trigger and a result, then enable it.");
    assert.equal(isReview(undefined), true);
    assert.equal(isReview(review()), true);
    assert.equal(isReview({ requiresReview: true }), false);
});

test("a delete names the automations that it disables", () => {
    const uses = (name, kind, operationId = "lamp") => ({ name, [kind]: [{ operationId }] });
    const automations = [
        uses("Evening", "triggers"),
        uses("Alarm", "conditions"),
        uses("Other", "results", "door"),
        { name: "Empty" },
    ];
    assert.equal(
        reviewWarning(automations, ["lamp"]),
        "These automations will be disabled and need a review: “Evening”, “Alarm”.",
    );
    assert.equal(
        reviewWarning(automations, ["door", "bell"]),
        "The automation “Other” will be disabled and needs a review.",
    );
    assert.equal(reviewWarning(automations, ["bell"]), "No automation uses it.");
    assert.match(reviewWarning(automations), /^Automations that use it will be disabled/);
    const many = Array.from({ length: 7 }, (_, index) => uses(`A${index}`, "results"));
    assert.match(reviewWarning(many, ["lamp"]), /“A4” and 2 more\.$/);
});
