import assert from "node:assert/strict";
import test from "node:test";
import { mountNativeComponent } from "./nativeComponentHarness.mjs";

const theme = {
    current: {
        colors: {
            background: "background",
            authForeground: "foreground",
            authMuted: "muted",
            authPrimary: "primary",
            authOnPrimary: "on-primary",
            authBackground: "field",
            authFieldBackground: "field",
            authBorder: "border",
            authFocus: "focus",
            error: "error",
        },
    },
};

const devices = [
    { id: "device-a", name: "Device A" },
    { id: "device-b", name: "Device B" },
];

const operation = (id, type = "Text", name = id) => ({ id, name, type });
const operations = Array.from({ length: 11 }, (_, index) =>
    operation(`operation-${index + 1}`, "Text", `Operation ${index + 1}`),
);

const conditionValue = {
    operationId: "op",
    operationName: "Lamp",
    type: "Text",
    configuration: { value: " exact text " },
};
const resultValue = {
    type: "Operation",
    operationId: "op",
    operationName: "Lamp",
    configuration: { value: 0 },
};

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

function mountForm(
    kind,
    {
        get,
        operationItems = operations,
        onSubmit = async () => {},
        pending = false,
        accepted = false,
        deviceItems = devices,
        deviceLoading = false,
        deviceError = null,
        refreshDevices = async () => {},
        getOperation,
        usedOperationIds = [],
    } = {},
) {
    const formFile = {
        condition: "src/components/automations/conditions/AutomationConditionForm.tsx",
        result: "src/components/automations/results/AutomationResultForm.tsx",
        trigger: "src/components/automations/triggers/AutomationTriggerForm.tsx",
    }[kind];
    const requests = [];
    const accessibilityFocus = [];
    const deviceState = {
        items: deviceItems,
        loading: deviceLoading,
        error: deviceError,
        refresh: refreshDevices,
    };
    const form = mountNativeComponent(formFile, {
        props: { pending, accepted, onSubmit, ...(kind === "trigger" && { usedOperationIds }) },
        modules: {
            "react-native": {
                StyleSheet: { create: (styles) => styles },
                View: "View",
                Text: "Text",
                Pressable: "Pressable",
                ActivityIndicator: "ActivityIndicator",
                AccessibilityInfo: {
                    setAccessibilityFocus: (target) => accessibilityFocus.push(target),
                },
                findNodeHandle: (target) => target?.id ?? null,
            },
            "react-native-keyboard-controller": {
                KeyboardAwareScrollView: "KeyboardAwareScrollView",
            },
            "lucide-react-native": {
                Check: "Check",
                ChevronDown: "ChevronDown",
                CircleAlert: "CircleAlert",
            },
            "expo-router": {
                useRouter: () => ({ canGoBack: () => true, back: () => {} }),
            },
            "@/contexts/ThemeProvider": { useTheme: () => theme },
            "@/contexts/HttpClientProvider": {
                useHttpClient: () => ({
                    get: (path) => {
                        requests.push(path);
                        const read = /^v1\/devices\/operations\/([^/?]+)$/.exec(path);
                        if (read) {
                            const id = decodeURIComponent(read[1]);
                            if (getOperation) return getOperation(id, path);
                            const item = operationItems.find((entry) => entry.id === id);
                            return Promise.resolve(
                                item
                                    ? {
                                          isSuccess: true,
                                          response: {
                                              json: async () => ({ configuration: {}, ...item }),
                                          },
                                      }
                                    : { isSuccess: false, statusCode: 404 },
                            );
                        }
                        return get
                            ? get(path)
                            : Promise.resolve({
                                  isSuccess: true,
                                  response: { json: async () => ({ items: operationItems }) },
                              });
                    },
                }),
            },
            "@/contexts/custom/DeviceListProvider": {
                useDeviceList: () => ({
                    devices: deviceState.items,
                    loading: deviceState.loading,
                    error: deviceState.error,
                    refresh: deviceState.refresh,
                }),
            },
            "@/contexts/custom/AutomationProvider": {
                useAutomation: () => ({
                    addCondition: async () => {},
                    addResult: async () => {},
                }),
            },
            "@/contexts/ToastProvider": {
                useToast: () => ({ error() {}, info() {}, httpError() {} }),
            },
            "@/components/common/BottomSheetSelect": "BottomSheetSelect",
            "@/components/common/Input": "Input",
            "@/components/device/widgets/forms/OperationValueField": "OperationValueField",
            "@/components/automations/conditions/OptionSetField": "OptionSetField",
            "@/components/common/Button": "Button",
            "@/components/common/Dropdown": "Dropdown",
            "@/components/common/SwitchDropdown": "SwitchDropdown",
            "@/components/common/ImageButton": "ImageButton",
            "@/components/common/Text": "Text",
            "@/components/common/FormSection": "FormSection",
            "@/components/ui/alert": {
                Alert: "Alert",
                AlertDescription: "AlertDescription",
            },
            "@/components/ui/text": { Text: "Text" },
        },
    });
    form.flushEffects();
    return { form, requests, deviceState, accessibilityFocus };
}

function elements(component) {
    return component.elements();
}

function field(component, title) {
    return elements(component).find((node) => node.type === "Input" && node.props.title === title);
}

function valueField(component, title = "Value to send") {
    return elements(component).find(
        (node) => node.type === "OperationValueField" && node.props.title === title,
    );
}

async function pickOperation(component, label) {
    choose(component, "Operation", label);
    await settle(component);
}

function draftTitle(kind) {
    return kind === "condition" ? "Required value" : "Value to send";
}

function setDraft(component, kind, value) {
    valueField(component, draftTitle(kind)).props.onChange(value);
    component.render();
}

function draftValueOf(component, kind) {
    return valueField(component, draftTitle(kind)).props.value;
}

function optionSet(component, title = "Required values") {
    return elements(component).find(
        (node) => node.type === "OptionSetField" && node.props.title === title,
    );
}

function selector(component, title) {
    return elements(component).find(
        (node) => node.type === "BottomSheetSelect" && node.props.title === title,
    );
}

function button(component, name) {
    return elements(component).find((node) => node.type === "Button" && node.props.name === name);
}

function textContent(component) {
    const strings = [];
    const visit = (value) => {
        if (typeof value === "string") strings.push(value);
        else if (Array.isArray(value)) value.forEach(visit);
        else if (value && typeof value === "object") {
            visit(value.props?.children);
            visit(value.props?.title);
            visit(value.props?.accessibilityLabel);
            visit(value.props?.error);
        }
    };
    visit(component.output());
    return strings.join(" ");
}

function plain(value) {
    return value === undefined ? undefined : JSON.parse(JSON.stringify(value));
}

async function submitForm(component, kind) {
    await button(component, addButton(kind)).props.onPress();
    component.render();
}

function choose(component, title, label) {
    const control = selector(component, title);
    assert.ok(control, `real form exposes a ${title} selection field`);
    const option = control.props.options.find((item) => item.label === label);
    assert.ok(option, `${title} offers ${label}`);
    option.onPress();
    component.render();
    component.flushEffects();
}

function addButton(kind) {
    return `Add ${kind}`;
}

function submitRoute(child, value) {
    const submit = child.form()?.props.onSubmit;
    assert.equal(typeof submit, "function", "route passes its child form an async submit handler");
    return submit(value);
}

function mountChildRoute(
    kind,
    {
        params = { sessionToken: "session-1" },
        home = { current: { id: "home-1", isOwner: true, canManage: false } },
        session,
        put = async () => ({ isSuccess: true }),
        canGoBack = true,
        back = () => {},
        replace = () => {},
    } = {},
) {
    const rawAutomationId = params.automationId;
    const automationId = Array.isArray(rawAutomationId) ? rawAutomationId[0] : rawAutomationId;
    let currentSession = session ?? {
        token: "session-1",
        homeId: "home-1",
        ...(automationId && { automationId }),
        triggers: [],
        conditions: [],
        results: [],
    };
    const requests = [];
    const appendCalls = [];
    const navigation = [];
    const toasts = [];
    const provider = {
        value: () => ({
            session: currentSession,
            isCurrentSession: (token) =>
                currentSession?.token === token && currentSession.homeId === home.current?.id,
            appendCondition: (token, value) => {
                appendCalls.push(["condition", token, value]);
                if (token !== currentSession?.token) return false;
                currentSession = {
                    ...currentSession,
                    conditions: [...currentSession.conditions, value],
                };
                return true;
            },
            appendTrigger: (token, value) => {
                appendCalls.push(["trigger", token, value]);
                if (
                    token !== currentSession?.token ||
                    currentSession.triggers.some((item) => item.operationId === value.operationId)
                )
                    return false;
                currentSession = {
                    ...currentSession,
                    triggers: [...currentSession.triggers, value],
                };
                return true;
            },
            appendResult: (token, value) => {
                appendCalls.push(["result", token, value]);
                if (token !== currentSession?.token) return false;
                currentSession = { ...currentSession, results: [...currentSession.results, value] };
                return true;
            },
        }),
        get session() {
            return currentSession;
        },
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
    const Kind = kind[0].toUpperCase() + kind.slice(1);
    const formName = `Automation${Kind}Form`;
    const file = `src/app/(app)/automation/${kind}s/add.tsx`;
    const route = mountNativeComponent(file, {
        modules: {
            "expo-router": {
                useLocalSearchParams: () => routeParams,
                useFocusEffect: (callback) => (focusEffect = callback),
                useRouter: () => router,
            },
            "react-native": { StyleSheet: { create: (styles) => styles }, View: "View" },
            "lucide-react-native": { CircleAlert: "CircleAlert", Check: "Check" },
            "@/contexts/HttpClientProvider": {
                useHttpClient: () => ({
                    put: (path, body) => {
                        requests.push([path, JSON.parse(JSON.stringify(body))]);
                        return put(path, body);
                    },
                }),
            },
            "@/contexts/custom/AutomationProvider": { useAutomation: provider.value },
            "@/contexts/domain/HomeProvider": { useHomes: () => home },
            "@/contexts/AutomationProvider": { useAutomation: provider.value },
            "@/contexts/ToastProvider": {
                useToast: () => ({
                    success: (message) => toasts.push(["success", message]),
                    error: (message) => toasts.push(["error", message]),
                    info: (message) => toasts.push(["info", message]),
                }),
            },
            "@/contexts/ThemeProvider": { useTheme: () => theme },
            "@/components/common/Button": "Button",
            "@/components/common/FormSection": "FormSection",
            "@/components/common/Loading": "Loading",
            "@/components/ui/alert": { Alert: "Alert", AlertDescription: "AlertDescription" },
            [`@/components/automations/${kind}s/${formName}`]: formName,
        },
    });
    route.flushEffects();
    cleanup = focusEffect?.();
    const form = () => route.elements().find((node) => node.type === formName);
    return {
        route,
        home,
        provider,
        requests,
        appendCalls,
        navigation,
        toasts,
        router,
        form,
        focus() {
            cleanup = focusEffect?.();
        },
        blur() {
            cleanup?.();
            cleanup = undefined;
        },
        retarget(next, nextSession) {
            cleanup?.();
            routeParams = next;
            if (nextSession) currentSession = nextSession;
            route.render();
            route.flushEffects();
            cleanup = focusEffect?.();
        },
    };
}

test("condition form loads entire operation collection and can submit operation eleven", async () => {
    const submitted = [];
    const { form, requests } = mountForm("condition", {
        onSubmit: async (value) => submitted.push(value),
        get: async (path) => ({
            isSuccess: true,
            response: {
                json: async () => ({
                    items: path.includes("size=2147483647") ? operations : operations.slice(0, 10),
                }),
            },
        }),
    });
    choose(form, "Device", "Device A");
    await settle(form);
    assert.deepEqual(requests, ["v1/devices/operations/display?deviceId=device-a&size=2147483647"]);
    await pickOperation(form, "Operation 11");
    assert.equal(requests.at(-1), "v1/devices/operations/operation-11");
    valueField(form, "Required value").props.onChange(" exact text ");
    form.render();
    await submitForm(form, "condition");
    assert.deepEqual(plain(submitted[0]), {
        operationId: "operation-11",
        operationName: "Operation 11",
        type: "Text",
        configuration: { value: " exact text " },
    });
});

test("result form loads entire operation collection and submits a typed text value", async () => {
    const submitted = [];
    const { form, requests } = mountForm("result", {
        onSubmit: async (value) => submitted.push(value),
        get: async (path) => ({
            isSuccess: true,
            response: {
                json: async () => ({
                    items: path.includes("size=2147483647") ? operations : operations.slice(0, 10),
                }),
            },
        }),
    });
    choose(form, "Device", "Device A");
    await settle(form);
    assert.deepEqual(requests, ["v1/devices/operations/display?deviceId=device-a&size=2147483647"]);
    await pickOperation(form, "Operation 11");
    assert.deepEqual(requests.at(-1), "v1/devices/operations/operation-11");
    valueField(form).props.onChange("0");
    form.render();
    await submitForm(form, "result");
    assert.deepEqual(plain(submitted[0]), {
        type: "Operation",
        operationId: "operation-11",
        operationName: "Operation 11",
        configuration: { value: "0" },
    });
});

test("condition form maps all supported operation types and preserves Boolean false", async () => {
    const submitted = [];
    const supported = [
        operation("bool", "Boolean", "Boolean"),
        operation("number", "Number", "Number"),
        { ...operation("integer", "Integer", "Integer"), configuration: { min: 0, max: 100 } },
        operation("text", "Text", "Text"),
        operation("color", "HexColor", "Hex color"),
        {
            ...operation("options", "Options", "Options"),
            configuration: { options: [{ name: "Eco" }, { name: "Comfort" }, { name: "Boost" }] },
        },
    ];
    const { form } = mountForm("condition", {
        operationItems: supported,
        onSubmit: async (value) => submitted.push(value),
    });
    choose(form, "Device", "Device A");
    await settle(form);
    assert.equal(
        elements(form).find((node) => node.type === "FormSection").props.helper,
        "Choose a device operation and the value that meets this condition.",
    );

    await pickOperation(form, "Boolean");
    assert.equal(valueField(form, "Required value").props.operation.type, "Boolean");
    assert.equal(valueField(form, "Required value").props.value, false);
    assert.equal(
        elements(form).find((node) => node.props?.accessibilityRole === "radiogroup"),
        undefined,
        "the old On/Off radio group is gone",
    );
    await submitForm(form, "condition");
    assert.deepEqual(plain(submitted.at(-1)), {
        operationId: "bool",
        operationName: "Boolean",
        type: "Boolean",
        configuration: { value: false },
    });
    assert.equal(typeof submitted.at(-1).configuration.value, "boolean");

    await pickOperation(form, "Number");
    assert.equal(valueField(form, "Required value"), undefined);
    assert.equal(valueField(form, "From").props.value, undefined);
    assert.equal(valueField(form, "To").props.value, undefined);
    valueField(form, "From").props.onChange(-1);
    valueField(form, "To").props.onChange(0);
    form.render();
    await submitForm(form, "condition");
    assert.deepEqual(plain(submitted.at(-1)), {
        operationId: "number",
        operationName: "Number",
        type: "Number",
        configuration: { min: -1, max: 0 },
    });

    await pickOperation(form, "Integer");
    assert.equal(valueField(form, "From").props.operation.type, "Integer");
    assert.equal(valueField(form, "To").props.operation.type, "Integer");
    await submitForm(form, "condition");
    assert.deepEqual(plain(submitted.at(-1).configuration), { min: 0, max: 100 });
    assert.equal(submitted.at(-1).type, "Number");

    await pickOperation(form, "Text");
    valueField(form, "Required value").props.onChange(" exact text ");
    form.render();
    await submitForm(form, "condition");
    assert.deepEqual(plain(submitted.at(-1)), {
        operationId: "text",
        operationName: "Text",
        type: "Text",
        configuration: { value: " exact text " },
    });

    await pickOperation(form, "Hex color");
    assert.equal(valueField(form, "Required value").props.value, "#000000");
    await submitForm(form, "condition");
    assert.deepEqual(plain(submitted.at(-1)), {
        operationId: "color",
        operationName: "Hex color",
        type: "Text",
        configuration: { value: "#000000" },
    });

    await pickOperation(form, "Options");
    assert.equal(valueField(form, "Required value"), undefined);
    assert.deepEqual(plain(optionSet(form).props.options), ["Eco", "Comfort", "Boost"]);
    assert.deepEqual(plain(optionSet(form).props.values), []);
    optionSet(form).props.onChange(["Eco"]);
    form.render();
    await submitForm(form, "condition");
    assert.deepEqual(plain(submitted.at(-1)), {
        operationId: "options",
        operationName: "Options",
        type: "Option",
        configuration: { values: ["Eco"] },
    });
    assert.equal(submitted.length, 6);
});

test("condition form validates From and To with the operation and their order", async () => {
    const submitted = [];
    const { form } = mountForm("condition", {
        operationItems: [
            { ...operation("level", "Integer", "Level"), configuration: { min: 0, max: 100 } },
            operation("number", "Number", "Number"),
        ],
        onSubmit: async (value) => submitted.push(value),
    });
    choose(form, "Device", "Device A");
    await settle(form);
    await pickOperation(form, "Level");
    assert.equal(valueField(form, "From").props.value, 0);
    assert.equal(valueField(form, "To").props.value, 100);
    for (const [min, max] of [
        [50, 50],
        [60, 40],
    ]) {
        valueField(form, "From").props.onChange(min);
        valueField(form, "To").props.onChange(max);
        form.render();
        await submitForm(form, "condition");
        assert.equal(submitted.length, 0, `${min}..${max} must be rejected`);
        assert.equal(valueField(form, "From").props.error, "Minimum must be less than maximum.");
        assert.equal(valueField(form, "To").props.error, "Maximum must be greater than minimum.");
    }
    valueField(form, "From").props.onChange(2.5);
    valueField(form, "To").props.onChange(150);
    form.render();
    assert.equal(valueField(form, "From").props.error, undefined, "editing clears its error");
    await submitForm(form, "condition");
    assert.equal(submitted.length, 0);
    assert.equal(valueField(form, "From").props.error, "Enter a whole number.");
    assert.equal(valueField(form, "To").props.error, "Enter a value within the operation range.");
    valueField(form, "From").props.onChange(10);
    valueField(form, "To").props.onChange(20);
    form.render();
    await submitForm(form, "condition");
    assert.deepEqual(plain(submitted[0].configuration), { min: 10, max: 20 });
    assert.equal(typeof submitted[0].configuration.min, "number");

    await pickOperation(form, "Number");
    await submitForm(form, "condition");
    assert.equal(submitted.length, 1, "blank unbounded bounds are rejected");
    assert.equal(valueField(form, "From").props.error, "Enter a valid number.");
    assert.equal(valueField(form, "To").props.error, "Enter a valid number.");
    valueField(form, "From").props.onChange(-1);
    valueField(form, "To").props.onChange(0);
    form.render();
    await submitForm(form, "condition");
    assert.deepEqual(plain(submitted[1].configuration), { min: -1, max: 0 });
});

test("condition form requires at least one option and submits options in operation order", async () => {
    const submitted = [];
    const { form, accessibilityFocus } = mountForm("condition", {
        operationItems: [
            {
                ...operation("mode", "Options", "Mode"),
                configuration: {
                    options: [{ name: "Eco" }, { name: "Boost" }, { name: "Comfort" }],
                },
            },
        ],
        onSubmit: async (value) => submitted.push(value),
    });
    choose(form, "Device", "Device A");
    await settle(form);
    await pickOperation(form, "Mode");
    const scrolls = [];
    elements(form).find((node) => node.type === "KeyboardAwareScrollView").props.ref.current = {
        scrollTo: (position) => scrolls.push(plain(position)),
    };
    const content = elements(form).find((node) => node.type === "View" && node.props.ref);
    content.props.ref.current = {};
    const optionsRef = optionSet(form).props.triggerRef;
    assert.ok(optionsRef, "option set exposes its trigger for recovery focus");
    optionsRef.current = {
        id: "Required values",
        measureLayout: (relativeTo, success) => {
            assert.equal(relativeTo, content.props.ref.current);
            success(0, 400);
        },
    };
    await submitForm(form, "condition");
    assert.equal(submitted.length, 0);
    assert.equal(optionSet(form).props.error, "Choose at least one option.");
    assert.deepEqual(scrolls, [{ y: 368, animated: false }]);
    assert.deepEqual(accessibilityFocus, ["Required values"]);
    optionSet(form).props.onChange(["Comfort", "Eco"]);
    form.render();
    assert.equal(optionSet(form).props.error, undefined);
    await submitForm(form, "condition");
    assert.deepEqual(plain(submitted[0]), {
        operationId: "mode",
        operationName: "Mode",
        type: "Option",
        configuration: { values: ["Eco", "Comfort"] },
    });
});

function trackValueFocus(form, title, id) {
    const scrolls = [];
    elements(form).find((node) => node.type === "KeyboardAwareScrollView").props.ref.current = {
        scrollTo: (position) => scrolls.push(plain(position)),
    };
    const content = elements(form).find((node) => node.type === "View" && node.props.ref);
    content.props.ref.current = {};
    const ref = valueField(form, title).props.fieldRef;
    assert.ok(ref, `${title} exposes its field for recovery focus`);
    ref.current = {
        id,
        measureLayout: (relativeTo, success) => {
            assert.equal(relativeTo, content.props.ref.current);
            success(0, 300);
        },
    };
    return scrolls;
}

test("condition form focuses the first invalid From/To field after selectors pass", async () => {
    const submitted = [];
    const { form, accessibilityFocus } = mountForm("condition", {
        operationItems: [
            { ...operation("level", "Integer", "Level"), configuration: { min: 0, max: 100 } },
        ],
        onSubmit: async (value) => submitted.push(value),
    });
    choose(form, "Device", "Device A");
    await settle(form);
    await pickOperation(form, "Level");
    trackValueFocus(form, "From", "From field");
    // Each call resets the scroll spy; keep the last one.
    const scrolls = trackValueFocus(form, "To", "To field");
    valueField(form, "From").props.onChange(60);
    valueField(form, "To").props.onChange(40);
    form.render();
    await submitForm(form, "condition");
    assert.equal(submitted.length, 0);
    assert.deepEqual(accessibilityFocus, ["From field"], "order errors focus From");
    assert.deepEqual(scrolls.at(-1), { y: 268, animated: false });
    valueField(form, "From").props.onChange(10);
    valueField(form, "To").props.onChange(undefined);
    form.render();
    await submitForm(form, "condition");
    assert.deepEqual(accessibilityFocus, ["From field", "To field"], "only To is invalid");
});

test("condition Text value submits from the keyboard and focuses itself when empty", async () => {
    const submitted = [];
    const { form, accessibilityFocus } = mountForm("condition", {
        onSubmit: async (value) => submitted.push(value),
    });
    choose(form, "Device", "Device A");
    await settle(form);
    await pickOperation(form, "Operation 1");
    trackValueFocus(form, "Required value", "Required value field");
    const field = valueField(form, "Required value");
    assert.equal(typeof field.props.onSubmitEditing, "function");
    await field.props.onSubmitEditing();
    form.render();
    assert.equal(submitted.length, 0);
    assert.equal(
        valueField(form, "Required value").props.error,
        "Enter between 1 and 64 characters.",
    );
    assert.deepEqual(accessibilityFocus, ["Required value field"]);
    valueField(form, "Required value").props.onChange("on");
    form.render();
    await valueField(form, "Required value").props.onSubmitEditing();
    await settle(form, 2);
    assert.equal(submitted.length, 1);
    assert.deepEqual(plain(submitted[0].configuration), { value: "on" });
});

test("result form focuses an invalid value and submits Text from the keyboard", async () => {
    const submitted = [];
    const { form, accessibilityFocus } = mountForm("result", {
        onSubmit: async (value) => submitted.push(value),
    });
    choose(form, "Device", "Device A");
    await settle(form);
    await pickOperation(form, "Operation 1");
    const scrolls = trackValueFocus(form, "Value to send", "Value field");
    await submitForm(form, "result");
    assert.equal(submitted.length, 0);
    assert.deepEqual(accessibilityFocus, ["Value field"]);
    assert.deepEqual(scrolls, [{ y: 268, animated: false }]);
    valueField(form, "Value to send").props.onChange("on");
    form.render();
    await valueField(form, "Value to send").props.onSubmitEditing();
    await settle(form, 2);
    assert.equal(submitted.length, 1);
    assert.deepEqual(plain(submitted[0].configuration), { value: "on" });
});

test("condition and result forms distinguish empty operation responses from load errors and retry", async () => {
    for (const kind of ["condition", "result"]) {
        let attempt = 0;
        const { form } = mountForm(kind, {
            get: async () => {
                attempt++;
                if (attempt === 1) return { isSuccess: false, statusCode: 500 };
                return {
                    isSuccess: true,
                    response: { json: async () => ({ items: [] }) },
                };
            },
        });
        choose(form, "Device", "Device A");
        assert.match(textContent(form), /Loading operations/i);
        await settle(form);
        assert.match(textContent(form), /Couldn't load operations/i);
        const retry = button(form, "Retry");
        assert.ok(retry, "load error offers a local retry");
        await retry.props.onPress();
        await settle(form);
        assert.match(textContent(form), /does not have any operations/i);
        assert.equal(selector(form, "Operation"), undefined);
    }
});

test("both child forms distinguish device loading from a successfully empty catalog", () => {
    for (const kind of ["condition", "result"]) {
        const loading = mountForm(kind, { deviceItems: [], deviceLoading: true });
        assert.match(textContent(loading.form), /Loading devices/i);
        assert.doesNotMatch(textContent(loading.form), /No devices available/i);

        const empty = mountForm(kind, { deviceItems: [] });
        assert.match(textContent(empty.form), /No devices available/i);
        assert.doesNotMatch(textContent(empty.form), /Loading devices/i);
    }
});

test("both child forms retry device catalog locally and preserve entered values", async () => {
    for (const kind of ["condition", "result"]) {
        let refreshCalls = 0;
        const pendingRefresh = deferred();
        const submitted = [];
        const { form, deviceState } = mountForm(kind, {
            deviceItems: [],
            deviceError: "Couldn't load devices. Please try again.",
            refreshDevices: () => {
                refreshCalls++;
                return pendingRefresh.promise;
            },
            operationItems: [operation("op", "Text", "Lamp")],
            onSubmit: async (value) => submitted.push(value),
        });
        assert.match(textContent(form), /Couldn't load devices/i);
        assert.doesNotMatch(textContent(form), /No devices available/i);
        const draftValue = kind === "condition" ? " exact condition " : " exact result ";

        const retry = button(form, "Retry devices");
        assert.ok(retry, "device load failure offers a named local retry");
        assert.equal(
            retry.props.onPress(),
            undefined,
            "retry schedules refresh without awaiting it",
        );
        assert.equal(refreshCalls, 1);

        deviceState.items = devices;
        deviceState.loading = false;
        deviceState.error = null;
        form.render();
        choose(form, "Device", "Device A");
        await settle(form);
        await pickOperation(form, "Lamp");
        setDraft(form, kind, draftValue);
        assert.equal(draftValueOf(form, kind), draftValue);
        await submitForm(form, kind);
        assert.equal(submitted[0].configuration.value, draftValue);
    }
});

test("device catalog refresh error keeps an active child draft intact", async () => {
    for (const kind of ["condition", "result"]) {
        let refreshCalls = 0;
        const submitted = [];
        const { form, deviceState } = mountForm(kind, {
            operationItems: [operation("op", "Text", "Lamp")],
            refreshDevices: async () => {
                refreshCalls++;
                return true;
            },
            onSubmit: async (value) => submitted.push(value),
        });
        choose(form, "Device", "Device A");
        await settle(form);
        await pickOperation(form, "Lamp");
        const draftValue = kind === "condition" ? " exact condition " : " exact result ";
        setDraft(form, kind, draftValue);

        deviceState.error = "Couldn't load devices. Please try again.";
        form.render();
        const retry = button(form, "Retry devices");
        assert.ok(retry);
        retry.props.onPress();
        assert.equal(refreshCalls, 1);
        assert.equal(draftValueOf(form, kind), draftValue);

        deviceState.error = null;
        form.render();
        assert.equal(draftValueOf(form, kind), draftValue);
        await submitForm(form, kind);
        assert.equal(submitted.length, 1);
    }
});

test("device catalog retry respects pending and accepted child locks", () => {
    const pending = mountForm("result", {
        pending: true,
        deviceItems: [],
        deviceError: "Couldn't load devices. Please try again.",
    });
    assert.equal(button(pending.form, "Retry devices").props.disabled, true);

    const accepted = mountForm("condition", {
        accepted: true,
        deviceItems: [],
        deviceError: "Couldn't load devices. Please try again.",
    });
    assert.equal(button(accepted.form, "Retry devices").props.disabled, true);
});

test("result form rejects inherited operation map keys from an invalid catalog response", async () => {
    const { form } = mountForm("result", {
        operationItems: [operation("unexpected", "toString", "Unexpected")],
    });
    choose(form, "Device", "Device A");
    await settle(form);
    assert.equal(selector(form, "Operation"), undefined);
    assert.match(textContent(form), /Couldn't load operations/i);
});

test("one operation remains selectable and a stale read cannot replace newer device operations", async () => {
    const first = deferred();
    const second = deferred();
    let calls = 0;
    const { form } = mountForm("result", {
        get: (path) => {
            calls++;
            assert.match(path, /deviceId=device-[ab]&size=2147483647/);
            return calls === 1 ? first.promise : second.promise;
        },
    });
    choose(form, "Device", "Device A");
    choose(form, "Device", "Device B");
    second.resolve({
        isSuccess: true,
        response: {
            json: async () => ({
                items: [operation("new", "Text", "New operation")],
            }),
        },
    });
    await settle(form);
    first.resolve({
        isSuccess: true,
        response: {
            json: async () => ({
                items: [operation("old", "Text", "Old operation")],
            }),
        },
    });
    await settle(form);
    const operationField = selector(form, "Operation");
    assert.ok(operationField, "a single operation remains selectable");
    assert.ok(operationField.props.options.some((item) => item.label === "New operation"));
    assert.ok(!operationField.props.options.some((item) => item.label === "Old operation"));
});

test("both forms refuse an operation after its device disappears from the current home", async () => {
    for (const kind of ["condition", "result"]) {
        const submitted = [];
        const { form, deviceState } = mountForm(kind, {
            operationItems: [operation("op", "Boolean", "Lamp")],
            onSubmit: async (value) => submitted.push(value),
        });
        choose(form, "Device", "Device A");
        await settle(form);
        await pickOperation(form, "Lamp");
        deviceState.items = devices.filter((device) => device.id !== "device-a");
        form.render();
        await submitForm(form, kind);
        assert.equal(submitted.length, 0);
        assert.match(textContent(form), /select a device|current device/i);
    }
});

test("child forms distinguish duplicate operation names and retain exact submitted identity", async () => {
    for (const kind of ["condition", "result"]) {
        const submitted = [];
        const { form } = mountForm(kind, {
            operationItems: [
                operation("12345678-first", "Boolean", "Same name"),
                operation("12345678-second", "Boolean", "Same name"),
                operation("87654321-third", "Text", "Same name"),
                operation("unique", "Text", "Unique name"),
            ],
            onSubmit: async (value) => submitted.push(value),
        });
        choose(form, "Device", "Device A");
        await settle(form);
        const operationField = selector(form, "Operation");
        const labels = operationField.props.options.map((item) => item.label);
        assert.equal(new Set(labels).size, 4, "same-name/same-type choices stay distinct");
        assert.match(labels[0], /Same name.*Boolean.*12345678-first/);
        assert.match(labels[1], /Same name.*Boolean.*12345678-second/);
        assert.match(labels[2], /Same name.*Text.*87654321/);
        assert.equal(labels[3], "Unique name", "unique names need no disambiguation");

        operationField.props.options[1].onPress();
        form.render();
        await settle(form);
        assert.equal(selector(form, "Operation").props.value, labels[1]);
        assert.equal(selector(form, "Operation").props.multiline, true);
        await submitForm(form, kind);
        assert.equal(submitted[0].operationId, "12345678-second");
        assert.equal(submitted[0].operationName, "Same name");
        assert.equal(submitted[0].type, kind === "condition" ? "Boolean" : "Operation");
        assert.equal(submitted[0].configuration.value, false);
    }
});

test("result form rejects missing operation and empty text, then submits exact result text", async () => {
    const submitted = [];
    const { form } = mountForm("result", {
        operationItems: [operation("op", "Text", "Lamp")],
        onSubmit: async (value) => submitted.push(value),
    });
    choose(form, "Device", "Device A");
    await settle(form);
    assert.equal(valueField(form), undefined, "no value field before an operation is chosen");
    await submitForm(form, "result");
    assert.equal(submitted.length, 0);
    await pickOperation(form, "Lamp");
    await submitForm(form, "result");
    assert.equal(submitted.length, 0, "empty result text is rejected");
    assert.equal(valueField(form).props.error, "Enter between 1 and 64 characters.");
    valueField(form).props.onChange(" exact result ");
    form.render();
    assert.equal(valueField(form).props.error, undefined);
    await submitForm(form, "result");
    assert.deepEqual(plain(submitted[0]), {
        type: "Operation",
        operationId: "op",
        operationName: "Lamp",
        configuration: { value: " exact result " },
    });
});

test("result form defaults and submits a boolean value", async () => {
    const submitted = [];
    const { form, requests } = mountForm("result", {
        operationItems: [operation("flag", "Boolean", "Flag")],
        onSubmit: async (value) => submitted.push(value),
    });
    choose(form, "Device", "Device A");
    await settle(form);
    await pickOperation(form, "Flag");
    assert.equal(requests.at(-1), "v1/devices/operations/flag");
    assert.equal(valueField(form).props.value, false);
    assert.equal(valueField(form).props.operation.type, "Boolean");
    valueField(form).props.onChange(true);
    form.render();
    await submitForm(form, "result");
    assert.deepEqual(plain(submitted[0]), {
        type: "Operation",
        operationId: "flag",
        operationName: "Flag",
        configuration: { value: true },
    });
    assert.equal(typeof submitted[0].configuration.value, "boolean");
});

test("result form enforces the integer range and submits a number", async () => {
    const submitted = [];
    const { form } = mountForm("result", {
        operationItems: [
            { ...operation("level", "Integer", "Level"), configuration: { min: 0, max: 100 } },
        ],
        onSubmit: async (value) => submitted.push(value),
    });
    choose(form, "Device", "Device A");
    await settle(form);
    await pickOperation(form, "Level");
    assert.equal(valueField(form).props.value, 0);
    valueField(form).props.onChange(150);
    form.render();
    await submitForm(form, "result");
    assert.equal(submitted.length, 0);
    assert.equal(valueField(form).props.error, "Enter a value within the operation range.");
    valueField(form).props.onChange(50);
    form.render();
    await submitForm(form, "result");
    assert.equal(submitted[0].configuration.value, 50);
    assert.equal(typeof submitted[0].configuration.value, "number");
});

test("result form defaults an options operation to its first option", async () => {
    const submitted = [];
    const { form } = mountForm("result", {
        operationItems: [
            {
                ...operation("mode", "Options", "Mode"),
                configuration: { options: [{ name: "Eco" }, { name: "Boost" }] },
            },
        ],
        onSubmit: async (value) => submitted.push(value),
    });
    choose(form, "Device", "Device A");
    await settle(form);
    await pickOperation(form, "Mode");
    assert.equal(valueField(form).props.value, "Eco");
    await submitForm(form, "result");
    assert.equal(submitted[0].configuration.value, "Eco");
});

function bindOperationFocus(form) {
    const scroll = elements(form).find((node) => node.type === "KeyboardAwareScrollView");
    const content = elements(form).find((node) => node.type === "View" && node.props.ref);
    scroll.props.ref.current = { scrollTo: () => {} };
    content.props.ref.current = {};
    selector(form, "Operation").props.triggerRef.current = {
        id: "Operation",
        measureLayout: (_relativeTo, success) => success(0, 120),
    };
}

test("both child forms report an operation read failure, retry only the read, and block submit", async () => {
    for (const kind of ["condition", "result"]) {
        const submitted = [];
        let attempt = 0;
        const { form, requests, accessibilityFocus } = mountForm(kind, {
            operationItems: [operation("op", "Boolean", "Lamp")],
            onSubmit: async (value) => submitted.push(value),
            getOperation: async (id) => {
                attempt++;
                if (attempt === 1) return { isSuccess: false, statusCode: 500 };
                return {
                    isSuccess: true,
                    response: {
                        json: async () => ({
                            id,
                            name: "Lamp",
                            type: "Boolean",
                            configuration: {},
                        }),
                    },
                };
            },
        });
        choose(form, "Device", "Device A");
        await settle(form);
        choose(form, "Operation", "Lamp");
        assert.match(textContent(form), /Loading operation/i);
        await settle(form);
        assert.match(textContent(form), /Couldn't load this operation\. Try again\./);
        assert.equal(valueField(form, draftTitle(kind)), undefined);
        bindOperationFocus(form);
        await submitForm(form, kind);
        assert.equal(submitted.length, 0);
        assert.match(textContent(form), /Couldn't load this operation/);
        assert.equal(
            selector(form, "Operation").props.error,
            `Load this operation before adding the ${kind}.`,
        );
        assert.deepEqual(accessibilityFocus, ["Operation"]);
        const before = requests.length;
        await button(form, "Retry").props.onPress();
        await settle(form);
        assert.deepEqual(requests.slice(before), ["v1/devices/operations/op"]);
        assert.equal(selector(form, "Operation").props.error, "", "a loaded operation clears it");
        assert.equal(valueField(form, draftTitle(kind)).props.value, false);
        await submitForm(form, kind);
        assert.equal(submitted.length, 1);
    }
});

test("both child forms focus the operation while it is still loading", async () => {
    for (const kind of ["condition", "result"]) {
        const read = deferred();
        const submitted = [];
        const { form, accessibilityFocus } = mountForm(kind, {
            operationItems: [operation("op", "Text", "Lamp")],
            onSubmit: async (value) => submitted.push(value),
            getOperation: () => read.promise,
        });
        choose(form, "Device", "Device A");
        await settle(form);
        choose(form, "Operation", "Lamp");
        bindOperationFocus(form);
        await submitForm(form, kind);
        assert.equal(submitted.length, 0);
        assert.equal(
            selector(form, "Operation").props.error,
            "Wait for this operation to finish loading.",
        );
        assert.deepEqual(accessibilityFocus, ["Operation"]);
        read.resolve({
            isSuccess: true,
            response: {
                json: async () => ({ id: "op", name: "Lamp", type: "Text", configuration: {} }),
            },
        });
        await settle(form);
        assert.equal(selector(form, "Operation").props.error, "");
        assert.ok(valueField(form, draftTitle(kind)));
    }
});

test("both child forms ignore a stale operation response after another operation is selected", async () => {
    for (const kind of ["condition", "result"]) {
        const first = deferred();
        const second = deferred();
        const body = (id, type, name) => ({
            isSuccess: true,
            response: { json: async () => ({ id, name, type, configuration: {} }) },
        });
        const { form } = mountForm(kind, {
            operationItems: [operation("a", "Boolean", "Alpha"), operation("b", "Text", "Beta")],
            getOperation: (id) => (id === "a" ? first.promise : second.promise),
        });
        choose(form, "Device", "Device A");
        await settle(form);
        choose(form, "Operation", "Alpha");
        choose(form, "Operation", "Beta");
        second.resolve(body("b", "Text", "Beta"));
        await settle(form);
        first.resolve(body("a", "Boolean", "Alpha"));
        await settle(form);
        assert.equal(valueField(form, draftTitle(kind)).props.operation.type, "Text");
        assert.equal(valueField(form, draftTitle(kind)).props.value, "");
    }
});

test("changing the device or operation clears the typed value and errors", async () => {
    for (const kind of ["condition", "result"]) {
        const { form } = mountForm(kind, {
            operationItems: [operation("a", "Text", "Alpha"), operation("b", "Text", "Beta")],
        });
        const title = draftTitle(kind);
        choose(form, "Device", "Device A");
        await settle(form);
        await pickOperation(form, "Alpha");
        valueField(form, title).props.onChange("hello");
        form.render();
        await pickOperation(form, "Beta");
        assert.equal(valueField(form, title).props.value, "");
        await submitForm(form, kind);
        assert.ok(valueField(form, title).props.error);
        choose(form, "Device", "Device B");
        await settle(form);
        assert.equal(valueField(form, title), undefined);
    }
});

test("child forms recover to the first missing selector without submitting or losing exact values", async () => {
    for (const kind of ["condition", "result"]) {
        const submitted = [];
        const { form, deviceState, accessibilityFocus } = mountForm(kind, {
            onSubmit: async (value) => submitted.push(value),
        });
        const scrolls = [];
        const textInputFocus = [];
        const scroll = elements(form).find((node) => node.type === "KeyboardAwareScrollView");
        const content = elements(form).find((node) => node.type === "View" && node.props.ref);
        if (scroll.props.ref)
            scroll.props.ref.current = {
                scrollTo: (position) => scrolls.push(plain(position)),
            };
        if (content) content.props.ref.current = {};
        const bindSelector = (title, top) => {
            const ref = selector(form, title).props.triggerRef;
            if (!ref) return;
            ref.current = {
                id: title,
                focus: () => textInputFocus.push(title),
                measureLayout: (relativeTo, success) => {
                    assert.equal(relativeTo, content.props.ref.current);
                    success(0, top);
                },
            };
        };
        bindSelector("Device", 240);
        await submitForm(form, kind);
        assert.equal(submitted.length, 0);
        assert.equal(selector(form, "Device").props.error, "Select a current device.");
        assert.deepEqual(scrolls, [{ y: 208, animated: false }]);
        assert.deepEqual(textInputFocus, [], "selector recovery must not take TextInput focus");
        assert.deepEqual(accessibilityFocus, ["Device"]);

        choose(form, "Device", "Device A");
        await settle(form);
        assert.equal(selector(form, "Device").props.error, "");
        bindSelector("Operation", 960);
        await submitForm(form, kind);
        assert.equal(submitted.length, 0);
        assert.equal(
            selector(form, "Operation").props.error,
            "Select an operation for this device.",
        );
        assert.deepEqual(scrolls.at(-1), { y: 928, animated: false });
        assert.deepEqual(textInputFocus, []);
        assert.deepEqual(accessibilityFocus, ["Device", "Operation"]);
        assert.equal(
            elements(form).filter((node) => node.type === "KeyboardAwareScrollView").length,
            1,
        );

        await pickOperation(form, "Operation 11");
        assert.equal(selector(form, "Operation").props.error, "");
        setDraft(form, kind, " exact value ");
        await submitForm(form, kind);
        assert.equal(submitted.length, 1);
        assert.equal(submitted[0].operationId, "operation-11");
        assert.equal(submitted[0].configuration.value, " exact value ");
        deviceState.items = devices.slice(1);
        form.render();
        await submitForm(form, kind);
        assert.equal(submitted.length, 1, "a removed device cannot submit its retained draft");
        assert.equal(draftValueOf(form, kind), " exact value ");
        assert.equal(accessibilityFocus.at(-1), "Device");
    }
});

test("pending child form ignores value changes and repeated submits share one lock", async () => {
    const pendingSubmit = deferred();
    const submitted = [];
    const { form } = mountForm("condition", {
        operationItems: [
            operation("op", "Text", "Lamp"),
            {
                ...operation("mode", "Options", "Mode"),
                configuration: { options: [{ name: "Eco" }] },
            },
        ],
        onSubmit: (value) => {
            submitted.push(value);
            return pendingSubmit.promise;
        },
    });
    choose(form, "Device", "Device A");
    await settle(form);
    await pickOperation(form, "Lamp");
    valueField(form, "Required value").props.onChange("Exact");
    form.render();
    const firstSubmit = button(form, addButton("condition")).props.onPress();
    form.render();
    const required = valueField(form, "Required value");
    assert.equal(required.props.disabled, true, "pending value is marked busy");
    assert.notEqual(required.props.readOnly, true, "pending value is not shown as saved");
    required.props.onChange("Changed during request");
    form.render();
    assert.equal(valueField(form, "Required value").props.value, "Exact");
    await button(form, addButton("condition")).props.onPress();
    assert.equal(submitted.length, 1);
    pendingSubmit.resolve();
    await firstSubmit;
});

function mountOptionSet(props) {
    let current = {
        title: "Required values",
        options: ["Eco", "Comfort", "Boost"],
        values: [],
        onChange: () => {},
        ...props,
    };
    const field = mountNativeComponent("src/components/automations/conditions/OptionSetField.tsx", {
        props: current,
        modules: { "@/components/common/BottomSheetSelect": "BottomSheetSelect" },
    });
    const sheet = () => field.elements().find((node) => node.type === "BottomSheetSelect");
    return {
        field,
        sheet,
        update(next) {
            current = { ...current, ...next };
            field.render(current);
        },
    };
}

test("option set field toggles names in option order and labels its trigger", () => {
    const changes = [];
    const set = mountOptionSet({ onChange: (values) => changes.push(values) });
    assert.equal(set.sheet().props.multiple, true);
    assert.equal(set.sheet().props.title, "Required values");
    assert.equal(set.sheet().props.value, "Choose options");
    assert.deepEqual(
        set.sheet().props.options.map((option) => [option.label, option.selected]),
        [
            ["Eco", false],
            ["Comfort", false],
            ["Boost", false],
        ],
    );
    set.sheet().props.options[1].onPress();
    assert.deepEqual(changes.at(-1), ["Comfort"]);
    set.update({ values: ["Comfort"] });
    set.sheet().props.options[0].onPress();
    assert.deepEqual(changes.at(-1), ["Eco", "Comfort"], "values follow option order");
    set.update({ values: ["Eco", "Comfort"] });
    assert.equal(set.sheet().props.value, "Eco, Comfort");
    assert.deepEqual(
        set.sheet().props.options.map((option) => option.selected),
        [true, true, false],
    );
    set.sheet().props.options[0].onPress();
    assert.deepEqual(changes.at(-1), ["Comfort"], "a selected name toggles off");
    set.update({ error: "Choose at least one option." });
    assert.equal(set.sheet().props.error, "Choose at least one option.");
});

test("disabled option set field blocks changes", () => {
    const changes = [];
    const set = mountOptionSet({
        disabled: true,
        values: ["Eco"],
        onChange: (values) => changes.push(values),
    });
    assert.equal(set.sheet().props.disabled, true);
    set.sheet().props.options[1].onPress();
    set.sheet().props.options[0].onPress();
    assert.deepEqual(changes, []);
});

test("child routes reject invalid identities without HTTP and normalize array params", async () => {
    for (const params of [
        {},
        { sessionToken: "  " },
        { sessionToken: "stale" },
        { sessionToken: "session-1", automationId: "  " },
    ]) {
        const route = mountChildRoute("condition", { params });
        assert.equal(route.form(), undefined);
        assert.equal(route.requests.length, 0);
    }
    const mismatched = mountChildRoute("result", {
        params: { sessionToken: ["session-1", "stale"], automationId: "other" },
        session: {
            token: "session-1",
            homeId: "home-1",
            automationId: "automation-1",
            conditions: [],
            results: [],
        },
    });
    assert.equal(mismatched.form(), undefined);
    assert.equal(mismatched.requests.length, 0);

    const otherHome = mountChildRoute("result", {
        params: { sessionToken: "session-1" },
        home: { current: { id: "home-2", isOwner: true, canManage: false } },
        session: {
            token: "session-1",
            homeId: "home-1",
            conditions: [],
            results: [],
        },
    });
    assert.equal(otherHome.form(), undefined);
    assert.equal(otherHome.requests.length, 0);

    const array = mountChildRoute("condition", {
        params: { sessionToken: ["session-1", "other"] },
    });
    await submitRoute(array, conditionValue);
    assert.equal(array.appendCalls[0][1], "session-1");
});

test("draft child routes append locally once and never send HTTP", async () => {
    for (const kind of ["condition", "result"]) {
        const child = mountChildRoute(kind);
        child.focus();
        assert.ok(child.form());
        await submitRoute(child, kind === "condition" ? conditionValue : resultValue);
        assert.equal(child.requests.length, 0);
        assert.equal(child.appendCalls.length, 1);
        assert.equal(child.navigation.length, 1);
        await submitRoute(child, kind === "condition" ? conditionValue : resultValue);
        assert.equal(child.appendCalls.length, 1);
        assert.equal(child.requests.length, 0);
        assert.equal(child.toasts.length, 0);
    }
});

test("draft child return failures recover to the list without replacing the live draft", async () => {
    const existingCondition = {
        operationId: "existing-condition",
        operationName: "Existing condition",
        type: "Boolean",
        configuration: { value: true },
    };
    const existingResult = {
        type: "Operation",
        operationId: "existing-result",
        operationName: "Existing result",
        configuration: { value: "keep exactly" },
    };
    const initialSession = {
        token: "session-1",
        homeId: "home-1",
        conditions: [existingCondition],
        results: [existingResult],
    };

    for (const kind of ["condition", "result"]) {
        for (const route of [
            { name: "no history", canGoBack: false },
            {
                name: "Back throws",
                canGoBack: true,
                back: () => {
                    throw new Error("Back failed");
                },
            },
        ]) {
            let failFallback = true;
            const child = mountChildRoute(kind, {
                session: initialSession,
                canGoBack: route.canGoBack,
                back: route.back,
                replace: () => {
                    if (failFallback) throw new Error("fallback failed");
                },
            });
            child.focus();
            const value = kind === "condition" ? conditionValue : resultValue;
            await submitRoute(child, value);
            child.route.render();

            assert.equal(child.requests.length, 0, `${kind} draft must not send HTTP`);
            assert.equal(child.appendCalls.length, 1, `${kind} draft appends once before recovery`);
            assert.equal(child.provider.session.token, initialSession.token);
            assert.deepEqual(
                plain(child.provider.session.conditions),
                kind === "condition" ? [existingCondition, value] : [existingCondition],
            );
            assert.deepEqual(
                plain(child.provider.session.results),
                kind === "result" ? [existingResult, value] : [existingResult],
            );
            assert.match(child.form().props.actionError, /Couldn't return to automation/i);

            failFallback = false;
            await submitRoute(child, value);
            child.route.render();
            assert.equal(child.requests.length, 0, `${kind} accepted retry must not send HTTP`);
            assert.equal(
                child.appendCalls.length,
                1,
                `${kind} accepted retry must not append twice`,
            );
            assert.equal(child.provider.session.token, initialSession.token);
            assert.deepEqual(
                plain(child.provider.session.conditions),
                kind === "condition" ? [existingCondition, value] : [existingCondition],
            );
            assert.deepEqual(
                plain(child.provider.session.results),
                kind === "result" ? [existingResult, value] : [existingResult],
            );
            assert.ok(
                child.navigation.some(([, destination]) => destination === "/automation/list"),
            );
            assert.ok(
                child.navigation.every(([, destination]) => destination !== "/automation/add"),
                `${route.name} must not replace the draft with a fresh create route`,
            );
        }
    }
});

test("saved child PUT waits for acceptance, strips display names, and appends once", async () => {
    for (const kind of ["condition", "result"]) {
        const pendingPut = deferred();
        const child = mountChildRoute(kind, {
            params: { sessionToken: "session-1", automationId: "automation-1" },
            put: () => pendingPut.promise,
        });
        child.focus();
        const value = kind === "condition" ? conditionValue : resultValue;
        const pending = submitRoute(child, value);
        assert.equal(child.requests.length, 1);
        assert.equal(child.appendCalls.length, 0);
        assert.equal(child.navigation.length, 0);
        if (kind === "condition") {
            assert.deepEqual(child.requests[0], [
                "v1/automations/conditions/automation-1",
                {
                    operationId: "op",
                    type: "Text",
                    configuration: { value: " exact text " },
                },
            ]);
        } else {
            assert.deepEqual(child.requests[0], [
                "v1/automations/results/automation-1",
                { type: "Operation", operationId: "op", configuration: { value: 0 } },
            ]);
        }
        pendingPut.resolve({ isSuccess: true });
        await pending;
        assert.equal(child.appendCalls.length, 1);
        assert.equal(child.navigation.length, 1);
        assert.equal(child.toasts.length, 0);
    }
});

test("failed existing child write keeps draft and retries before append or navigation", async () => {
    const responses = [{ isSuccess: false, statusCode: 503 }, { isSuccess: true }];
    const child = mountChildRoute("result", {
        params: { sessionToken: "session-1", automationId: "automation-1" },
        put: async () => responses.shift(),
    });
    child.focus();
    await submitRoute(child, resultValue);
    child.route.render();
    assert.equal(child.appendCalls.length, 0);
    assert.equal(child.navigation.length, 0);
    assert.match(child.form().props.actionError, /Couldn't add this result/i);
    await submitRoute(child, resultValue);
    assert.equal(child.requests.length, 2);
    assert.equal(child.appendCalls.length, 1);
    assert.equal(child.navigation.length, 1);
});

test("saved child callbacks recheck live owner and session identity", async () => {
    const child = mountChildRoute("condition", {
        params: { sessionToken: "session-1", automationId: "automation-1" },
    });
    child.focus();
    const submit = child.form()?.props.onSubmit;
    assert.equal(typeof submit, "function", "route callback is retained with child form");
    child.home.current.isOwner = false;
    await submit(conditionValue);
    assert.equal(child.requests.length, 0);
    assert.equal(child.appendCalls.length, 0);
    assert.equal(child.navigation.length, 0);

    child.home.current.isOwner = true;
    child.retarget({
        sessionToken: "another-session",
        automationId: "automation-1",
    });
    await submit(conditionValue);
    assert.equal(child.requests.length, 0, "retained callback cannot write after session changes");
});

test("accepted child write after blur appends once and returns only after refocus", async () => {
    const pendingPut = deferred();
    const child = mountChildRoute("result", {
        params: { sessionToken: "session-1", automationId: "automation-1" },
        put: () => pendingPut.promise,
    });
    child.focus();
    const pending = submitRoute(child, resultValue);
    child.blur();
    pendingPut.resolve({ isSuccess: true });
    await pending;
    assert.equal(child.appendCalls.length, 1);
    assert.equal(child.navigation.length, 0);
    child.focus();
    assert.equal(child.requests.length, 1);
    assert.equal(child.appendCalls.length, 1);
    assert.equal(child.navigation.length, 1);
    assert.equal(child.toasts.length, 0);
});

test("failed return recovery cannot repeat accepted child write or append", async () => {
    let failReturn = true;
    const child = mountChildRoute("condition", {
        params: { sessionToken: "session-1", automationId: "automation-1" },
        back: () => {
            if (failReturn) throw new Error("navigation failed");
        },
        replace: () => {
            if (failReturn) throw new Error("fallback failed");
        },
    });
    child.focus();
    await submitRoute(child, conditionValue);
    assert.equal(child.requests.length, 1);
    assert.equal(child.appendCalls.length, 1);
    failReturn = false;
    await submitRoute(child, conditionValue);
    assert.equal(child.requests.length, 1);
    assert.equal(child.appendCalls.length, 1);
    assert.equal(child.toasts.length, 0);
});

test("a deferred write for a retargeted child route cannot lock or accept the new visit", async () => {
    for (const kind of ["condition", "result"]) {
        const firstPut = deferred();
        const secondPut = deferred();
        const responses = [firstPut, secondPut];
        const child = mountChildRoute(kind, {
            params: { sessionToken: "token-a", automationId: "automation-a" },
            session: {
                token: "token-a",
                homeId: "home-1",
                automationId: "automation-a",
                conditions: [],
                results: [],
            },
            put: () => responses.shift().promise,
        });
        child.focus();
        const submitA = submitRoute(child, kind === "condition" ? conditionValue : resultValue);
        child.retarget(
            { sessionToken: "token-b", automationId: "automation-b" },
            {
                token: "token-b",
                homeId: "home-1",
                automationId: "automation-b",
                conditions: [],
                results: [],
            },
        );
        const submitB = submitRoute(child, kind === "condition" ? conditionValue : resultValue);
        const putCountWhileAIsPending = child.requests.length;
        firstPut.resolve({ isSuccess: true });
        await submitA;
        assert.equal(
            child.appendCalls.length,
            0,
            "stale accepted write cannot append to the new session",
        );
        assert.equal(child.navigation.length, 0, "stale completion cannot return the new route");
        assert.equal(child.form().props.accepted, false);
        assert.equal(
            putCountWhileAIsPending,
            2,
            "new session can submit while old request is pending",
        );
        secondPut.resolve({ isSuccess: true });
        await submitB;
        assert.equal(child.appendCalls.length, 1);
        assert.equal(child.appendCalls[0][1], "token-b");
        assert.equal(child.navigation.length, 1);
        assert.equal(child.toasts.length, 0);
    }
});

const triggerValue = { type: "Operation", operationId: "op", operationName: "Motion" };

test("trigger form needs a device and an unused operation, and submits its exact identity", async () => {
    const submitted = [];
    const { form, requests } = mountForm("trigger", {
        usedOperationIds: ["operation-2"],
        onSubmit: async (value) => submitted.push(value),
    });
    assert.equal(field(form, "Value to send"), undefined, "a trigger has no value");
    await submitForm(form, "trigger");
    assert.equal(submitted.length, 0);
    assert.equal(selector(form, "Device").props.error, "Select a current device.");

    choose(form, "Device", "Device A");
    await settle(form);
    assert.equal(requests.length, 1);
    assert.match(requests[0], /deviceId=device-a&size=2147483647$/);
    const labels = selector(form, "Operation").props.options.map((option) => option.label);
    assert.equal(labels.length, 10, "the operation that already triggers is not offered");
    assert.equal(labels.includes("Operation 2"), false);

    await submitForm(form, "trigger");
    assert.equal(submitted.length, 0);
    assert.equal(selector(form, "Operation").props.error, "Select an operation for this device.");

    choose(form, "Operation", "Operation 11");
    await submitForm(form, "trigger");
    assert.deepEqual(plain(submitted), [
        { type: "Operation", operationId: "operation-11", operationName: "Operation 11" },
    ]);
});

test("trigger form explains a device whose operations all trigger already, and submit failures", async () => {
    const used = mountForm("trigger", {
        operationItems: [operation("only", "Boolean", "Only one")],
        usedOperationIds: ["only"],
    });
    choose(used.form, "Device", "Device A");
    await settle(used.form);
    assert.equal(selector(used.form, "Operation"), undefined);
    assert.match(
        textContent(used.form),
        /Every operation of this device already triggers this automation\./,
    );

    const failing = mountForm("trigger", {
        onSubmit: async () => {
            throw new Error("offline");
        },
    });
    choose(failing.form, "Device", "Device A");
    await settle(failing.form);
    choose(failing.form, "Operation", "Operation 1");
    await submitForm(failing.form, "trigger");
    assert.match(textContent(failing.form), /Couldn't add this trigger\. Try again\./);
    assert.equal(button(failing.form, "Add trigger").props.disabled, false);

    const accepted = mountForm("trigger", { accepted: true });
    assert.ok(button(accepted.form, "Return to automation"));
});

test("draft trigger route appends locally once and refuses a repeated operation", async () => {
    const child = mountChildRoute("trigger");
    child.focus();
    assert.deepEqual(plain(child.form().props.usedOperationIds), []);
    await submitRoute(child, triggerValue);
    assert.deepEqual(child.requests, [], "a draft sends nothing");
    assert.deepEqual(plain(child.appendCalls), [["trigger", "session-1", triggerValue]]);
    assert.equal(child.navigation.length, 1);
    await submitRoute(child, triggerValue);
    assert.equal(child.appendCalls.length, 1, "an accepted add is not repeated");

    const repeated = mountChildRoute("trigger", {
        session: {
            token: "session-1",
            homeId: "home-1",
            triggers: [triggerValue],
            conditions: [],
            results: [],
        },
    });
    repeated.focus();
    assert.deepEqual(plain(repeated.form().props.usedOperationIds), ["op"]);
    await submitRoute(repeated, triggerValue);
    repeated.route.render();
    assert.equal(
        repeated.form().props.actionError,
        "This automation already has a trigger on this operation.",
    );
    assert.equal(repeated.navigation.length, 0);
});

test("saved trigger PUT sends the exact body, maps 409, and retries without a second accepted write", async () => {
    const responses = [
        { isSuccess: false, statusCode: 409 },
        { isSuccess: false, statusCode: 500 },
        { isSuccess: true, statusCode: 200 },
    ];
    const child = mountChildRoute("trigger", {
        params: { sessionToken: "session-1", automationId: "automation-1" },
        home: { current: { id: "home-1", isOwner: false, canManage: true } },
        put: async () => responses.shift(),
    });
    child.focus();
    await submitRoute(child, triggerValue);
    child.route.render();
    assert.deepEqual(child.requests[0], [
        "v1/automations/triggers/automation-1",
        { type: "Operation", operationId: "op", configuration: {} },
    ]);
    assert.equal(
        child.form().props.actionError,
        "This automation already has a trigger on this operation.",
    );
    assert.equal(child.appendCalls.length, 0);

    await submitRoute(child, triggerValue);
    child.route.render();
    assert.equal(child.form().props.actionError, "Couldn't add this trigger. Try again.");
    assert.equal(child.navigation.length, 0);

    await submitRoute(child, triggerValue);
    assert.equal(child.requests.length, 3);
    assert.equal(child.appendCalls.length, 1);
    assert.equal(child.navigation.length, 1);
    await submitRoute(child, triggerValue);
    assert.equal(child.requests.length, 3, "an accepted PUT is never repeated");
});

test("managers add saved children, viewers cannot, and a retargeted trigger route stays inert", async () => {
    for (const kind of ["trigger", "condition", "result"]) {
        const value = { trigger: triggerValue, condition: conditionValue, result: resultValue }[
            kind
        ];
        const manager = mountChildRoute(kind, {
            params: { sessionToken: "session-1", automationId: "automation-1" },
            home: { current: { id: "home-1", isOwner: false, canManage: true } },
        });
        manager.focus();
        await submitRoute(manager, value);
        assert.equal(manager.requests.length, 1, `a manager adds a saved ${kind}`);

        const viewer = mountChildRoute(kind, {
            params: { sessionToken: "session-1", automationId: "automation-1" },
            home: { current: { id: "home-1", isOwner: false, canManage: false } },
        });
        viewer.focus();
        assert.equal(viewer.form(), undefined, `a viewer gets no ${kind} form`);
    }
    const child = mountChildRoute("trigger", {
        params: { sessionToken: "session-1", automationId: "automation-1" },
    });
    child.focus();
    const submit = child.form().props.onSubmit;
    child.retarget({ sessionToken: "another-session", automationId: "automation-1" });
    await submit(triggerValue);
    assert.equal(child.requests.length, 0);
});

test("child routes explain a value or condition the backend refuses", async () => {
    const refused = (code) => async () => ({
        isSuccess: false,
        statusCode: 400,
        response: { json: async () => ({ errors: [{ code }] }) },
    });
    for (const [kind, value, code, message] of [
        [
            "result",
            resultValue,
            "ValueNotAcceptedByOperation",
            "The operation does not accept this value.",
        ],
        [
            "condition",
            conditionValue,
            "ConditionNotSupportedForOperation",
            "This kind of condition does not fit the operation.",
        ],
        ["condition", conditionValue, "Unknown", "Couldn't add this condition. Try again."],
    ]) {
        const child = mountChildRoute(kind, {
            params: { sessionToken: "session-1", automationId: "automation-1" },
            put: refused(code),
        });
        child.focus();
        await submitRoute(child, value);
        child.route.render();
        assert.equal(child.form().props.actionError, message);
        assert.equal(child.appendCalls.length, 0);
        assert.equal(child.navigation.length, 0);
    }
});
