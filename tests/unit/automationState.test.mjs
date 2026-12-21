import assert from "node:assert/strict";
import test from "node:test";
import { mountNativeComponent } from "./nativeComponentHarness.mjs";

const home = (id = "home-1", role = "Owner") => ({
    id,
    name: `Home ${id}`,
    isOwner: role === "Owner",
    canManage: role === "Manage",
    dataSource: undefined,
    location: { latitude: 0, longitude: 0 },
    rooms: [],
});

const triggerDraft = (operationName = "Motion", operationId = "operation-9") => ({
    type: "Operation",
    operationId,
    operationName,
});

const automation = (
    id = "automation-1",
    homeId = "home-1",
    results = [],
    conditions = [],
    triggers = [],
) => ({
    id,
    homeId,
    name: `Automation ${id}`,
    icon: "flash-outline",
    isEnabled: true,
    triggers,
    results,
    conditions,
});

const resultDraft = (operationName = "Lamp", operationId = "operation-1") => ({
    operationId,
    operationName,
    type: "Operation",
    configuration: { value: "on" },
});

const conditionDraft = (operationName = "Lamp", operationId = "operation-1") => ({
    operationId,
    operationName,
    type: "Boolean",
    configuration: { value: true },
});

function mountAutomationProvider(current = home()) {
    const homes = { current };
    const requests = [];
    const component = mountNativeComponent("src/contexts/custom/AutomationProvider.tsx", {
        exportName: "default",
        modules: {
            "../domain/HomeProvider": { useHomes: () => homes },
            "../HttpClientProvider": {
                useHttpClient: () => ({
                    get: (path) => {
                        requests.push(path);
                        return Promise.resolve({ isSuccess: false, statusCode: 500 });
                    },
                }),
            },
            "../ToastProvider": { useToast: () => ({ httpError() {}, error() {} }) },
        },
    });
    component.flushEffects();
    const value = () => component.output().props.value;
    return { component, homes, requests, value };
}

test("automation sessions bind home data without an implicit GET", () => {
    const { component, value, requests } = mountAutomationProvider(home("home-1", "Manage"));
    assert.equal(typeof value().beginSession, "function");
    const token = value().beginSession("home-1");
    component.render();
    assert.ok(token);
    assert.equal(requests.length, 0);
    assert.equal(value().session.homeId, "home-1");
    assert.equal(value().session.results.length, 0);
});

test("saved automation sessions allow Display reads and reject another home", () => {
    const { component, value, requests } = mountAutomationProvider(home("home-1", "Display"));
    const saved = automation();
    assert.equal(typeof value().beginSession, "function");
    const token = value().beginSession("home-1", saved);
    component.render();
    assert.ok(token);
    assert.equal(value().session.automationId, saved.id);
    assert.equal(value().beginSession("home-1"), "");
    assert.equal(value().appendResult(token, resultDraft()), false);
    assert.equal(value().beginSession("home-2", saved), "");
    assert.equal(requests.length, 0);

    const manager = mountAutomationProvider(home("home-1", "Manage"));
    const managerToken = manager.value().beginSession("home-1", saved);
    manager.component.render();
    assert.equal(manager.value().appendCondition(managerToken, conditionDraft()), true);
    assert.equal(manager.value().appendResult(managerToken, resultDraft()), true);
    assert.equal(manager.value().appendTrigger(managerToken, triggerDraft()), true);

    assert.equal(value().appendCondition(token, conditionDraft()), false);
    assert.equal(value().appendTrigger(token, triggerDraft()), false);
});

test("triggers refuse a repeated operation and the eighth draft", () => {
    const { component, value } = mountAutomationProvider(home("home-1", "Owner"));
    const token = value().beginSession("home-1");
    component.render();
    assert.equal(value().session.triggers.length, 0);
    assert.equal(value().appendTrigger(token, triggerDraft("Motion", "operation-1")), true);
    assert.equal(value().appendTrigger(token, triggerDraft("Other name", "operation-1")), false);
    for (let index = 2; index <= 7; index++)
        assert.equal(value().appendTrigger(token, triggerDraft("T", `operation-${index}`)), true);
    assert.equal(value().appendTrigger(token, triggerDraft("T", "operation-8")), false);
    component.render();
    assert.equal(value().session.triggers.length, 7);

    assert.equal(value().removeDraftTrigger(token, 7), false);
    assert.equal(value().removeDraftTrigger(token, 0), true);
    assert.equal(value().removeSavedChild(token, "trigger", "anything"), false);
    component.render();
    assert.equal(value().session.triggers[0].operationId, "operation-2");
});

test("saved sessions expose triggers and mirror an accepted child removal by ID", () => {
    const { component, value } = mountAutomationProvider(home("home-1", "Manage"));
    const saved = automation(
        "automation-1",
        "home-1",
        [{ id: "result-1", ...resultDraft() }],
        [{ id: "condition-1", ...conditionDraft() }],
        [
            { id: "trigger-1", ...triggerDraft("Motion", "operation-1") },
            { id: "trigger-2", ...triggerDraft("Door", "operation-2") },
        ],
    );
    const token = value().beginSession("home-1", saved);
    component.render();
    assert.equal(value().session.triggers.length, 2);
    assert.equal(value().appendTrigger(token, triggerDraft("Again", "operation-2")), false);
    assert.equal(value().removeDraftTrigger(token, 0), false);

    assert.equal(value().removeSavedChild(token, "trigger", "missing"), false);
    assert.equal(value().removeSavedChild(token, "trigger", "trigger-1"), true);
    assert.equal(value().removeSavedChild(token, "condition", "condition-1"), true);
    assert.equal(value().removeSavedChild(token, "result", "result-1"), true);
    assert.equal(value().removeSavedChild("other-token", "trigger", "trigger-2"), false);
    component.render();
    assert.deepEqual(
        value().session.triggers.map((item) => item.id),
        ["trigger-2"],
    );
    assert.equal(value().session.conditions.length, 0);
    assert.equal(value().session.results.length, 0);
});

test("create permission loss invalidates retained draft callbacks", () => {
    const { component, homes, value } = mountAutomationProvider(home("home-1", "Manage"));
    const token = value().beginSession("home-1");
    const retainedAppend = value().appendResult;
    component.render();
    homes.current = home("home-1", "Display");
    component.render();
    assert.equal(retainedAppend(token, resultDraft()), false);
    assert.equal(value().isCurrentSession(token), false);
    component.flushEffects();
    component.render();
    assert.equal(value().session, undefined);
});

test("draft removal removes one duplicate row by index", () => {
    const { component, value } = mountAutomationProvider(home("home-1", "Owner"));
    assert.equal(typeof value().beginSession, "function");
    const token = value().beginSession("home-1");
    component.render();
    assert.equal(value().appendCondition(token, conditionDraft("First")), true);
    assert.equal(value().appendCondition(token, conditionDraft("Second")), true);
    assert.equal(value().appendResult(token, resultDraft("First")), true);
    assert.equal(value().appendResult(token, resultDraft("Second")), true);
    component.render();
    assert.equal(value().removeDraftCondition(token, 0), true);
    assert.equal(value().removeDraftResult(token, 0), true);
    component.render();
    const remainingDuplicateRows = value().session.conditions.filter(
        (condition) => condition.operationId === "operation-1",
    );
    assert.equal(remainingDuplicateRows.length, 1);
    assert.equal(remainingDuplicateRows[0].operationName, "Second");
    const remainingResultRows = value().session.results.filter(
        (result) => result.operationId === "operation-1",
    );
    assert.equal(remainingResultRows.length, 1);
    assert.equal(remainingResultRows[0].operationName, "Second");
});

test("draft cap does not cap saved collections", () => {
    const { component, value } = mountAutomationProvider(home("home-1", "Owner"));
    assert.equal(typeof value().beginSession, "function");
    const draftToken = value().beginSession("home-1");
    component.render();
    for (let index = 0; index < 7; index++) {
        assert.equal(
            value().appendCondition(
                draftToken,
                conditionDraft(`Draft ${index}`, `condition-${index}`),
            ),
            true,
        );
        assert.equal(value().appendResult(draftToken, resultDraft(`Draft ${index}`)), true);
    }
    assert.equal(value().appendCondition(draftToken, conditionDraft("Draft eight")), false);
    assert.equal(value().appendResult(draftToken, resultDraft("Draft eight")), false);

    const existingResults = Array.from({ length: 7 }, (_, index) => ({
        ...resultDraft(`Saved ${index}`),
    }));
    const existingConditions = Array.from({ length: 7 }, (_, index) => ({
        ...conditionDraft(`Saved ${index}`, `saved-condition-${index}`),
    }));
    const saved = automation("saved", "home-1", existingResults, existingConditions);
    const savedToken = value().beginSession("home-1", saved);
    component.render();
    assert.equal(value().appendResult(savedToken, resultDraft("Saved eight")), true);
    assert.equal(
        value().appendCondition(savedToken, conditionDraft("Saved eight", "saved-condition-eight")),
        true,
    );
    component.render();
    assert.equal(value().session.results.length, 8);
    assert.equal(value().session.conditions.length, 8);
});

test("stale cleanup cannot clear a new session", () => {
    const { component, value } = mountAutomationProvider(home("home-1", "Manage"));
    assert.equal(typeof value().beginSession, "function");
    const oldToken = value().beginSession("home-1");
    component.render();
    const newToken = value().beginSession("home-1");
    component.render();
    value().clearSession(oldToken);
    component.render();
    assert.equal(value().isCurrentSession(newToken), true);
    assert.equal(value().session.token, newToken);
});

test("home change rejects old callbacks and starts an empty session", () => {
    const { component, homes, value } = mountAutomationProvider(home("home-1", "Owner"));
    assert.equal(typeof value().beginSession, "function");
    const oldToken = value().beginSession("home-1");
    const retainedAppend = value().appendResult;
    component.render();
    homes.current = home("home-2", "Manage");
    component.render();
    const staleAppend = retainedAppend(oldToken, resultDraft());
    assert.equal(staleAppend, false);
    component.flushEffects();
    component.render();
    const newToken = value().beginSession("home-2");
    component.render();
    assert.ok(newToken);
    assert.equal(value().session.results.length, 0);
});
