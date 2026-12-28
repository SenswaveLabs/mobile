import assert from "node:assert/strict";
import test from "node:test";
import { loadNativeModule } from "./nativeComponentHarness.mjs";

const { missingRightMessage, requestFailure } = loadNativeModule("src/utils/requestFailure.ts");

test("only a 403 replaces the text of a failed action", () => {
    assert.equal(requestFailure({ statusCode: 403 }, "Try again."), missingRightMessage);
    for (const statusCode of [0, 400, 401, 404, 408, 409, 451, 500])
        assert.equal(requestFailure({ statusCode }, "Try again."), "Try again.");
});

test("an automation error keeps its own text and explains a missing right", async () => {
    const { automationErrorMessage } = loadNativeModule("src/utils/automationRules.ts");
    const failed = (statusCode, code) => ({
        statusCode,
        response: { json: async () => ({ errors: [{ code }] }) },
    });
    assert.equal(
        await automationErrorMessage(failed(403, "AccessDenied"), "Try again."),
        missingRightMessage,
    );
    assert.match(
        await automationErrorMessage(failed(400, "DuplicateTrigger"), "Try again."),
        /already has a trigger/,
    );
});
