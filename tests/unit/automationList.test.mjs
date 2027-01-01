import assert from "node:assert/strict";
import test from "node:test";
import { mountNativeComponent } from "./nativeComponentHarness.mjs";

const home = (id = "home-1", role = "Owner") => ({
    id,
    name: `Home ${id}`,
    isOwner: role === "Owner",
    canManage: role === "Manage",
});

const automation = (id = "automation-1", homeId = "home-1", results = []) => ({
    id,
    homeId,
    name: `Automation ${id}`,
    icon: "flash-outline",
    isEnabled: true,
    conditions: [],
    results,
});

const response = (items) => ({
    isSuccess: true,
    statusCode: 200,
    response: { json: async () => ({ items }) },
});

const deferred = () => {
    let resolve;
    const promise = new Promise((done) => {
        resolve = done;
    });
    return { promise, resolve };
};

async function settle(component, turns = 10) {
    for (let index = 0; index < turns; index++) {
        await Promise.resolve();
        component.render();
        component.flushEffects();
    }
}

function mountAutomationListProvider(get, current = home()) {
    const homes = { current };
    const requests = [];
    const toasts = [];
    const component = mountNativeComponent("src/contexts/custom/AutomationListProvider.tsx", {
        exportName: "AutomationListProvider",
        modules: {
            "../domain/HomeProvider": { useHomes: () => homes },
            "../HttpClientProvider": {
                useHttpClient: () => ({
                    get: (path) => {
                        requests.push(path);
                        return get(path);
                    },
                }),
            },
            "../ToastProvider": {
                useToast: () => ({
                    httpError: () => toasts.push("http"),
                    error: (message) => toasts.push(message),
                }),
            },
        },
    });
    const value = () => component.output().props.value;
    return { component, homes, requests, toasts, value };
}

function mountAutomationList(provider, navigation = [], extra = {}) {
    return mountNativeComponent("src/components/automations/AutomationList.tsx", {
        exportName: "AutomationListContent",
        props: { snackbarHeight: 0, layout: extra.layout ?? "list", onLayoutChange() {} },
        modules: {
            "@/components/device/DeviceLayoutToggle": "DeviceLayoutToggle",
            "@/components/device/tile/TileFeedbackProvider": "TileFeedbackProvider",
            "@/contexts/custom/TileFeedbackContext": {
                useTileFeedback: () => extra.feedback ?? null,
            },
            "@/contexts/HttpClientProvider": {
                useHttpClient: () => extra.http ?? { put: async () => ({ isSuccess: true }) },
            },
            "@/contexts/custom/AutomationListProvider": { useAutomationList: provider.value },
            "@/contexts/domain/HomeProvider": { useHomes: () => provider.homes },
            "@/contexts/ThemeProvider": {
                useTheme: () => ({
                    current: {
                        colors: {
                            background: "background",
                            authMuted: "muted",
                            authPrimary: "primary",
                            error: "error",
                        },
                    },
                }),
            },
            "expo-router": {
                useRouter: () => ({
                    push() {},
                    navigate: (route) => navigation.push(route),
                }),
            },
            "@/components/common/ContentSection": "ContentSection",
            "@/components/common/SectionHeaderAction": "SectionHeaderAction",
            "@/components/common/Icon": "Icon",
            "./AutomationTile": "AutomationTile",
        },
    });
}

const listHeader = (component) =>
    component.elements(
        component.elements().find((node) => node.type === "FlatList").props.ListHeaderComponent,
    );

const listEmpty = (component) =>
    component.elements(
        component.elements().find((node) => node.type === "FlatList").props.ListEmptyComponent,
    );

test("refresh for another home returns false without a request", async () => {
    const mounted = mountAutomationListProvider(async () => response([]));
    assert.equal(await mounted.value().refresh("other-home"), false);
    assert.equal(mounted.requests.length, 0);
});

test("no-home list has a home selection recovery action", () => {
    const provider = mountAutomationListProvider(async () => response([]), null);
    provider.component.flushEffects();
    const navigation = [];
    const list = mountAutomationList(provider, navigation);
    const selectHome = listEmpty(list).find(
        (node) => node.type === "SectionHeaderAction" && node.props.label === "Select home",
    );

    assert.ok(selectHome);
    assert.equal(selectHome.props.accessibilityLabel, "Select home");
    selectHome.props.onPress();
    assert.deepEqual(navigation, ["home/list"]);
});

test("empty wording distinguishes managers from viewers", async () => {
    const provider = mountAutomationListProvider(
        async () => response([]),
        home("home-1", "Manage"),
    );
    provider.component.flushEffects();
    await settle(provider.component);
    const list = mountAutomationList(provider);
    const text = () => listEmpty(list).find((node) => node.type === "Text")?.props.children[0];
    const managerCopy = text();

    provider.homes.current = home("home-1", "Display");
    list.render();
    const viewerCopy = text();

    assert.equal(managerCopy, "No automations yet. Add one to get started.");
    assert.equal(viewerCopy, "No automations are configured for this home yet.");
});

test("list rejects late previous-home data", async () => {
    const previousHome = deferred();
    const currentHome = deferred();
    const mounted = mountAutomationListProvider((path) =>
        path.endsWith("home-1") ? previousHome.promise : currentHome.promise,
    );
    mounted.component.flushEffects();
    assert.equal(mounted.requests.length, 1);
    assert.equal(mounted.requests[0], "v1/automations/display?homeId=home-1");
    const previousRefresh = mounted.value().refresh;

    mounted.homes.current = home("home-2", "Display");
    mounted.component.render();
    assert.equal(mounted.value().automations.length, 0);
    assert.equal(await previousRefresh("home-1"), false);
    assert.equal(mounted.requests.length, 1);
    mounted.component.flushEffects();
    assert.equal(mounted.requests.length, 2);

    currentHome.resolve(response([automation("current", "home-2")]));
    await settle(mounted.component);
    previousHome.resolve(response([automation("previous", "home-1")]));
    await settle(mounted.component);

    assert.equal(mounted.value().homeId, "home-2");
    assert.equal(mounted.value().automations[0].id, "current");
});

test("empty differs from failure", async () => {
    const empty = mountAutomationListProvider(async () => response([]));
    empty.component.flushEffects();
    await settle(empty.component);
    assert.equal(empty.value().automations.length, 0);
    assert.equal(empty.value().error, undefined);

    const failed = mountAutomationListProvider(async () => ({ isSuccess: false, statusCode: 503 }));
    failed.component.flushEffects();
    await settle(failed.component);
    assert.equal(failed.value().automations.length, 0);
    assert.ok(failed.value().error);
    assert.deepEqual(failed.toasts, []);

    const notFound = mountAutomationListProvider(async () => ({
        isSuccess: false,
        statusCode: 404,
    }));
    notFound.component.flushEffects();
    await settle(notFound.component);
    assert.equal(notFound.value().automations.length, 0);
    assert.equal(notFound.value().error, "Couldn't load automations. Try again.");
    assert.deepEqual(notFound.toasts, []);

    const malformed = mountAutomationListProvider(async () => ({
        isSuccess: true,
        statusCode: 200,
        response: { json: async () => ({ items: "not-a-list" }) },
    }));
    malformed.component.flushEffects();
    await settle(malformed.component);
    assert.equal(malformed.value().automations.length, 0);
    assert.ok(malformed.value().error);
});

test("404 after switching homes shows the read error and no stale items", async () => {
    const mounted = mountAutomationListProvider(async (path) =>
        path.endsWith("home-1")
            ? response([automation("previous", "home-1")])
            : { isSuccess: false, statusCode: 404 },
    );
    mounted.component.flushEffects();
    await settle(mounted.component);
    assert.equal(mounted.value().automations.length, 1);

    mounted.homes.current = home("home-2", "Display");
    mounted.component.render();
    mounted.component.flushEffects();
    await settle(mounted.component);

    assert.equal(mounted.value().homeId, "home-2");
    assert.equal(mounted.value().automations.length, 0);
    assert.equal(mounted.value().error, "Couldn't load automations. Try again.");
});

test("one operation automation remains one visible list row", async () => {
    const item = automation("one-result", "home-1", [
        {
            type: "Operation",
            operationId: "operation-1",
            operationName: "Lamp",
            configuration: { value: "on" },
        },
    ]);
    const provider = mountAutomationListProvider(
        async () => response([item]),
        home("home-1", "Display"),
    );
    provider.component.flushEffects();
    await settle(provider.component);

    const navigation = [];
    const list = mountAutomationList(provider, navigation);

    const flatList = list.elements().find((node) => node.type === "FlatList");
    assert.equal(flatList.props.data.length, 1);
    assert.equal(flatList.props.data[0].results.length, 1);
    assert.equal(
        listHeader(list).some(
            (node) => node.type === "SectionHeaderAction" && node.props.label === "Add automation",
        ),
        false,
    );

    provider.homes.current = home("home-1", "Manage");
    list.render();
    const add = listHeader(list).find(
        (node) => node.type === "SectionHeaderAction" && node.props.label === "Add automation",
    );
    assert.ok(add);
    add.props.onPress();
    assert.deepEqual(navigation, ["automation/add"]);
});

test("automation rows name their visible status and keep one details target", () => {
    const navigation = [];
    const props = {
        automationId: "automation-1",
        automationIcon: "flash-outline",
        automationName: "Night lights",
        automationIsEnabled: false,
        isPressDisabled: false,
        variant: "list",
    };
    const component = mountNativeComponent("src/components/automations/AutomationTile.tsx", {
        props,
        modules: {
            "@/contexts/ThemeProvider": {
                useTheme: () => ({
                    current: { colors: { authMuted: "muted", error: "error", success: "success" } },
                }),
            },
            "@/components/common/Icon": "Icon",
            "@/components/common/Text": "Text",
            "@/components/common/Switch": { Switch: "Switch" },
            "@/styles/shadowStyles": { shadowStyles: { default: {} } },
            "expo-router": { useRouter: () => ({ push: (route) => navigation.push(route) }) },
        },
    });
    const target = () =>
        component
            .elements()
            .find((node) => node.type === "Pressable" && node.props.accessibilityRole === "button");
    assert.equal(target().props.accessibilityLabel, "Night lights, Disabled");
    assert.equal(target().props.onLongPress, undefined);
    assert.equal(
        component.elements().filter((node) => node.type === "Pressable").length,
        1,
        "one details target",
    );
    assert.ok(
        component
            .elements()
            .some((node) => node.type === "Text" && node.props.children[0] === "Disabled"),
    );
    assert.ok(
        !component.elements().some((node) => node.type?.name === "SwitchDeviceTile"),
        "viewers get no state switch",
    );
    target().props.onPress();
    assert.equal(navigation[0].pathname, "automation/details");
    assert.equal(navigation[0].params.automationId, "automation-1");
    component.render({ ...props, automationIsEnabled: true });
    assert.equal(target().props.accessibilityLabel, "Night lights, Enabled");

    component.render({ ...props, automationIsEnabled: true, hasTrigger: false });
    assert.equal(target().props.accessibilityLabel, "Night lights, Enabled, No trigger");
    assert.ok(
        component
            .elements()
            .some((node) => node.type === "Text" && node.props.children[0] === "No trigger"),
        "a tile without a trigger says why it never runs",
    );
    assert.ok(component.text().includes('"backgroundColor":"error"'));

    component.render({ ...props, automationIsEnabled: true, limitReached: true });
    assert.equal(target().props.accessibilityLabel, "Night lights, Enabled, Daily limit reached");
    assert.ok(component.text().includes("Daily limit reached"));
    component.render({ ...props, automationIsEnabled: false, limitReached: true });
    assert.equal(target().props.accessibilityLabel, "Night lights, Disabled");
    component.render({ ...props, automationIsEnabled: true });

    const toggles = [];
    component.render({ ...props, variant: "grid", onToggle: (next) => toggles.push(next) });
    const control = () =>
        component.elements().find((node) => node.type?.name === "SwitchDeviceTile");
    assert.equal(control().props.name, "Night lights", "shares the device switch control");
    assert.equal(control().props.action.value, false);
    control().props.action.send(true);
    assert.deepEqual(toggles, [true]);
    assert.ok(
        component
            .elements()
            .some((node) => node.type === "Text" && node.props.children[0] === "Disabled"),
        "the tile says Disabled, like the details screen",
    );
    assert.equal(
        control().props.showValue,
        false,
        "On/Off would read as the automation running now",
    );
    component.render({ ...props, variant: "grid", onToggle() {}, togglePending: true });
    assert.equal(control().props.action.pending, true);
    assert.equal(control().props.action.feedback, "none", "quick saves show no spinner");
});

test("managers toggle automation state optimistically and failures go to the list snackbar", async () => {
    const item = automation();
    const provider = mountAutomationListProvider(
        async () => response([item]),
        home("home-1", "Manage"),
    );
    provider.component.flushEffects();
    await settle(provider.component);
    const requests = [];
    let accept = false;
    const reports = [];
    const list = mountAutomationList(provider, [], {
        layout: "grid",
        http: {
            put: async (path, body) => {
                requests.push([path, body]);
                return { isSuccess: accept };
            },
        },
        feedback: { report: (failure) => reports.push(failure), clear() {} },
    });
    const flatList = () => list.elements().find((node) => node.type === "FlatList");
    const tile = () =>
        list
            .elements(flatList().props.renderItem({ item: flatList().props.data[0], index: 0 }))
            .find((node) => node.type === "AutomationTile");
    const initial = tile().props.automationIsEnabled;
    tile().props.onToggle(!initial);
    list.render();
    assert.equal(tile().props.automationIsEnabled, !initial, "applies the new state immediately");
    assert.equal(tile().props.togglePending, true);
    await settle(list);
    list.render();
    assert.equal(requests[0][0], `v1/automations/${item.id}/state`);
    assert.equal(requests[0][1].isEnabled, !initial);
    assert.equal(tile().props.automationIsEnabled, initial, "rolls back after a rejection");
    assert.equal(reports.length, 1);
    assert.equal(reports[0].name, item.name);
    accept = true;
    assert.equal(await reports[0].retry(), true);
    list.render();
    assert.equal(tile().props.automationIsEnabled, !initial);
    assert.equal(flatList().props.numColumns > 0, true);
});

test("refresh failure retains rows and exposes local recovery", async () => {
    let result = response([automation()]);
    const mounted = mountAutomationListProvider(async () => result);
    mounted.component.flushEffects();
    await settle(mounted.component);
    const previousRows = mounted.value().automations;

    result = { isSuccess: false, statusCode: 503 };
    assert.equal(await mounted.value().refresh(), false);
    await settle(mounted.component);
    const refreshFailureRows = mounted.value().automations;
    assert.equal(refreshFailureRows.length, previousRows.length);
    assert.ok(mounted.value().error);

    const list = mountAutomationList(mounted);
    const header = listHeader(list);
    assert.ok(
        header.some(
            (node) => node.type === "Text" && node.props.children[0] === mounted.value().error,
        ),
    );
    const retry = header.find(
        (node) => node.type === "SectionHeaderAction" && node.props.label === "Retry",
    );
    assert.ok(retry);
    const requestCount = mounted.requests.length;
    retry.props.onPress();
    assert.equal(mounted.requests.length, requestCount + 1);
});

test("list accepts triggers and last run, and rejects a malformed trigger", async () => {
    const trigger = { id: "t-1", type: "Operation", operationId: "op", operationName: "Motion" };
    const cases = [
        [{ triggers: [trigger], lastTriggeredAtUtc: "2026-12-21T10:55:15Z" }, true],
        [{ lastTriggeredAtUtc: null }, true],
        [{ triggers: [{ id: "t-1", type: "Operation" }] }, false],
        [{ triggers: {} }, false],
        [{ lastTriggeredAtUtc: "soon" }, false],
    ];
    for (const [extra, valid] of cases) {
        const provider = mountAutomationListProvider(async () =>
            response([{ ...automation(), ...extra }]),
        );
        provider.component.flushEffects();
        await settle(provider.component);
        assert.equal(provider.value().automations.length, valid ? 1 : 0, JSON.stringify(extra));
        assert.equal(provider.value().error === undefined, valid);
    }
});

test("list reads home run limits beside the items and rejects malformed limits", async () => {
    const wrapped = (extra, item = automation()) => ({
        isSuccess: true,
        statusCode: 200,
        response: { json: async () => ({ items: [item], ...extra }) },
    });
    const mount = async (payload) => {
        const provider = mountAutomationListProvider(async () => payload);
        provider.component.flushEffects();
        await settle(provider.component);
        return provider.value();
    };
    const loaded = await mount(wrapped({ homeRunLimits: { runsToday: 12, runsPerDay: 100 } }));
    assert.equal(loaded.automations.length, 1);
    assert.equal(loaded.homeRunLimits.runsToday, 12);
    assert.equal(loaded.homeRunLimits.runsPerDay, 100);

    const older = await mount(wrapped({}));
    assert.equal(older.automations.length, 1, "a backend without limits still lists");
    assert.equal(older.homeRunLimits, undefined);

    const broken = await mount(wrapped({ homeRunLimits: { runsToday: -1, runsPerDay: 100 } }));
    assert.equal(broken.automations.length, 0);
    assert.ok(broken.error);

    const runLimits = {
        cooldownSeconds: 30,
        cooldownEndsAtUtc: null,
        runsToday: 1,
        runsPerDay: 20,
    };
    assert.equal((await mount(wrapped({}, { ...automation(), runLimits }))).automations.length, 1);
    assert.equal(
        (await mount(wrapped({}, { ...automation(), runLimits: { runsToday: 1 } }))).automations
            .length,
        0,
    );
    const oldShape = { ...automation(), results: [{ operationId: "op", valueToSend: "on" }] };
    assert.equal((await mount(wrapped({}, oldShape))).automations.length, 0, "old result shape");
});

test("list states home runs today, warns at the home limit and marks limited automations", async () => {
    const limits = (runsToday) => ({
        cooldownSeconds: 30,
        cooldownEndsAtUtc: null,
        runsToday,
        runsPerDay: 20,
    });
    const mount = async (homeRunLimits, items) => {
        const provider = mountAutomationListProvider(async () => ({
            isSuccess: true,
            statusCode: 200,
            response: { json: async () => ({ items, homeRunLimits }) },
        }));
        provider.component.flushEffects();
        await settle(provider.component);
        return mountAutomationList(provider);
    };
    const items = [
        { ...automation("free"), runLimits: limits(3) },
        { ...automation("spent"), runLimits: limits(20) },
        automation("older-backend"),
    ];
    const helper = (list) =>
        listHeader(list).find((node) => node.type === "ContentSection").props.helper;
    const warning = "This home reached its daily run limit.";

    const open = await mount({ runsToday: 12, runsPerDay: 100 }, items);
    assert.match(helper(open), /12 of 100 runs today in this home\.$/);
    assert.equal(JSON.stringify(listHeader(open)).includes(warning), false);
    const { data, renderItem } = open.elements().find((node) => node.type === "FlatList").props;
    assert.deepEqual(
        Array.from(
            data,
            (item, index) =>
                open
                    .elements(renderItem({ item, index }))
                    .find((node) => node.type === "AutomationTile").props.limitReached,
        ),
        [false, true, false],
    );

    const reached = await mount({ runsToday: 100, runsPerDay: 100 }, items);
    assert.ok(JSON.stringify(listHeader(reached)).includes(warning));

    const empty = await mount({ runsToday: 100, runsPerDay: 100 }, []);
    assert.equal(helper(empty), undefined);
    assert.equal(JSON.stringify(listHeader(empty)).includes(warning), false);
});

test("an automation that needs a review is marked until it is enabled", async () => {
    const review = { requiresReview: true, type: "OperationDeleted", description: "Deleted." };
    const items = [{ ...automation(), isEnabled: false, review }];
    const provider = mountAutomationListProvider(async () => response(items));
    provider.component.flushEffects();
    await settle(provider.component);
    const reports = [];
    let refuse = true;
    const list = mountAutomationList(provider, [], {
        http: {
            put: async () =>
                refuse
                    ? {
                          isSuccess: false,
                          statusCode: 409,
                          response: {
                              json: async () => ({ errors: [{ code: "AutomationIncomplete" }] }),
                          },
                      }
                    : { isSuccess: true },
        },
        feedback: { report: (failure) => reports.push(failure), clear() {} },
    });
    const tile = () => {
        const { data, renderItem } = list.elements().find((node) => node.type === "FlatList").props;
        return list
            .elements(renderItem({ item: data[0], index: 0 }))
            .find((node) => node.type === "AutomationTile").props;
    };
    assert.equal(tile().needsReview, true);
    tile().onToggle(true);
    await settle(list);
    assert.match(reports[0].message, /Add a trigger and a result/);
    assert.equal(tile().needsReview, true);
    refuse = false;
    await reports[0].retry();
    list.render();
    assert.equal(tile().needsReview, false);

    const invalid = mountAutomationListProvider(async () =>
        response([{ ...automation(), review: { requiresReview: "yes" } }]),
    );
    invalid.component.flushEffects();
    await settle(invalid.component);
    assert.ok(invalid.value().error);
});
