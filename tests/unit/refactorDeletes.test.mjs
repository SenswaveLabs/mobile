import assert from "node:assert/strict";
import test from "node:test";
import {
    ApiErrorCodes,
    isConflictWithCode,
    parseErrorCodes,
    readErrorCodes,
} from "../../src/utils/apiErrors.ts";
import {
    brokenChildMessage,
    isAutomationReviewField,
    isOperationMissingField,
    parseAutomationReviewEvent,
    requiresReview,
    reviewMessage,
} from "../../src/utils/automationReview.ts";

const problem = (statusCode, body) => ({
    isSuccess: false,
    statusCode,
    response: { json: async () => body },
});

test("problem bodies expose their error codes and tolerate other shapes", () => {
    assert.deepEqual(
        parseErrorCodes({
            statusCode: 409,
            errors: [{ code: "OperationNotLinked", type: 3, description: "x" }],
        }),
        ["OperationNotLinked"],
    );
    assert.deepEqual(parseErrorCodes({ errors: [{ Code: "AutomationHasMissingOperations" }] }), [
        "AutomationHasMissingOperations",
    ]);
    for (const body of [null, "text", 42, {}, { errors: "x" }, { errors: [null, { code: 1 }] }])
        assert.deepEqual(parseErrorCodes(body), []);
});

test("conflict codes are read only from failed 409 responses", async () => {
    const body = { errors: [{ code: "OperationNotLinked" }] };
    assert.equal(
        await isConflictWithCode(problem(409, body), ApiErrorCodes.OperationNotLinked),
        true,
    );
    assert.equal(
        await isConflictWithCode(problem(400, body), ApiErrorCodes.OperationNotLinked),
        false,
    );
    assert.equal(
        await isConflictWithCode(problem(409, body), ApiErrorCodes.AutomationHasMissingOperations),
        false,
    );
    assert.deepEqual(
        await readErrorCodes({ isSuccess: false, statusCode: 409, response: null }),
        [],
    );
    assert.deepEqual(
        await readErrorCodes({
            isSuccess: false,
            statusCode: 409,
            response: {
                json: async () => {
                    throw new Error("not json");
                },
            },
        }),
        [],
    );
});

test("automation review accepts missing or well-formed objects", () => {
    assert.equal(isAutomationReviewField(undefined), true);
    assert.equal(
        isAutomationReviewField({ requiresReview: false, type: "None", description: "" }),
        true,
    );
    assert.equal(
        isAutomationReviewField({
            requiresReview: true,
            type: "OperationDeleted",
            description: "Deleted operations: Temperature, Motion.",
        }),
        true,
    );
    for (const review of [
        null,
        "x",
        { requiresReview: "true", type: "None", description: "" },
        { requiresReview: true, description: "" },
        { requiresReview: true, type: "None" },
    ])
        assert.equal(isAutomationReviewField(review), false);

    assert.equal(requiresReview({}), false);
    assert.equal(
        requiresReview({ review: { requiresReview: true, type: "X", description: "" } }),
        true,
    );
});

test("review text is chosen by type with a general fallback", () => {
    assert.match(
        reviewMessage("OperationDeleted"),
        /operation used by this automation was deleted/,
    );
    assert.equal(reviewMessage("SomethingNew"), "This automation needs a review.");
    assert.equal(reviewMessage("None"), "This automation needs a review.");
    assert.match(brokenChildMessage("condition"), /Operation not found\. Delete this condition/);
});

test("operationMissing is optional and boolean", () => {
    assert.equal(isOperationMissingField(undefined), true);
    assert.equal(isOperationMissingField(true), true);
    assert.equal(isOperationMissingField(false), true);
    for (const value of [null, "true", 1]) assert.equal(isOperationMissingField(value), false);
});

test("automationRequiresReview live updates validate consumed fields", () => {
    const payload = {
        eventId: "event-1",
        homeId: "home-1",
        automationId: "automation-1",
        reviewType: "OperationDeleted",
        occurredAtUtc: "2026-12-17T10:00:00Z",
    };
    assert.deepEqual(parseAutomationReviewEvent(payload), {
        eventId: "event-1",
        homeId: "home-1",
        automationId: "automation-1",
        reviewType: "OperationDeleted",
    });
    for (const broken of [
        null,
        [],
        { ...payload, homeId: "" },
        { ...payload, homeId: 1 },
        { ...payload, automationId: undefined },
        { ...payload, reviewType: null },
        { ...payload, eventId: 7 },
    ])
        assert.equal(parseAutomationReviewEvent(broken), undefined);
});
