import assert from "node:assert/strict";
import test from "node:test";
import { mountNativeComponent } from "./nativeComponentHarness.mjs";

const theme = {
    current: {
        colors: {
            background: "background",
            authForeground: "foreground",
            authMuted: "muted",
            error: "error",
            authBorder: "border",
            primary: "primary",
        },
    },
};
const condition = (operationId, type, configuration) => ({
    operationId,
    operationName: operationId,
    type,
    configuration,
});
const result = (operationId, value) => ({
    type: "Operation",
    operationId,
    operationName: operationId,
    configuration: { value },
});
const saved = (overrides = {}) => ({
    id: "automation-1",
    homeId: "home-1",
    name: "Old name",
    icon: "legacy-icon-key",
    isEnabled: true,
    conditions: [
        condition("door", "Boolean", { value: false }),
        condition("temp", "Number", { min: -5, max: 0 }),
    ],
    results: [result("lamp", false), result("heater", 0)],
    ...overrides,
});

function deferred() {
    let resolve;
    let reject;
    const promise = new Promise((done, fail) => {
        resolve = done;
        reject = fail;
    });
    return { promise, resolve, reject };
}

async function settle(component, turns = 12) {
    for (let index = 0; index < turns; index++) {
        await Promise.resolve();
        component.render();
        component.flushEffects();
    }
}

function mountDetails({
    params = { automationId: "automation-1" },
    home = { current: { id: "home-1", isOwner: true, canManage: false } },
    get = async () => ({
        isSuccess: true,
        response: { json: async () => saved() },
    }),
    put = async () => ({ isSuccess: true }),
    patch = async () => ({ isSuccess: true }),
    remove = async () => ({ isSuccess: true }),
    refresh = async () => true,
    canGoBack = true,
    back = () => {},
    replace = () => {},
} = {}) {
    const requests = { get: [], put: [], patch: [], delete: [] };
    const refreshCalls = [];
    const navigation = [];
    const sessions = [];
    const removedChildren = [];
    const provider = {
        session: undefined,
        beginSession(homeId, automation) {
            const token = `details-${sessions.length + 1}`;
            sessions.push([homeId, automation, token]);
            this.session = {
                token,
                homeId,
                automationId: automation.id,
                triggers: automation.triggers ?? [],
                conditions: automation.conditions ?? [],
                results: automation.results ?? [],
            };
            return token;
        },
        clearSession(token) {
            if (this.session?.token === token) this.session = undefined;
        },
        isCurrentSession(token) {
            return this.session?.token === token && this.session.homeId === home.current?.id;
        },
        value() {
            return {
                session: provider.session,
                beginSession: provider.beginSession.bind(provider),
                clearSession: provider.clearSession.bind(provider),
                isCurrentSession: provider.isCurrentSession.bind(provider),
                removeSavedChild: (token, kind, id) => {
                    removedChildren.push([token, kind, id]);
                    const key = `${kind}s`;
                    if (provider.session?.token !== token) return false;
                    provider.session = {
                        ...provider.session,
                        [key]: provider.session[key].filter((item) => item.id !== id),
                    };
                    return true;
                },
            };
        },
        sessions,
    };
    let focusEffect;
    let cleanup;
    let routeParams = params;
    const router = {
        canGoBack: () => canGoBack,
        back: () => {
            navigation.push(["back"]);
            return back();
        },
        replace: (destination) => {
            navigation.push(["replace", destination]);
            return replace(destination);
        },
    };
    const list = {
        refresh: (homeId) => {
            refreshCalls.push(homeId);
            return refresh(homeId);
        },
    };
    const route = mountNativeComponent("src/app/(app)/automation/details.tsx", {
        modules: {
            "expo-router": {
                useLocalSearchParams: () => routeParams,
                useFocusEffect: (callback) => (focusEffect = callback),
                useRouter: () => router,
            },
            "react-native": {
                StyleSheet: { create: (styles) => styles },
                View: "View",
                ScrollView: "ScrollView",
                Modal: "Modal",
                Text: "Text",
            },
            "@rn-primitives/portal": { PortalHost: "PortalHost" },
            "lucide-react-native": {
                CircleAlert: "CircleAlert",
                Info: "Info",
                Trash2: "Trash2",
                TriangleAlert: "TriangleAlert",
            },
            "@/components/common/ConfirmDialog": "ConfirmDialog",
            "@/contexts/HttpClientProvider": {
                useHttpClient: () => ({
                    get: (path) => {
                        requests.get.push(path);
                        return get(path);
                    },
                    put: (path, body) => {
                        requests.put.push([path, { ...body }]);
                        return put(path, body);
                    },
                    patch: (path, body) => {
                        requests.patch.push([path, { ...body }]);
                        return patch(path, body);
                    },
                    delete: (path) => {
                        requests.delete.push(path);
                        return remove(path);
                    },
                }),
            },
            "@/contexts/custom/AutomationListProvider": {
                useAutomationList: () => list,
            },
            "@/contexts/custom/AutomationProvider": { useAutomation: provider.value },
            "@/contexts/domain/HomeProvider": { useHomes: () => home },
            "@/contexts/ToastProvider": {
                useToast: () => ({ success() {}, error() {}, info() {} }),
            },
            "@/contexts/ThemeProvider": { useTheme: () => theme },
            "@/components/common/Button": "Button",
            "@/components/common/ContentSection": "ContentSection",
            "@/components/common/ConfirmDialog": "ConfirmDialog",
            "@/components/common/FAB": "FAB",
            "@/components/common/Icon": "Icon",
            "@/components/common/Loading": "Loading",
            "@/components/common/SectionHeaderAction": "SectionHeaderAction",
            "@/components/automations/AutomationForm": "AutomationForm",
            "@/components/ui/alert": {
                Alert: "Alert",
                AlertDescription: "AlertDescription",
            },
            "@/components/ui/alert-dialog": {
                AlertDialog: "AlertDialog",
                AlertDialogAction: "AlertDialogAction",
                AlertDialogCancel: "AlertDialogCancel",
                AlertDialogContent: "AlertDialogContent",
                AlertDialogDescription: "AlertDialogDescription",
                AlertDialogFooter: "AlertDialogFooter",
                AlertDialogHeader: "AlertDialogHeader",
                AlertDialogTitle: "AlertDialogTitle",
                AlertDialogTrigger: "AlertDialogTrigger",
            },
        },
    });
    cleanup = focusEffect?.();
    const form = () => route.elements().find((node) => node.type === "AutomationForm");
    const elements = () => [
        ...route.elements(),
        ...(form()?.props.footer ? route.elements(form().props.footer) : []),
    ];
    const buttons = (name) =>
        elements().filter((node) => node.type === "Button" && node.props.name === name);
    const button = (name) =>
        route
            .elements(form()?.props.footer)
            .find((node) => node.type === "Button" && node.props.name === name) ?? buttons(name)[0];
    const dialog = () => elements().find((node) => node.type === "AlertDialog");
    const nativeModal = () => elements().find((node) => node.type === "Modal");
    const dialogContent = () => elements().find((node) => node.type === "AlertDialogContent");
    const portalHost = () => elements().find((node) => node.type === "PortalHost");
    const confirmButton = () => {
        const wrapper = elements().find((node) => node.type === "AlertDialogAction");
        return route
            .elements(wrapper)
            .find((node) => node.type === "Button" && node.props.name === "Delete automation");
    };
    return {
        ...route,
        home,
        provider,
        requests,
        refreshCalls,
        navigation,
        router,
        form,
        elements,
        button,
        buttons,
        dialog,
        nativeModal,
        dialogContent,
        portalHost,
        confirmButton,
        focus() {
            cleanup = focusEffect?.();
        },
        blur() {
            cleanup?.();
            cleanup = undefined;
        },
        retarget(next) {
            routeParams = next;
            route.render();
            route.flushEffects();
        },
        async load() {
            route.flushEffects();
            await settle(route);
        },
    };
}

test("details rejects missing or blank IDs and normalizes array IDs to first value", async () => {
    for (const params of [{}, { automationId: "  " }, { automationId: [] }]) {
        const invalid = mountDetails({ params });
        await invalid.load();
        assert.equal(invalid.requests.get.length, 0);
        assert.equal(invalid.form(), undefined);
    }

    const array = mountDetails({
        params: { automationId: ["automation-1", "other"] },
    });
    await array.load();
    assert.deepEqual(array.requests.get, ["v1/automations/automation-1"]);
    assert.ok(array.form());
});

test("details does not open an editor for failed, malformed, or mismatched reads and can retry", async () => {
    let attempt = 0;
    const route = mountDetails({
        get: async () => {
            attempt++;
            if (attempt === 1) return { isSuccess: false, statusCode: 503 };
            return {
                isSuccess: true,
                response: { json: async () => saved({ name: undefined }) },
            };
        },
    });
    await route.load();
    assert.equal(route.form(), undefined);
    assert.ok(route.button("Retry"));
    await route.button("Retry").props.onPress();
    await settle(route);
    assert.equal(route.form(), undefined, "malformed payload never becomes empty editor");

    const mismatch = mountDetails({
        get: async () => ({
            isSuccess: true,
            response: { json: async () => saved({ homeId: "other-home" }) },
        }),
    });
    await mismatch.load();
    assert.equal(mismatch.form(), undefined);
});

test("details treats an old-shape condition as an invalid read with local Retry", async () => {
    const route = mountDetails({
        get: async () => ({
            isSuccess: true,
            response: {
                json: async () =>
                    saved({
                        conditions: [
                            {
                                operationId: "door",
                                operationName: "door",
                                conditionType: "BooleanCondition",
                                conditionConfiguration: { isOn: false },
                            },
                        ],
                    }),
            },
        }),
    });
    await route.load();
    assert.equal(route.form(), undefined);
    assert.ok(route.button("Retry"));
});

test("late details read cannot bind to a different selected home", async () => {
    const response = deferred();
    const home = { current: { id: "home-1", isOwner: true, canManage: false } };
    const route = mountDetails({ home, get: () => response.promise });
    route.flushEffects();
    assert.deepEqual(route.requests.get, ["v1/automations/automation-1"]);
    home.current = { id: "home-2", isOwner: true, canManage: false };
    route.render();
    response.resolve({
        isSuccess: true,
        response: { json: async () => saved() },
    });
    await settle(route);
    assert.equal(route.form(), undefined);
    assert.equal(route.provider.sessions.length, 0);
});

test("invalidated details reads leave home-change and blank-ID recovery visible", async () => {
    const homeResponse = deferred();
    const home = { current: { id: "home-1", isOwner: true, canManage: false } };
    const homeRoute = mountDetails({ home, get: () => homeResponse.promise });
    homeRoute.flushEffects();
    home.current = { id: "home-2", isOwner: true, canManage: false };
    homeRoute.render();
    homeResponse.resolve({
        isSuccess: true,
        response: { json: async () => saved() },
    });
    await settle(homeRoute);
    assert.ok(homeRoute.button("Return to automations"));
    assert.equal(
        homeRoute.elements().some((node) => node.type === "Loading"),
        false,
    );

    const blankResponse = deferred();
    const blankRoute = mountDetails({ get: () => blankResponse.promise });
    blankRoute.flushEffects();
    blankRoute.retarget({ automationId: "  " });
    blankResponse.resolve({
        isSuccess: true,
        response: { json: async () => saved() },
    });
    await settle(blankRoute);
    assert.ok(blankRoute.button("Return to automations"));
    assert.equal(
        blankRoute.elements().some((node) => node.type === "Loading"),
        false,
    );
});

test("older details read keeps newer valid automation loading until its read settles", async () => {
    const first = deferred();
    const second = deferred();
    const route = mountDetails({
        get: (path) => (path.endsWith("automation-1") ? first.promise : second.promise),
    });
    route.flushEffects();
    route.retarget({ automationId: "automation-2" });
    assert.equal(
        route.elements().some((node) => node.type === "Loading"),
        true,
    );

    first.resolve({ isSuccess: true, response: { json: async () => saved() } });
    await settle(route);
    assert.equal(
        route.elements().some((node) => node.type === "Loading"),
        true,
    );
    assert.equal(route.form(), undefined);

    second.resolve({
        isSuccess: true,
        response: {
            json: async () => saved({ id: "automation-2", name: "Automation B" }),
        },
    });
    await settle(route);
    assert.equal(route.form().props.initialValues.name, "Automation B");
});

test("blurred details read cannot replace a newer same-home automation session", async () => {
    const response = deferred();
    const route = mountDetails({ get: () => response.promise });
    route.flushEffects();
    assert.deepEqual(route.requests.get, ["v1/automations/automation-1"]);
    route.blur();
    const newerSession = {
        token: "new-create-visit",
        homeId: "home-1",
        conditions: [],
        results: [],
    };
    route.provider.session = newerSession;
    response.resolve({
        isSuccess: true,
        response: { json: async () => saved() },
    });
    await settle(route);

    assert.equal(route.provider.session, newerSession);
    assert.equal(route.provider.sessions.length, 0, "stale read never starts a saved session");
});

test("roles control details editing, children and delete for owners and managers while preserving stored history", async () => {
    for (const [role, readOnly, canAddChildren, hasDelete] of [
        ["Display", true, false, false],
        ["Manage", false, true, true],
        ["Owner", false, true, true],
    ]) {
        const home = {
            current: {
                id: "home-1",
                isOwner: role === "Owner",
                canManage: role === "Manage",
            },
        };
        const route = mountDetails({ home });
        await route.load();
        assert.equal(route.form().props.readOnly, readOnly);
        assert.equal(route.form().props.canAddChildren, canAddChildren);
        assert.equal(route.form().props.initialValues.icon, "legacy-icon-key");
        assert.equal(Boolean(route.form().props.footer), hasDelete);
        assert.equal(Boolean(route.form().props.onRemoveSavedChild), canAddChildren);
        assert.deepEqual(route.provider.session.conditions[0].configuration, {
            value: false,
        });
        assert.deepEqual(route.provider.session.conditions[1].configuration, {
            min: -5,
            max: 0,
        });
        assert.equal(route.provider.session.results[0].configuration.value, false);
        assert.equal(route.provider.session.results[1].configuration.value, 0);
    }
});

test("refocusing unchanged details keeps loaded session and does not reread", async () => {
    const route = mountDetails();
    await route.load();
    const token = route.form().props.sessionToken;
    route.blur();
    route.focus();
    route.render();
    assert.deepEqual(route.requests.get, ["v1/automations/automation-1"]);
    assert.equal(route.provider.session.token, token);
});

test("metadata-only save patches only dirty metadata and never rewrites historical children", async () => {
    const route = mountDetails({
        refresh: async () => {
            throw new Error("offline");
        },
    });
    await route.load();
    const form = route.form();
    const values = {
        name: "New name",
        icon: "legacy-icon-key",
        isEnabled: true,
    };
    await form.props.onSubmit(values);
    assert.deepEqual(route.requests.put, []);
    assert.deepEqual(route.requests.patch, [["v1/automations/automation-1", { name: "New name" }]]);
    assert.deepEqual(values, {
        name: "New name",
        icon: "legacy-icon-key",
        isEnabled: true,
    });
    assert.deepEqual(route.provider.session.conditions[1].configuration, { min: -5, max: 0 });
    assert.equal(route.provider.session.results[0].configuration.value, false);
    assert.equal(route.provider.session.results[1].configuration.value, 0);
    assert.deepEqual(route.refreshCalls, ["home-1"]);
    await form.props.onSubmit(values);
    assert.equal(route.requests.patch.length, 1, "refresh failure does not repeat accepted write");
});

test("state saves precede metadata and retry only metadata after a partial acceptance", async () => {
    let patchAttempt = 0;
    const route = mountDetails({
        put: async () => ({ isSuccess: true }),
        patch: async () => ({ isSuccess: ++patchAttempt > 1 }),
    });
    await route.load();
    const submit = route.form().props.onSubmit;
    const values = {
        name: "New name",
        icon: "legacy-icon-key",
        isEnabled: false,
    };
    await submit(values);
    assert.deepEqual(route.requests.put, [
        ["v1/automations/automation-1/state", { isEnabled: false }],
    ]);
    assert.deepEqual(route.requests.patch, [["v1/automations/automation-1", { name: "New name" }]]);

    await route.form().props.onSubmit(values);
    assert.equal(route.requests.put.length, 1);
    assert.equal(route.requests.patch.length, 2);
    assert.deepEqual(route.requests.patch[1][1], { name: "New name" });
});

test("accepted state advances its original baseline but role loss stops the metadata PATCH", async () => {
    const response = deferred();
    const home = { current: { id: "home-1", isOwner: true, canManage: false } };
    const route = mountDetails({ home, put: () => response.promise });
    await route.load();
    const saving = route.form().props.onSubmit({
        name: "New name",
        icon: "legacy-icon-key",
        isEnabled: false,
    });
    assert.equal(route.requests.put.length, 1);
    home.current = { id: "home-1", isOwner: false, canManage: false };
    route.render();
    response.resolve({ isSuccess: true });
    await saving;
    route.render();

    assert.equal(route.requests.patch.length, 0, "permission is rechecked before PATCH");
    assert.equal(
        route.form().props.initialValues.isEnabled,
        false,
        "accepted state stays saved on this visit",
    );
    assert.equal(
        route.form().props.initialValues.name,
        "Old name",
        "unaccepted metadata remains unsaved",
    );
});

test("failed state PUT stops metadata PATCH", async () => {
    const route = mountDetails({
        put: async () => ({ isSuccess: false, statusCode: 503 }),
    });
    await route.load();
    await route.form().props.onSubmit({
        name: "New name",
        icon: "legacy-icon-key",
        isEnabled: false,
    });
    assert.equal(route.requests.put.length, 1);
    assert.equal(route.requests.patch.length, 0);
});

test("late state PUT cannot publish its baseline into a retargeted details editor", async () => {
    const response = deferred();
    const route = mountDetails({
        get: async (path) => ({
            isSuccess: true,
            response: {
                json: async () =>
                    path.endsWith("automation-2")
                        ? saved({ id: "automation-2", name: "Automation B" })
                        : saved(),
            },
        }),
        put: () => response.promise,
    });
    await route.load();
    const saving = route.form().props.onSubmit({
        name: "Automation A draft",
        icon: "legacy-icon-key",
        isEnabled: false,
    });

    route.retarget({ automationId: "automation-2" });
    await route.load();
    assert.deepEqual(route.requests.get, [
        "v1/automations/automation-1",
        "v1/automations/automation-2",
    ]);
    assert.equal(route.provider.sessions.length, 2, JSON.stringify(route.provider.sessions));
    assert.ok(route.form(), route.text());
    assert.equal(route.form().props.initialValues.name, "Automation B");
    response.resolve({ isSuccess: true });
    await saving;
    route.render();

    assert.equal(route.form().props.initialValues.name, "Automation B");
    assert.equal(route.form().props.initialValues.isEnabled, true);
    assert.equal(route.provider.session.automationId, "automation-2");
    assert.equal(route.requests.patch.length, 0, "retargeted save does not continue into PATCH");
    await route.form().props.onSubmit({
        name: "Automation B renamed",
        icon: "legacy-icon-key",
        isEnabled: true,
    });
    assert.deepEqual(route.requests.patch, [
        ["v1/automations/automation-2", { name: "Automation B renamed" }],
    ]);
});

test("late metadata PATCH cannot overwrite a retargeted details editor", async () => {
    const response = deferred();
    const route = mountDetails({
        get: async (path) => ({
            isSuccess: true,
            response: {
                json: async () =>
                    path.endsWith("automation-2")
                        ? saved({ id: "automation-2", name: "Automation B" })
                        : saved(),
            },
        }),
        patch: () => response.promise,
    });
    await route.load();
    const saving = route.form().props.onSubmit({
        name: "Automation A accepted name",
        icon: "legacy-icon-key",
        isEnabled: true,
    });
    assert.deepEqual(route.requests.patch, [
        ["v1/automations/automation-1", { name: "Automation A accepted name" }],
    ]);

    route.retarget({ automationId: "automation-2" });
    await route.load();
    assert.deepEqual(route.requests.get, [
        "v1/automations/automation-1",
        "v1/automations/automation-2",
    ]);
    assert.ok(route.form(), route.text());
    response.resolve({ isSuccess: true });
    await saving;
    route.render();

    assert.equal(route.form().props.initialValues.name, "Automation B");
    assert.equal(route.provider.session.automationId, "automation-2");
    await route.form().props.onSubmit({
        name: "Automation B renamed",
        icon: "legacy-icon-key",
        isEnabled: true,
    });
    assert.deepEqual(route.requests.patch[1], [
        "v1/automations/automation-2",
        { name: "Automation B renamed" },
    ]);
});

test("retained details save callback cannot write after route blur", async () => {
    const route = mountDetails();
    await route.load();
    const submit = route.form().props.onSubmit;
    route.blur();
    await submit({
        name: "New name",
        icon: "legacy-icon-key",
        isEnabled: true,
    });
    assert.deepEqual(route.requests.put, []);
    assert.deepEqual(route.requests.patch, []);
});

test("owner delete uses its named native modal; Cancel and Android Back issue no request; accepted delete returns once", async () => {
    let deleteCount = 0;
    let replaceCount = 0;
    const route = mountDetails({
        canGoBack: false,
        remove: async () => {
            deleteCount++;
            return { isSuccess: true };
        },
        replace: () => {
            if (++replaceCount === 1) throw new Error("router unavailable");
        },
    });
    route.focus();
    await route.load();

    route.button("Delete automation").props.onPress();
    route.render();
    assert.equal(route.dialog().props.open, true);
    const modal = route.nativeModal();
    assert.ok(modal, "confirmation renders a native modal");
    assert.equal(modal.props.visible, true);
    assert.equal(route.portalHost().props.name, route.dialogContent().props.portalHost);
    const cancel = route.elements().find((node) => node.type === "AlertDialogCancel");
    route
        .elements(cancel)
        .find((node) => node.type === "Button")
        .props.onPress();
    route.render();
    assert.equal(deleteCount, 0);
    assert.equal(route.nativeModal().props.visible, false);

    route.button("Delete automation").props.onPress();
    route.render();
    route.nativeModal().props.onRequestClose();
    route.render();
    assert.equal(deleteCount, 0, "Android Back only dismisses confirmation");
    assert.equal(route.nativeModal().props.visible, false);

    route.button("Delete automation").props.onPress();
    route.render();
    const confirm = route.confirmButton();
    assert.ok(confirm);
    await confirm.props.onPress();
    route.render();
    assert.equal(deleteCount, 1);
    assert.equal(route.refreshCalls.length, 1);
    assert.equal(route.form().props.accepted, true);
    const retry = route.form().props.onSubmit;
    await retry({
        name: "Old name",
        icon: "legacy-icon-key",
        isEnabled: true,
    });
    assert.equal(deleteCount, 1);
    assert.deepEqual(route.navigation, [
        ["replace", "/automation/list"],
        ["replace", "/automation/list"],
    ]);
});

test("retained read Retry cannot release a pending automation write", async () => {
    for (const kind of ["metadata", "state", "delete"]) {
        let reads = 0;
        const response = deferred();
        const route = mountDetails({
            get: async () =>
                ++reads === 1
                    ? { isSuccess: false, statusCode: 503 }
                    : { isSuccess: true, response: { json: async () => saved() } },
            patch: () => response.promise,
            put: () => response.promise,
            remove: () => response.promise,
        });
        await route.load();
        const retryRead = route.button("Retry").props.onPress;
        retryRead();
        await settle(route);
        const token = route.form().props.sessionToken;
        const save = route.form().props.onSubmit;
        const values = {
            name: kind === "metadata" ? "New name" : "Old name",
            icon: "legacy-icon-key",
            isEnabled: kind !== "state",
        };
        route.button("Delete automation").props.onPress();
        route.render();
        const confirm = route.confirmButton().props.onPress;
        const writing = kind === "delete" ? confirm() : save(values);
        route.render();
        assert.equal(route.form().props.pending, true);

        retryRead();
        await settle(route);
        assert.equal(route.requests.get.length, 2, `${kind}: Retry cannot reread during a write`);
        assert.equal(route.form().props.sessionToken, token);
        assert.equal(route.form().props.pending, true);
        await save(values);
        await confirm();
        assert.equal(
            route.requests.patch.length + route.requests.put.length + route.requests.delete.length,
            1,
            `${kind}: Retry cannot unlock another write`,
        );

        response.resolve({ isSuccess: true });
        await writing;
        route.render();
        assert.equal(route.form().props.pending, false);
    }
});

test("retained read Retry preserves accepted automation deletion and return-only recovery", async () => {
    for (const automationId of ["automation-1", "automation-2"]) {
        let reads = 0;
        let returnAvailable = false;
        const route = mountDetails({
            get: async (path) =>
                ++reads === 1
                    ? { isSuccess: false, statusCode: 503 }
                    : {
                          isSuccess: true,
                          response: {
                              json: async () =>
                                  path.endsWith("automation-2")
                                      ? saved({ id: "automation-2" })
                                      : saved(),
                          },
                      },
            back: () => {
                if (!returnAvailable) throw new Error("router unavailable");
            },
        });
        await route.load();
        const retryRead = route.button("Retry").props.onPress;
        retryRead();
        await settle(route);
        if (automationId === "automation-2") {
            route.retarget({ automationId });
            await route.load();
        }

        route.button("Delete automation").props.onPress();
        route.render();
        const confirm = route.confirmButton().props.onPress;
        await confirm();
        route.render();
        assert.equal(route.form().props.accepted, true);
        const acceptedToken = route.form().props.sessionToken;
        const readsBeforeRetry = route.requests.get.length;

        retryRead();
        await settle(route);
        assert.equal(route.requests.get.length, readsBeforeRetry, "Retry cannot reread deletion");
        assert.equal(route.form().props.accepted, true);
        assert.equal(route.form().props.sessionToken, acceptedToken);
        await confirm();
        returnAvailable = true;
        route.blur();
        route.focus();
        await settle(route);
        assert.deepEqual(route.requests.delete, [`v1/automations/${automationId}`]);
        assert.equal(route.requests.get.length, readsBeforeRetry);
        assert.equal(route.navigation.length, 3, "retained confirm and refocus retry only return");
    }
});

test("stale automation A confirmation cannot delete automation B after route retarget", async () => {
    const route = mountDetails({
        get: async (path) => ({
            isSuccess: true,
            response: {
                json: async () =>
                    path.endsWith("automation-2")
                        ? saved({ id: "automation-2", name: "Automation B" })
                        : saved(),
            },
        }),
    });
    await route.load();
    route.button("Delete automation").props.onPress();
    route.render();
    const staleConfirm = route.confirmButton();
    assert.ok(staleConfirm);

    route.retarget({ automationId: "automation-2" });
    await route.load();
    assert.equal(route.nativeModal().props.visible, false, "new visit dismisses A's dialog");
    await staleConfirm.props.onPress();

    assert.deepEqual(route.requests.delete, [], "A's retained confirmation cannot delete B");
    assert.equal(route.form().props.initialValues.name, "Automation B");
    assert.equal(route.form().props.accepted, false);
});

test("selected-home change dismisses open owner delete confirmation and blocks its action", async () => {
    const home = { current: { id: "home-1", isOwner: true, canManage: false } };
    const route = mountDetails({ home });
    await route.load();
    route.button("Delete automation").props.onPress();
    route.render();
    const staleConfirm = route.confirmButton();
    assert.equal(route.nativeModal().props.visible, true);

    home.current = { id: "home-2", isOwner: true, canManage: false };
    route.render();
    assert.equal(route.nativeModal(), undefined, "invalid home removes the modal host");
    await staleConfirm.props.onPress();

    assert.deepEqual(route.requests.delete, []);
});

test("late delete for A cannot accept or unlock B while B saves", async () => {
    const deleteResponse = deferred();
    const patchResponse = deferred();
    const route = mountDetails({
        get: async (path) => ({
            isSuccess: true,
            response: {
                json: async () =>
                    path.endsWith("automation-2")
                        ? saved({ id: "automation-2", name: "Automation B" })
                        : saved(),
            },
        }),
        remove: () => deleteResponse.promise,
        patch: (path) => (path.endsWith("automation-2") ? patchResponse.promise : undefined),
    });
    await route.load();
    route.button("Delete automation").props.onPress();
    route.render();
    const deletingA = route.confirmButton().props.onPress();

    route.retarget({ automationId: "automation-2" });
    await route.load();
    const saveB = route.form().props.onSubmit({
        name: "Automation B renamed",
        icon: "legacy-icon-key",
        isEnabled: true,
    });
    route.render();
    assert.deepEqual(route.requests.patch, [
        ["v1/automations/automation-2", { name: "Automation B renamed" }],
    ]);
    assert.equal(route.form().props.pending, true);

    deleteResponse.resolve({ isSuccess: true });
    await deletingA;
    route.render();
    assert.equal(route.form().props.accepted, false);
    assert.ok(route.form().props.footer, "B keeps its owner delete action");
    assert.equal(route.form().props.pending, true, "A completion cannot clear B's pending save");
    assert.deepEqual(route.navigation, []);
    await route.form().props.onSubmit({
        name: "Duplicate while B pending",
        icon: "legacy-icon-key",
        isEnabled: true,
    });
    assert.equal(route.requests.patch.length, 1, "B stays locked until its save settles");

    patchResponse.resolve({ isSuccess: true });
    await saveB;
    await route.form().props.onSubmit({
        name: "Automation B saved again",
        icon: "legacy-icon-key",
        isEnabled: true,
    });
    assert.equal(route.requests.patch.length, 2, "B accepts a later save after its own request");
    assert.deepEqual(route.navigation, []);
});

test("accepted A delete return failure does not lock B or suppress B save", async () => {
    const route = mountDetails({
        get: async (path) => ({
            isSuccess: true,
            response: {
                json: async () =>
                    path.endsWith("automation-2")
                        ? saved({ id: "automation-2", name: "Automation B" })
                        : saved(),
            },
        }),
        back: () => {
            throw new Error("Back failed");
        },
    });
    await route.load();
    route.button("Delete automation").props.onPress();
    route.render();
    await route.confirmButton().props.onPress();
    route.render();
    assert.equal(route.form().props.accepted, true);

    route.retarget({ automationId: "automation-2" });
    await route.load();
    assert.equal(route.form().props.accepted, false);
    assert.ok(route.form().props.footer, "B retains its owner controls");
    await route.form().props.onSubmit({
        name: "Automation B renamed",
        icon: "legacy-icon-key",
        isEnabled: true,
    });
    assert.deepEqual(route.requests.patch, [
        ["v1/automations/automation-2", { name: "Automation B renamed" }],
    ]);
    assert.deepEqual(route.requests.delete, ["v1/automations/automation-1"]);
});

test("a retained delete confirmation cannot delete after live role loss", async () => {
    const home = { current: { id: "home-1", isOwner: true, canManage: false } };
    const route = mountDetails({ home });
    await route.load();
    const confirm = route.form().props.footer;
    const trigger = route.button("Delete automation");
    assert.ok(confirm && trigger);
    trigger.props.onPress();
    route.render();
    const staleConfirm = route.confirmButton();
    assert.equal(route.nativeModal().props.visible, true);

    home.current = { id: "home-1", isOwner: false, canManage: false };
    route.render();
    route.flushEffects();
    route.render();
    assert.equal(route.nativeModal().props.visible, false);
    staleConfirm.props.onPress();
    await settle(route);
    assert.equal(route.requests.delete.length, 0);
    assert.equal(route.form().props.canAddChildren, false);
    assert.equal(route.form().props.footer, undefined, "a viewer cannot delete the automation");

    const manager = mountDetails({
        home: { current: { id: "home-1", isOwner: false, canManage: true } },
    });
    await manager.load();
    manager.button("Delete automation").props.onPress();
    manager.render();
    await manager.confirmButton().props.onPress();
    await settle(manager);
    assert.deepEqual(manager.requests.delete, ["v1/automations/automation-1"], "managers delete");
});

const savedTrigger = (id, operationId = id) => ({
    id,
    type: "Operation",
    operationId,
    operationName: operationId,
    configuration: {},
});
const withRules = (overrides = {}) =>
    saved({
        lastTriggeredAtUtc: "2026-12-21T10:55:15Z",
        triggers: [savedTrigger("trigger-1"), savedTrigger("trigger-2")],
        conditions: [{ id: "condition-1", ...condition("door", "Boolean", { value: false }) }],
        results: [
            { id: "result-1", ...result("lamp", false) },
            { id: "result-2", ...result("heater", 0) },
        ],
        ...overrides,
    });
const getRules = (overrides) => async () => ({
    isSuccess: true,
    response: { json: async () => withRules(overrides) },
});
const childDialog = (route) => route.elements().find((node) => node.type === "ConfirmDialog");

test("details validate triggers and last run, and warn when an automation has no trigger", async () => {
    const route = mountDetails({ get: getRules() });
    await route.load();
    assert.equal(route.form().props.lastTriggeredAtUtc, "2026-12-21T10:55:15Z");
    assert.equal(route.form().props.notice, undefined);
    assert.equal(route.provider.session.triggers.length, 2);

    const legacy = mountDetails();
    await legacy.load();
    assert.equal(legacy.provider.session.triggers.length, 0, "a missing list is an empty list");
    assert.ok(
        JSON.stringify(legacy.form().props.notice).includes(
            "This automation has no trigger, so it never runs. Add a trigger.",
        ),
    );
    const viewer = mountDetails({
        home: { current: { id: "home-1", isOwner: false, canManage: false } },
    });
    await viewer.load();
    const viewerNotice = JSON.stringify(viewer.form().props.notice);
    assert.ok(viewerNotice.includes("so it never runs."));
    assert.equal(viewerNotice.includes("Add a trigger"), false, "a viewer cannot add one");

    for (const overrides of [
        { triggers: [{ id: "trigger-1", type: "Operation" }] },
        { triggers: "none" },
        { lastTriggeredAtUtc: "not a date" },
        { conditions: [{ id: 4, ...condition("door", "Boolean", { value: false }) }] },
    ]) {
        const invalid = mountDetails({ get: getRules(overrides) });
        await invalid.load();
        assert.equal(invalid.form(), undefined, JSON.stringify(overrides));
        assert.ok(invalid.text().includes("Couldn't load this automation. Try again."));
    }
    const future = mountDetails({
        get: getRules({ triggers: [{ ...savedTrigger("trigger-1"), type: "Schedule" }] }),
    });
    await future.load();
    assert.ok(future.form(), "an unknown trigger type keeps the automation readable");
});

test("managers remove a saved trigger, condition or result after confirmation", async () => {
    for (const [kind, id, path] of [
        ["trigger", "trigger-1", "v1/automations/triggers/trigger-1"],
        ["condition", "condition-1", "v1/automations/conditions/condition-1"],
        ["result", "result-2", "v1/automations/results/result-2"],
    ]) {
        for (const statusCode of [200, 404]) {
            const route = mountDetails({
                home: { current: { id: "home-1", isOwner: false, canManage: true } },
                get: getRules(),
                remove: async () => ({ isSuccess: statusCode === 200, statusCode }),
            });
            await route.load();
            assert.equal(childDialog(route).props.visible, false);
            route.form().props.onRemoveSavedChild(kind, id);
            route.render();
            assert.equal(childDialog(route).props.visible, true);
            assert.equal(childDialog(route).props.title, `Remove this ${kind}?`);
            assert.equal(childDialog(route).props.confirmLabel, `Remove ${kind}`);
            assert.equal(route.requests.delete.length, 0, "nothing is sent before confirmation");

            childDialog(route).props.onCancel();
            route.render();
            assert.equal(childDialog(route).props.visible, false);
            assert.equal(route.requests.delete.length, 0);

            route.form().props.onRemoveSavedChild(kind, id);
            route.render();
            childDialog(route).props.onConfirm();
            await settle(route);
            assert.deepEqual(route.requests.delete, [path]);
            assert.equal(
                route.provider.session[`${kind}s`].some((item) => item.id === id),
                false,
                `${kind} leaves the session after status ${statusCode}`,
            );
            assert.deepEqual(route.refreshCalls, ["home-1"]);
            assert.equal(route.form().props.actionError, "");
            assert.equal(route.form().props.pending, false);
            assert.deepEqual(route.requests.get, ["v1/automations/automation-1"], "no reread");
        }
    }
});

test("a refused or failed child removal keeps the row and explains it inline", async () => {
    for (const [kind, response, message] of [
        [
            "trigger",
            { isSuccess: false, statusCode: 400 },
            "Add another trigger before you remove this one.",
        ],
        [
            "trigger",
            { isSuccess: false, statusCode: 500 },
            "Couldn't remove this trigger. Try again.",
        ],
        [
            "condition",
            { isSuccess: false, statusCode: 400 },
            "Couldn't remove this condition. Try again.",
        ],
        ["result", undefined, "Couldn't remove this result. Try again."],
    ]) {
        const route = mountDetails({
            get: getRules(),
            remove: async () => {
                if (!response) throw new Error("offline");
                return response;
            },
        });
        await route.load();
        route.form().props.onRemoveSavedChild(kind, `${kind}-1`);
        route.render();
        childDialog(route).props.onConfirm();
        await settle(route);
        assert.equal(route.form().props.actionError, message);
        assert.equal(route.provider.session[`${kind}s`].length, kind === "condition" ? 1 : 2);
        assert.deepEqual(route.refreshCalls, []);
        assert.equal(route.form().props.pending, false, "the form unlocks for a retry");
    }
});

test("child removal shares the write lock and needs a manager on the current visit", async () => {
    const pendingDelete = deferred();
    const home = { current: { id: "home-1", isOwner: true, canManage: false } };
    const route = mountDetails({ home, get: getRules(), remove: () => pendingDelete.promise });
    await route.load();
    const open = route.form().props.onRemoveSavedChild;
    open("trigger", "trigger-1");
    route.render();
    const confirm = childDialog(route).props.onConfirm;
    confirm();
    route.render();
    assert.equal(route.form().props.pending, true);
    assert.equal(route.requests.delete.length, 1);

    open("result", "result-1");
    route.render();
    assert.equal(childDialog(route).props.visible, false, "no second removal opens while one runs");
    await route.form().props.onSubmit({ name: "Other", icon: "legacy-icon-key", isEnabled: true });
    assert.equal(route.requests.patch.length, 0, "a save cannot start during a removal");
    pendingDelete.resolve({ isSuccess: true, statusCode: 200 });
    await settle(route);
    assert.equal(route.form().props.pending, false);

    open("result", "result-1");
    route.render();
    assert.equal(childDialog(route).props.visible, true);
    const staleConfirm = childDialog(route).props.onConfirm;
    home.current = { id: "home-1", isOwner: false, canManage: false };
    route.render();
    route.flushEffects();
    route.render();
    assert.equal(childDialog(route).props.visible, false, "role loss closes the dialog");
    assert.equal(route.form().props.onRemoveSavedChild, undefined);
    staleConfirm();
    open("result", "result-1");
    await settle(route);
    assert.equal(route.requests.delete.length, 1, "a viewer cannot remove");

    home.current = { id: "home-1", isOwner: true, canManage: false };
    route.render();
    route.blur();
    open("result", "result-1");
    route.render();
    assert.equal(childDialog(route).props.visible, false, "nothing opens while blurred");
});

test("details pass run limits to the form and reject malformed typed children", async () => {
    const runLimits = {
        cooldownSeconds: 30,
        cooldownEndsAtUtc: null,
        runsToday: 3,
        runsPerDay: 20,
    };
    const route = mountDetails({ get: getRules({ runLimits }) });
    await route.load();
    assert.deepEqual(JSON.parse(JSON.stringify(route.form().props.runLimits)), runLimits);

    for (const overrides of [
        { runLimits: { ...runLimits, runsToday: -1 } },
        { runLimits: { cooldownSeconds: 30 } },
        { conditions: [condition("door", "Boolean", { value: "false" })] },
        { conditions: [condition("temp", "Number", { min: 0 })] },
        { conditions: [condition("mode", "Option", { values: [] })] },
        { results: [{ type: "Operation", operationId: "lamp", operationName: "lamp" }] },
        { results: [result("lamp", null)] },
    ]) {
        const invalid = mountDetails({ get: getRules(overrides) });
        await invalid.load();
        assert.equal(invalid.form(), undefined, JSON.stringify(overrides));
    }
    for (const overrides of [
        { conditions: [condition("mode", "Option", { values: ["Eco", "Night"] })] },
        { conditions: [condition("clock", "Schedule", { at: "07:00" })] },
        { results: [result("lamp", "Eco"), result("dimmer", 40), result("plug", true)] },
    ]) {
        const valid = mountDetails({ get: getRules(overrides) });
        await valid.load();
        assert.ok(valid.form(), JSON.stringify(overrides));
    }
});

test("a rejected rename explains a name that already exists in the home", async () => {
    const route = mountDetails({
        patch: async () => ({
            isSuccess: false,
            statusCode: 409,
            response: { json: async () => ({ errors: [{ code: "NameAlreadyExists" }] }) },
        }),
    });
    await route.load();
    await route.form().props.onSubmit({ name: "Taken", icon: "legacy-icon-key", isEnabled: true });
    route.render();
    assert.deepEqual(route.requests.patch, [["v1/automations/automation-1", { name: "Taken" }]]);
    assert.equal(
        route.form().props.actionError,
        "An automation with this name already exists in this home.",
    );
});

test("details explain why an automation needs a review and what is missing", async () => {
    const review = {
        requiresReview: true,
        type: "OperationDeleted",
        description: "Deleted operations: Motion.",
    };
    const notice = async (overrides, home) => {
        const route = mountDetails({
            get: getRules({ isEnabled: false, review, ...overrides }),
            ...(home && { home: { current: { id: "home-1", ...home } } }),
        });
        await route.load();
        return JSON.stringify(route.form().props.notice) ?? "";
    };
    assert.match(await notice({}), /Deleted operations: Motion\. Check its triggers/);
    const withoutTrigger = await notice({ triggers: [] });
    assert.match(withoutTrigger, /Add a trigger, then enable it\./);
    assert.doesNotMatch(withoutTrigger, /so it never runs/, "one alert covers both");
    assert.doesNotMatch(await notice({}, { isOwner: false, canManage: false }), /enable it/);
    assert.equal(await notice({ isEnabled: true }), "");
});
