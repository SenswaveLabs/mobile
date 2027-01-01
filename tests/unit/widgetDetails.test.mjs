import assert from "node:assert/strict";
import test from "node:test";
import { mountNativeComponent } from "./nativeComponentHarness.mjs";

const operation = {
    id: "operation-a",
    name: "Brightness",
    type: "Number",
    configuration: { min: 0, max: 100 },
};
const widget = {
    id: "widget-a",
    deviceId: "device-a",
    operationId: "operation-a",
    name: "Brightness",
    type: "Slider",
    enabled: true,
    configuration: { step: 1 },
};
const response = (value) => ({ isSuccess: true, response: { json: async () => value } });
const typesPath = "v1/devices/widgets/types?operationId=";
const widgetTypes = (operationId) => ({
    operationId,
    available: [{ type: "Button" }, { type: "Slider" }, { type: "TimeSeriesGraph" }],
    unavailable: [
        {
            type: "Switch",
            unavailabilityReasons: [{ code: "OperationTypeNotSupported", description: "No." }],
        },
    ],
});

function mountProvider(read, readTypes = async (id) => response(widgetTypes(id))) {
    const get = (path) =>
        path.startsWith(typesPath) ? readTypes(path.slice(typesPath.length)) : read(path);
    const provider = mountNativeComponent("src/contexts/custom/WidgetDetailsProvider.tsx", {
        exportName: "WidgetDetailsProvider",
        props: { children: null },
        modules: { "../HttpClientProvider": { useHttpClient: () => ({ get }) } },
    });
    const context = () => {
        provider.render();
        return provider.elements().find((node) => node.type === "ContextProvider").props.value;
    };
    provider.flushEffects();
    return { provider, context };
}

test("widget initialization exposes retryable failure and accepts a later valid operation", async () => {
    let fail = true;
    const { context } = mountProvider(async () => {
        if (fail) throw new Error("offline");
        return response(operation);
    });
    await context().initializeForAdd("operation-a");
    assert.equal(context().loading, false);
    assert.match(context().loadError, /load/);
    assert.equal(context().operation, undefined);
    fail = false;
    await context().initializeForAdd("operation-a");
    assert.equal(context().operation.id, "operation-a");
    assert.equal(context().loadError, "");
});

test("widget creation takes its types from the API and hides types without a form", async () => {
    const { context } = mountProvider(async () => response(operation));
    await context().initializeForAdd("operation-a");
    assert.deepEqual(JSON.parse(JSON.stringify(context().widgetTypes)), {
        available: ["Button", "Slider"],
        unavailable: [{ type: "Switch", reason: "No." }],
    });
    assert.equal(context().widget.type, "Button");

    const { context: withoutButton } = mountProvider(
        async () => response(operation),
        async (id) => response({ ...widgetTypes(id), available: [{ type: "Slider" }] }),
    );
    await withoutButton().initializeForAdd("operation-a");
    assert.equal(withoutButton().widget.type, "Slider");
});

test("failed, malformed or foreign widget types block creation until Retry succeeds", async () => {
    const valid = widgetTypes("operation-a");
    for (const bad of [
        { isSuccess: false },
        response(null),
        response({ ...valid, operationId: "operation-b" }),
        response({ ...valid, available: undefined }),
        response({ ...valid, available: [null] }),
        response({ ...valid, available: [] }),
        response({ ...valid, unavailable: [{ type: "Switch" }] }),
        response({ ...valid, unavailable: [{ type: "Switch", unavailabilityReasons: [null] }] }),
    ]) {
        let result = bad;
        const { context } = mountProvider(
            async () => response(operation),
            async () => result,
        );
        await context().initializeForAdd("operation-a");
        assert.equal(context().widget, undefined);
        assert.match(context().loadError, /load/);
        result = response(valid);
        await context().initializeForAdd("operation-a");
        assert.equal(context().loadError, "");
        assert.equal(context().widget.type, "Button");
    }
});

test("widget details do not read widget types", async () => {
    const { context } = mountProvider(
        async (path) => response(path.includes("widgets/") ? widget : operation),
        async () => assert.fail("Details must not read widget types"),
    );
    await context().initializeForDisplay("widget-a");
    assert.equal(context().widget.id, "widget-a");
    assert.equal(context().widgetTypes, undefined);
});

test("widget reads reject mismatched identity and missing configuration", async () => {
    for (const value of [
        { ...widget, id: "wrong" },
        { ...widget, configuration: null },
    ]) {
        const { context } = mountProvider(async () => response(value));
        await context().initializeForDisplay("widget-a");
        assert.equal(context().widget, undefined);
        assert.match(context().loadError, /load/);
    }
});

test("widget operation reads validate consumed nested fields before mounting and recover on retry", async () => {
    for (const bad of [
        null,
        [],
        { ...operation, id: "wrong" },
        { ...operation, configuration: null },
        { ...operation, configuration: [] },
        { ...operation, configuration: { min: "0", max: 100 } },
        { ...operation, type: "Options", configuration: { options: [null] } },
        { ...operation, type: "Options", configuration: { options: { length: 1 } } },
        { ...operation, type: "Options", configuration: { options: [{ name: {} }] } },
    ]) {
        let body = bad;
        const { context } = mountProvider(async (path) =>
            response(path.includes("widgets/") ? widget : body),
        );
        for (const display of [false, true]) {
            await (display
                ? context().initializeForDisplay("widget-a")
                : context().initializeForAdd("operation-a"));
            assert.equal(context().operation, undefined);
            assert.equal(context().widget, undefined);
            assert.match(context().loadError, /load/);
        }
        body = {
            ...operation,
            type: "Options",
            configuration: { options: [{ name: " exact ", value: false }] },
        };
        await context().initializeForAdd("operation-a");
        assert.equal(context().loadError, "");
        assert.equal(context().operation.configuration.options[0].name, " exact ");
        assert.equal(context().operation.configuration.options[0].value, false);
    }
});

test("widget details reject malformed consumed widget configuration", async () => {
    for (const bad of [
        { ...widget, type: "Radio", configuration: { options: [null] } },
        {
            ...widget,
            type: "Radio",
            configuration: { options: [{ optionName: "x", displayName: {}, icon: "key" }] },
        },
        { ...widget, type: "Display", configuration: { unit: {} } },
        { ...widget, type: "Slider", configuration: { step: {} } },
        { ...widget, type: "Button", configuration: { value: {} } },
    ]) {
        const { context } = mountProvider(async (path) =>
            response(path.includes("widgets/") ? bad : operation),
        );
        await context().initializeForDisplay("widget-a");
        assert.equal(context().widget, undefined);
        assert.match(context().loadError, /load/);
    }
});

test("a late widget read cannot replace the latest operation", async () => {
    let release;
    const first = new Promise((resolve) => {
        release = resolve;
    });
    const { context } = mountProvider(async (path) =>
        path.endsWith("operation-a") ? first : response({ ...operation, id: "operation-b" }),
    );
    const oldRead = context().initializeForAdd("operation-a");
    await context().initializeForAdd("operation-b");
    release(response(operation));
    await oldRead;
    assert.equal(context().operation.id, "operation-b");
    assert.equal(context().widget.operationId, "operation-b");
});

test("base widget validation trims names, rejects incompatible types and clears old validators", async () => {
    const { context } = mountProvider(async () => response(operation));
    await context().initializeForAdd("operation-a");
    context().setWidget({ ...context().widget, name: "   ", type: "Button" });
    assert.equal(context().validateDto(true), false);
    assert.match(context().errors.nameError, /required/);
    context().setWidget({ ...context().widget, name: "  Brightness  ", type: "Switch" });
    assert.equal(context().validateDto(true), false);
    context().setWidget({ ...context().widget, type: "Button" });
    context().setAdditionalValidation(() => false);
    assert.equal(context().validateDto(), false);
    context().setAdditionalValidation(null);
    assert.equal(context().validateDto(), true);
    assert.equal(context().toAddDto().name, "Brightness");
});

test("a saved widget sends only its changes, with the complete configuration", async () => {
    const saved = { ...widget, configuration: { step: 1, extra: "kept" } };
    const { context } = mountProvider(async (path) =>
        response(path.includes("widgets/") ? saved : operation),
    );
    const update = () => JSON.parse(JSON.stringify(context().toUpdateDto()));
    await context().initializeForDisplay("widget-a");
    assert.deepEqual(update(), {});
    assert.equal(context().validateDto(true), true, "the fixed type needs no type list");

    context().setWidget({ ...context().widget, name: " Ceiling " });
    assert.deepEqual(update(), { name: "Ceiling" });
    context().setWidget({
        ...context().widget,
        configuration: { ...context().widget.configuration, step: 5 },
    });
    assert.deepEqual(update(), { name: "Ceiling", configuration: { step: 5, extra: "kept" } });
    assert.equal(context().savedWidget.name, "Brightness");

    context().acceptUpdate(context().toUpdateDto());
    assert.deepEqual(update(), {});
    assert.equal(context().widget.name, "Ceiling");
    assert.equal(context().savedWidget.name, "Ceiling");
});

const dialogHosts = Object.fromEntries(
    [
        "AlertDialog",
        "AlertDialogAction",
        "AlertDialogCancel",
        "AlertDialogContent",
        "AlertDialogDescription",
        "AlertDialogFooter",
        "AlertDialogHeader",
        "AlertDialogTitle",
        "AlertDialogTrigger",
    ].map((name) => [name, name]),
);

function mountDetails({
    result = { isSuccess: true },
    failNavigation = false,
    routeDeviceId = "device-a",
    patchResult = { isSuccess: true },
    update = { name: "Ceiling" },
    boundDeviceId = "device-b",
} = {}) {
    const deletes = [];
    const patches = [];
    const accepted = [];
    const refreshes = [];
    const navigation = [];
    let canManage = true;
    let focus;
    const component = mountNativeComponent("src/components/device/widgets/WidgetDetails.tsx", {
        props: { widgetId: "widget-a", deviceId: routeDeviceId },
        modules: {
            "expo-router": {
                useFocusEffect: (callback) => {
                    focus = callback;
                },
                useRouter: () => ({
                    canGoBack: () => true,
                    back: () => {
                        if (failNavigation) throw new Error("navigation");
                        navigation.push("back");
                    },
                }),
            },
            "@rn-primitives/portal": { PortalHost: "PortalHost" },
            "@/components/ui/alert-dialog": dialogHosts,
            "@/components/common/ContentSection": "ContentSection",
            "./WidgetForm": "WidgetForm",
            "@/contexts/custom/WidgetDetailsProvider": {
                useWidgetDetails: () => ({
                    loading: false,
                    loadError: "",
                    widget: { ...widget, name: "Draft name" },
                    savedWidget: widget,
                    operation,
                    toUpdateDto: () => update,
                    acceptUpdate: (value) => accepted.push(value),
                    initializeForDisplay: async () => {},
                }),
            },
            "@/contexts/domain/HomeProvider": {
                useHomes: () => ({ loading: false, current: { isOwner: canManage } }),
            },
            "@/contexts/custom/DeviceProvider": {
                useDevice: () => ({
                    deviceId: boundDeviceId,
                    refresh: async (...args) => refreshes.push(args),
                }),
            },
            "@/contexts/HttpClientProvider": {
                useHttpClient: () => ({
                    patch: async (...args) => {
                        patches.push(args);
                        return await patchResult;
                    },
                    delete: async (path) => {
                        deletes.push(path);
                        return await result;
                    },
                }),
            },
        },
    });
    component.flushEffects();
    focus();
    const buttons = () =>
        component
            .elements()
            .filter((node) => node.type === "Button" && node.props.name === "Delete widget");
    const modal = () => component.elements().find((node) => node.type === "Modal");
    return {
        component,
        deletes,
        patches,
        accepted,
        refreshes,
        form: () => component.elements().find((node) => node.type === "WidgetForm"),
        navigation,
        buttons,
        modal,
        revoke: () => {
            canManage = false;
            component.render();
        },
    };
}

test("widget deletion cancellation and Android Back send no request", () => {
    const details = mountDetails();
    details.buttons().at(-1).props.onPress();
    details.component.render();
    assert.equal(details.modal().props.visible, true);
    details.modal().props.onRequestClose();
    details.component.render();
    assert.equal(details.modal().props.visible, false);
    assert.deepEqual(details.deletes, []);
    assert.equal(
        details.component.elements().find((node) => node.type === "WidgetForm").props.edit,
        true,
    );
});

test("widget definition deletion locks duplicates and recovers accepted navigation without repeating DELETE", async () => {
    const details = mountDetails({ failNavigation: true });
    const confirm = details.buttons()[0].props.onPress;
    await confirm();
    await confirm();
    details.component.render();
    assert.deepEqual(details.deletes, ["v1/devices/widgets/widget-a"]);
    assert.match(details.component.text(), /Widget deleted/);
    assert.ok(
        details.component
            .elements()
            .some((node) => node.type === "Button" && node.props.name === "Return to widgets"),
    );
});

test("failed widget deletion stays inline and retained confirmation checks current permission", async () => {
    const details = mountDetails({ result: { isSuccess: false } });
    const confirm = details.buttons()[0].props.onPress;
    await confirm();
    details.component.render();
    assert.match(details.component.text(), /Couldn't delete/);
    assert.deepEqual(details.navigation, []);
    details.revoke();
    await confirm();
    assert.equal(details.deletes.length, 1);
    const wrongDevice = mountDetails({ routeDeviceId: "device-other" });
    assert.equal(wrongDevice.buttons().length, 0);
    assert.match(wrongDevice.component.text(), /selected device/);
});

test("saving a widget sends one PATCH, accepts it and refreshes the dashboards", async () => {
    let release;
    const details = mountDetails({
        patchResult: new Promise((resolve) => (release = resolve)),
        boundDeviceId: "device-a",
    });
    const save = details.form().props.onSubmit;
    const first = save();
    await save();
    details.component.render();
    assert.equal(details.form().props.pending, true);
    await details.buttons()[0].props.onPress();
    assert.deepEqual(details.deletes, [], "a pending save blocks deletion");
    release({ isSuccess: true });
    assert.equal(await first, undefined);
    details.component.render();
    assert.deepEqual(details.patches, [["v1/devices/widgets/widget-a", { name: "Ceiling" }]]);
    assert.deepEqual(details.accepted, [{ name: "Ceiling" }]);
    assert.deepEqual(details.refreshes, [[false]]);
    assert.match(JSON.stringify(details.form().props.feedback), /Widget saved\./);
    assert.deepEqual(details.navigation, []);
});

test("a refused save keeps the draft and explains the reason", async () => {
    const failure = (statusCode, code) => ({
        isSuccess: false,
        statusCode,
        response: { json: async () => ({ errors: [{ code }] }) },
    });
    for (const [patchResult, message] of [
        [failure(400, "ValidationFailed"), /These values can't be saved/],
        [failure(403, "Forbidden"), /don't have permission/],
        [failure(409, "FailedToUpdateWidget"), /Couldn't save this widget/],
        [Promise.reject(new Error("offline")), /Couldn't save this widget/],
    ]) {
        const details = mountDetails({ patchResult });
        assert.equal(await details.form().props.onSubmit(), undefined);
        details.component.render();
        assert.match(JSON.stringify(details.form().props.feedback), message);
        assert.deepEqual(details.accepted, []);
        assert.equal(details.form().props.pending, false);
    }
    const duplicate = mountDetails({ patchResult: failure(409, "WidgetNameAlreadyUsed") });
    assert.match(await duplicate.form().props.onSubmit(), /has this name/);
    duplicate.component.render();
    assert.equal(duplicate.form().props.feedback, undefined, "the name field shows this error");
});

test("the delete confirmation names the saved widget, not the draft", () => {
    const text = mountDetails().component.text();
    assert.match(text, /Brightness/);
    assert.doesNotMatch(text, /Draft name/);
});

test("the edit form saves only changes and shows a refused name at its field", async () => {
    const draft = { current: { ...widget, type: "Switch", configuration: {} } };
    let submits = 0;
    const form = mountNativeComponent("src/components/device/widgets/WidgetForm.tsx", {
        props: {
            edit: true,
            onSubmit: async () => {
                submits++;
                return "Another widget of this operation has this name.";
            },
        },
        modules: {
            "@/components/common/BottomSheetSelect": "BottomSheetSelect",
            "@/components/common/FormSection": "FormSection",
            ...Object.fromEntries(
                ["ButtonForm", "DisplayForms", "SliderForm", "SwitchForm", "ColorForm"].map(
                    (name) => [`./forms/${name}`, name],
                ),
            ),
            "./forms/Radio/RadioForm": "RadioForm",
            "@/contexts/custom/WidgetDetailsProvider": {
                useWidgetDetails: () => ({
                    widget: draft.current,
                    operation,
                    errors: { nameError: "" },
                    setWidget: (value) => (draft.current = value),
                    validateDto: () => true,
                    toAddDto: () => draft.current,
                    toUpdateDto: () =>
                        draft.current.name === widget.name ? {} : { name: draft.current.name },
                }),
            },
        },
    });
    const name = () => form.elements().find((node) => node.type === "Input");
    const save = () => form.elements().find((node) => node.props?.name === "Save changes");
    assert.equal(save().props.disabled, true);
    await save().props.onPress();
    assert.equal(submits, 0);
    assert.equal(
        form.elements().some((node) => node.type === "BottomSheetSelect"),
        false,
        "the type of a saved widget is text",
    );

    name().props.setValue("Lamp");
    form.render();
    assert.equal(save().props.disabled, false);
    await save().props.onPress();
    form.render();
    assert.equal(submits, 1);
    assert.match(name().props.error, /has this name/);
    assert.deepEqual(form.focused, ["Name"]);
    name().props.setValue("Lamp 2");
    form.render();
    assert.equal(name().props.error, "");
});
