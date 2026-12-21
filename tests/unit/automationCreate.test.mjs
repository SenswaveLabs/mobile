import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { mountNativeComponent } from "./nativeComponentHarness.mjs";

const icons = JSON.parse(
    readFileSync("src/components/common/Icon.tsx", "utf8")
        .match(/export const AllIcons = (\[[\s\S]*?\]);/)[1]
        .replace(/,\s*\]/, "]"),
);
const theme = {
    current: {
        colors: {
            background: "background",
            authForeground: "foreground",
            authMuted: "muted",
            error: "error",
            primary: "primary",
            authBorder: "border",
            authFocus: "focus",
            dataSourceStatus: {
                warning: {
                    foreground: "warning-foreground",
                    background: "warning-background",
                    border: "warning-border",
                },
            },
        },
    },
};
const condition = (
    operationId = "operation-1",
    type = "Boolean",
    configuration = { value: false },
) => ({
    operationId,
    operationName: "Door sensor",
    type,
    configuration,
});
const trigger = (operationId = "operation-3") => ({
    type: "Operation",
    operationId,
    operationName: "Motion sensor",
});
const result = (operationId = "operation-2", value = "false") => ({
    type: "Operation",
    operationId,
    operationName: "Lamp",
    configuration: { value },
});

function makeAutomation({
    token = "session-1",
    automationId,
    triggers = [],
    conditions = [],
    results = [],
} = {}) {
    let session = { token, homeId: "home-1", automationId, triggers, conditions, results };
    const removals = [];
    const pushes = [];
    const api = {
        value: () => ({
            session,
            isCurrentSession: (candidate) => candidate === session?.token,
            setAutomationResults() {},
            setAutomationConditions() {},
            removeDraftCondition: (candidate, index) => {
                removals.push(["condition", candidate, index]);
                if (candidate !== session?.token || session.automationId !== undefined)
                    return false;
                session = {
                    ...session,
                    conditions: session.conditions.filter((_, i) => i !== index),
                };
                return true;
            },
            removeDraftTrigger: (candidate, index) => {
                removals.push(["trigger", candidate, index]);
                if (candidate !== session?.token || session.automationId !== undefined)
                    return false;
                session = { ...session, triggers: session.triggers.filter((_, i) => i !== index) };
                return true;
            },
            removeDraftResult: (candidate, index) => {
                removals.push(["result", candidate, index]);
                if (candidate !== session?.token || session.automationId !== undefined)
                    return false;
                session = { ...session, results: session.results.filter((_, i) => i !== index) };
                return true;
            },
        }),
        get session() {
            return session;
        },
        set session(value) {
            session = value;
        },
        removals,
        pushes,
    };
    return api;
}

function mountForm({
    mode = "create",
    initialValues = {
        name: "",
        icon: "flash-outline",
        isEnabled: true,
    },
    provider = makeAutomation(),
    onSubmit = async () => {},
    themeValue = theme,
    ...props
} = {}) {
    const navigation = [];
    const form = mountNativeComponent("src/components/automations/AutomationForm.tsx", {
        props: {
            mode,
            sessionToken: "session-1",
            initialValues,
            readOnly: false,
            canAddChildren: true,
            pending: false,
            onSubmit,
            ...props,
        },
        modules: {
            "react-native": {
                AccessibilityInfo: { announceForAccessibility: () => {} },
                StyleSheet: { create: (styles) => styles },
                TextInput: "TextInput",
                View: "View",
            },
            "react-native-keyboard-controller": {
                KeyboardAwareScrollView: "KeyboardAwareScrollView",
            },
            "react-native-gesture-handler": { ScrollView: "ScrollView" },
            "expo-router": {
                useRouter: () => ({ push: (route) => navigation.push(route) }),
            },
            "lucide-react-native": { CircleAlert: "CircleAlert", Check: "Check", Info: "Info" },
            "@/contexts/custom/AutomationProvider": { useAutomation: provider.value },
            "@/contexts/domain/HomeProvider": {
                useHomes: () => ({ current: { id: "home-1", name: "Home 1", isOwner: true } }),
            },
            "@/contexts/ThemeProvider": { useTheme: () => themeValue },
            "@/styles/defaultStyles": { keyboardOffset: 48 },
            "@/components/common/Button": "Button",
            "@/components/common/ContentSection": "ContentSection",
            "@/components/common/FormSection": "FormSection",
            "@/components/common/Icon": "Icon",
            "@/components/common/IconSelector": "IconSelector",
            "@/components/common/Icon": { __esModule: true, default: "Icon", AllIcons: icons },
            "@/components//common/IconSelector": "IconSelector",
            "@/components/common/Input": "Input",
            "@/components/common/TabBar": "TabBar",
            "@/components/common/Divider": "Divider",
            "@/components/common/ImageButton": "ImageButton",
            "@/components/automations/AutomationTile": "AutomationTile",
            "@/components/automations/ConditionResultTile": "ConditionResultTile",
            "@/components/automations/LogicalConjuction": "LogicalConjuction",
            "@/styles/shadowStyles": { shadowStyles: { default: {} } },
            "@/components/common/SectionHeaderAction": "SectionHeaderAction",
            "@/components/ui/toggle-group": {
                ToggleGroup: "ToggleGroup",
                ToggleGroupItem: "ToggleGroupItem",
            },
            "@/components/ui/alert": {
                Alert: "Alert",
                AlertDescription: "AlertDescription",
            },
            "@/components/ui/text": { Text: "Text" },
            "@/components/automations/AutomationOverviewPane": "AutomationOverviewPane",
            "@/components/automations/triggers/AutomationTriggers": "AutomationTriggers",
            "@/components/automations/conditions/AutomationConditions": "AutomationConditions",
            "@/components/automations/results/AutomationResults": "AutomationResults",
        },
    });
    form.flushEffects();

    const tabs = () => form.elements().find((node) => node.type === "TabBar");
    const pane = () => form.elements().find((node) => node.type === "AutomationOverviewPane");
    // The Name field lives in the Overview pane; expose it in the shape of an Input.
    const field = (title) => {
        if (title !== "Name" || !pane()) return undefined;
        const { name, nameError, onName, inputRef } = pane().props;
        inputRef.current = { focus: () => form.focused.push("Name") };
        return { props: { value: name, error: nameError, setValue: onName } };
    };
    const button = (name) =>
        form.elements().find((node) => node.type === "Button" && node.props.name === name);
    const actions = () => form.elements().filter((node) => node.type === "SectionHeaderAction");
    return {
        ...form,
        navigation,
        provider,
        field,
        button,
        actions,
        tabs,
        pane,
        tab(key) {
            const bar = form.elements().find((node) => node.type === "TabBar");
            assert.ok(bar, "automation tabs exist");
            bar.props.onChange(key);
            form.render();
        },
        change(title, value) {
            if (!field(title)) this.tab("overview");
            assert.ok(field(title), `${title} field exists`);
            field(title).props.setValue(value);
            form.render();
        },
        selectIcon(value) {
            assert.ok(pane(), "overview pane exists");
            pane().props.onIcon(value);
            form.render();
        },
        async submit(name) {
            const action = button(name);
            assert.ok(action, `${name} action exists`);
            await action.props.onPress();
            form.render();
        },
    };
}

function mountAddRoute({
    home = { current: { id: "home-1", name: "Home 1", isOwner: true, canManage: false } },
    post = async () => ({ isSuccess: true }),
    refresh = async () => true,
    canGoBack = true,
    back = () => {},
    replace = () => {},
} = {}) {
    const requests = [];
    const refreshCalls = [];
    const navigation = [];
    const cleared = [];
    const begins = [];
    let session;
    let focusEffect;
    let cleanup;
    const provider = {
        value: () => ({
            session,
            beginSession: (homeId) => {
                const token = "visit-1";
                begins.push(homeId);
                session = { token, homeId, triggers: [], conditions: [], results: [] };
                return token;
            },
            clearSession: (token) => {
                cleared.push(token);
                if (session?.token === token) session = undefined;
            },
            isCurrentSession: (token) =>
                session?.token === token && session.homeId === home.current?.id,
        }),
        get session() {
            return session;
        },
        set session(value) {
            session = value;
        },
    };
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
    const route = mountNativeComponent("src/app/(app)/automation/add.tsx", {
        modules: {
            "expo-router": {
                useFocusEffect: (callback) => (focusEffect = callback),
                useRouter: () => router,
            },
            "react-native": { StyleSheet: { create: (styles) => styles }, View: "View" },
            "lucide-react-native": { CircleAlert: "CircleAlert", Info: "Info" },
            "@/contexts/HttpClientProvider": {
                useHttpClient: () => ({
                    post: (path, body) => {
                        requests.push([path, JSON.parse(JSON.stringify(body))]);
                        return post(path, body);
                    },
                }),
            },
            "@/contexts/custom/AutomationListProvider": { useAutomationList: () => list },
            "@/contexts/custom/AutomationProvider": { useAutomation: provider.value },
            "@/contexts/domain/HomeProvider": { useHomes: () => home },
            "@/contexts/ThemeProvider": { useTheme: () => theme },
            "@/contexts/ToastProvider": {
                useToast: () => ({ success() {}, error() {}, info() {} }),
            },
            "@/components/common/Button": "Button",
            "@/components/common/Loading": "Loading",
            "@/components/common/SectionHeaderAction": "SectionHeaderAction",
            "@/components/automations/AutomationForm": "AutomationForm",
            "@/components/ui/alert": { Alert: "Alert", AlertDescription: "AlertDescription" },
        },
    });
    route.flushEffects();
    route.render();
    cleanup = focusEffect?.();
    return {
        ...route,
        home,
        provider,
        requests,
        refreshCalls,
        navigation,
        cleared,
        begins,
        form: () => route.elements().find((node) => node.type === "AutomationForm"),
        focus() {
            cleanup = focusEffect?.();
        },
        blur() {
            cleanup?.();
            cleanup = undefined;
        },
    };
}

test("create steps validate their own tab and Create opens the first incomplete tab", async () => {
    const submitted = [];
    const provider = makeAutomation();
    const form = mountForm({ provider, onSubmit: async (values) => submitted.push(values) });
    const labels = () => Array.from(form.tabs().props.items, (item) => item.label);
    const spoken = () => Array.from(form.tabs().props.items, (item) => item.accessibilityLabel);

    assert.deepEqual(labels(), ["Overview", "Triggers", "Conditions", "Results"]);
    assert.equal(form.tabs().props.value, "overview", "create starts on Overview");
    assert.equal(form.button("Create automation"), undefined, "Create is on the last tab only");

    form.change("Name", "  ab ");
    await form.submit("Next");
    assert.equal(form.tabs().props.value, "overview", "an invalid name blocks Next");
    assert.equal(form.field("Name").props.error, "Use 3–64 characters.");
    assert.deepEqual(form.focused, ["Name"]);

    form.change("Name", "abc");
    assert.equal(form.field("Name").props.error, "");
    await form.submit("Next");
    assert.equal(form.tabs().props.value, "triggers");
    assert.equal(form.text().includes("Add at least one trigger."), false, "no error before Next");

    await form.submit("Next");
    assert.equal(form.tabs().props.value, "triggers", "an empty trigger list blocks Next");
    assert.ok(form.text().includes("Add at least one trigger."));
    assert.deepEqual(labels(), ["Overview", "Triggers •", "Conditions", "Results"]);
    assert.equal(spoken()[1], "Triggers, needs attention");

    provider.session = { ...provider.session, triggers: [trigger()] };
    form.render();
    assert.deepEqual(labels(), ["Overview", "Triggers", "Conditions", "Results"]);
    await form.submit("Next");
    assert.equal(form.tabs().props.value, "conditions");
    await form.submit("Next");
    assert.equal(form.tabs().props.value, "results", "conditions are optional");
    assert.equal(form.button("Next"), undefined);

    await form.submit("Create automation");
    assert.equal(submitted.length, 0, "an empty result list blocks create");
    assert.ok(form.text().includes("Add at least one result."));

    provider.session = { ...provider.session, triggers: [], results: [result()] };
    form.render();
    form.change("Name", "");
    form.tab("results");
    await form.submit("Create automation");
    assert.equal(submitted.length, 0);
    assert.equal(form.tabs().props.value, "overview", "Create opens the first incomplete tab");
    assert.equal(form.field("Name").props.error, "Name is required.");
    assert.deepEqual(labels(), ["Overview •", "Triggers •", "Conditions", "Results"]);

    form.change("Name", `  ${"a".repeat(64)}  `);
    form.tab("results");
    await form.submit("Create automation");
    assert.equal(form.tabs().props.value, "triggers");
    assert.equal(submitted.length, 0);

    provider.session = { ...provider.session, triggers: [trigger()] };
    form.render();
    form.tab("results");
    await form.submit("Create automation");
    assert.equal(submitted.length, 1);
    assert.equal(submitted[0].name, "a".repeat(64));
    assert.equal(submitted[0].isEnabled, true);
    assert.equal("conditionConnector" in submitted[0], false);

    form.change("Name", ` ${"a".repeat(65)} `);
    form.tab("results");
    await form.submit("Create automation");
    assert.equal(submitted.length, 1, "65 trimmed characters are rejected");

    const seven = (make) => Array.from({ length: 7 }, (_, index) => make(`item-${index}`));
    provider.session = {
        ...provider.session,
        triggers: seven(trigger),
        conditions: seven(condition),
        results: seven(result),
    };
    form.change("Name", "abc");
    form.tab("results");
    await form.submit("Create automation");
    assert.equal(submitted.length, 2, "seven rows in each collection are accepted");

    for (const [key, make, message] of [
        ["triggers", trigger, "Use no more than seven triggers."],
        ["conditions", condition, "Use no more than seven conditions."],
        ["results", result, "Use no more than seven results."],
    ]) {
        const previous = provider.session;
        provider.session = {
            ...previous,
            [key]: Array.from({ length: 8 }, (_, index) => make(`extra-${index}`)),
        };
        form.render();
        form.tab("results");
        await form.submit("Create automation");
        assert.equal(submitted.length, 2, `eight ${key} are rejected`);
        assert.equal(form.tabs().props.value, key);
        assert.ok(form.text().includes(message));
        provider.session = previous;
        form.render();
    }
});

test("create form keeps latest draft, exact icon key, and failed-submit draft", async () => {
    const submitted = [];
    const provider = makeAutomation({
        triggers: [trigger()],
        conditions: [condition()],
        results: [result()],
    });
    let attempts = 0;
    const form = mountForm({
        provider,
        onSubmit: async (values) => {
            attempts++;
            submitted.push(values);
            if (attempts === 1) throw new Error("offline");
        },
    });
    assert.equal(form.pane().props.icon, "flash-outline");
    form.change("Name", "  Night routine  ");
    form.selectIcon("plugin:stored-icon");
    form.tab("results");
    const originalAction = form.button("Create automation");

    await originalAction.props.onPress();
    form.render();
    assert.equal(submitted[0].name, "Night routine");
    assert.equal(submitted[0].icon, "plugin:stored-icon");
    assert.ok(form.text().includes("Couldn't save this automation. Try again."));
    form.tab("overview");
    assert.equal(form.field("Name").props.value, "  Night routine  ");
    assert.equal(form.pane().props.icon, "plugin:stored-icon");

    form.tab("results");
    await form.submit("Create automation");
    assert.equal(attempts, 2);
    assert.equal(submitted[1].name, "Night routine");
    assert.equal(submitted[1].icon, "plugin:stored-icon");
});

test("details form advances saved baseline without resetting an unsaved name draft", async () => {
    const provider = makeAutomation({ automationId: "automation-1" });
    const submitted = [];
    const form = mountForm({
        mode: "details",
        initialValues: { name: "Old name", icon: "legacy-icon-key", isEnabled: true },
        provider,
        canAddChildren: false,
        onSubmit: async (values) => submitted.push(values),
    });
    const staleSave = form.button("Save changes");
    form.change("Name", "Draft name");
    form.pane().props.onEnabled(false);
    form.render();
    const nextProps = {
        mode: "details",
        sessionToken: "session-1",
        initialValues: { name: "Old name", icon: "legacy-icon-key", isEnabled: false },
        readOnly: false,
        canAddChildren: false,
        pending: false,
        onSubmit: async (values) => submitted.push(values),
    };
    form.render(nextProps);
    form.flushEffects();
    form.render(nextProps);
    assert.equal(form.field("Name").props.value, "Draft name");
    await staleSave.props.onPress();
    assert.equal(submitted.length, 1, "saved handler must read dirty state from latest draft");
    assert.equal(submitted[0].name, "Draft name");
    assert.equal(submitted[0].isEnabled, false);
});

test("details tabs keep each rule part on its own tab and summarise them on Overview", () => {
    const removed = [];
    const provider = makeAutomation({
        automationId: "automation-1",
        triggers: [trigger("motion"), trigger("door")],
        conditions: [condition()],
        results: [result()],
    });
    const form = mountForm({
        mode: "details",
        initialValues: { name: "Old name", icon: "flash-outline", isEnabled: true },
        provider,
        lastTriggeredAtUtc: null,
        onRemoveSavedChild: (kind, id) => removed.push([kind, id]),
    });
    assert.deepEqual(
        Array.from(form.tabs().props.items, (item) => item.label),
        ["Overview", "Triggers", "Conditions", "Results"],
    );
    assert.equal(form.tabs().props.accessibilityLabel, "Automation sections");
    assert.equal(form.tabs().props.value, "overview");
    assert.equal(form.pane().props.lastRun, "Has not run yet");
    assert.equal(form.pane().props.summary.when, "Motion sensor or Motion sensor changes");
    assert.equal(form.pane().props.summary.if, "1 condition must match");
    assert.equal(form.pane().props.summary.then, 'Lamp: sends "false"');
    assert.ok(form.button("Save changes"));

    const sections = {
        triggers: "AutomationTriggers",
        conditions: "AutomationConditions",
        results: "AutomationResults",
    };
    for (const [key, type] of Object.entries(sections)) {
        assert.equal(
            form.elements().some((node) => Object.values(sections).includes(node.type)),
            false,
            "Overview shows no rule list",
        );
        form.pane().props.onOpenTab(key);
        form.render();
        assert.equal(form.tabs().props.value, key, "a summary row opens its tab");
        const shown = form.elements().filter((node) => Object.values(sections).includes(node.type));
        assert.deepEqual(
            shown.map((node) => node.type),
            [type],
        );
        assert.equal(shown[0].props.automationId, "automation-1");
        assert.equal(shown[0].props.canAdd, true);
        shown[0].props.onRemoveSaved("child-1");
        assert.equal(form.pane(), undefined, "name and state live on Overview");
        assert.equal(form.button("Save changes"), undefined, "Save is on Overview only");
        form.tab("overview");
    }
    assert.deepEqual(removed, [
        ["trigger", "child-1"],
        ["condition", "child-1"],
        ["result", "child-1"],
    ]);

    const create = mountForm();
    assert.equal(create.pane().props.lastRun, undefined, "a draft has no run history");
    create.tab("triggers");
    assert.equal(
        create.elements().find((node) => node.type === "AutomationTriggers").props.onRemoveSaved,
        undefined,
    );
});

test("overview pane shows rule rows, last run and an accessible 48 dp state choice in both themes", () => {
    const flattenStyle = (style) =>
        (Array.isArray(style) ? style.flatMap(flattenStyle) : style ? [style] : []).filter(
            (entry) => typeof entry === "object",
        );
    const palettes = {
        Light: {
            authBackground: "#F9F7F1",
            authForeground: "#1B1610",
            authBorder: "#8C857A",
            authPrimary: "#F7B817",
            authOnPrimary: "#321A03",
        },
        Dark: {
            authBackground: "#100D08",
            authForeground: "#EEEBE5",
            authBorder: "#847C70",
            authPrimary: "#FBC031",
            authOnPrimary: "#321A03",
        },
    };
    for (const [name, palette] of Object.entries(palettes)) {
        const colors = { ...theme.current.colors, ...palette };
        const opened = [];
        const states = [];
        const props = {
            mode: "details",
            summary: { when: "Motion changes", if: "No conditions, always runs", then: "Lamp" },
            lastRun: "Has not run yet",
            name: "Night",
            nameError: "",
            icon: "legacy-icon-key",
            isEnabled: false,
            viewOnly: false,
            pending: false,
            inputRef: { current: null },
            onOpenTab: (tab) => opened.push(tab),
            onName() {},
            onIcon() {},
            onEnabled: (value) => states.push(value),
            onSubmitName() {},
        };
        const mount = (overrides = {}) =>
            mountNativeComponent("src/components/automations/AutomationOverviewPane.tsx", {
                props: { ...props, ...overrides },
                modules: {
                    "lucide-react-native": { Check: "Check" },
                    "@/contexts/ThemeProvider": { useTheme: () => ({ current: { colors } }) },
                    "@/components/common/Icon": {
                        __esModule: true,
                        default: "Icon",
                        AllIcons: icons,
                    },
                    "@/components/common/IconSelector": "IconSelector",
                    "@/components/common/Input": "Input",
                    "@/components/ui/text": { Text: "Text" },
                    "@/components/ui/toggle-group": {
                        ToggleGroup: "ToggleGroup",
                        ToggleGroupItem: "ToggleGroupItem",
                    },
                },
            });
        const pane = mount();
        const rows = pane.elements().filter((node) => node.type === "Pressable");
        assert.deepEqual(
            rows.map((row) => row.props.accessibilityLabel),
            ["When: Motion changes", "If: No conditions, always runs", "Then: Lamp"],
        );
        assert.ok(rows.every((row) => row.props.accessibilityRole === "button"));
        assert.ok(
            rows.every((row) =>
                flattenStyle(row.props.style({ pressed: false })).some(
                    (style) => style.minHeight >= 48,
                ),
            ),
        );
        rows.forEach((row) => row.props.onPress());
        assert.deepEqual(opened, ["triggers", "conditions", "results"]);
        assert.ok(pane.text().includes("Has not run yet"));

        const selector = pane.elements().find((node) => node.type === "IconSelector");
        assert.deepEqual(Array.from(selector.props.iconList), icons);
        assert.equal(selector.props.variant, "brand");
        assert.equal(selector.props.defaultIcon, "legacy-icon-key");

        const group = pane.elements().find((node) => node.type === "ToggleGroup");
        assert.equal(group.props.accessibilityLabel, "Automation state");
        group.props.onValueChange("Enabled");
        group.props.onValueChange("Other");
        assert.deepEqual(states, [true]);
        const items = pane.elements().filter((node) => node.type === "ToggleGroupItem");
        assert.equal(items.length, 2);
        const selected = items.find((item) => item.props.value === "Disabled");
        const unselected = items.find((item) => item.props.value === "Enabled");
        const selectedStyle = flattenStyle(selected.props.style);
        assert.ok(
            selectedStyle.some((style) => style.backgroundColor === palette.authPrimary),
            name,
        );
        assert.ok(selectedStyle.some((style) => style.borderColor === palette.authOnPrimary));
        assert.ok(selectedStyle.some((style) => style.minHeight === 48));
        assert.equal(
            selectedStyle.some((style) => style.height !== undefined),
            false,
        );
        assert.equal(selected.props.accessibilityState.selected, true);
        assert.equal(selected.props.className.includes("h-12"), false);
        assert.ok(pane.elements(selected).some((node) => node.type === "Check"));
        assert.ok(
            flattenStyle(unselected.props.style).some(
                (style) => style.backgroundColor === palette.authBackground,
            ),
        );
        assert.equal(
            pane.elements(unselected).some((node) => node.type === "Check"),
            false,
        );

        const viewer = mount({ viewOnly: true });
        assert.equal(
            viewer.elements().some((node) => node.type === "ToggleGroup"),
            false,
        );
        assert.ok(viewer.text().includes("Disabled"));
        assert.equal(viewer.elements().find((node) => node.type === "Input").props.editable, false);

        const limited = mount({
            runLimits: {
                cooldownSeconds: 30,
                cooldownEndsAtUtc: null,
                runsToday: 3,
                runsPerDay: 20,
            },
        });
        assert.ok(limited.text().includes("3 of 20 runs today. Waits 30 s between runs."));
        assert.equal(limited.text().includes("Daily run limit reached"), false);
        const exhausted = mount({
            runLimits: { cooldownSeconds: 30, runsToday: 20, runsPerDay: 20 },
        });
        assert.ok(
            exhausted.text().includes("Daily run limit reached. It runs again tomorrow (UTC)."),
        );
        assert.equal(pane.text().includes("runs today"), false, "no limits, no line");

        const draft = mount({ mode: "create", lastRun: undefined });
        assert.equal(
            draft.elements().some((node) => node.type === "ToggleGroup"),
            false,
        );
        assert.equal(draft.text().includes("Has not run yet"), false);
    }
});

test("create actions grow to the scroll bottom while details keep action and footer on Overview", () => {
    const childrenOf = (node) => (Array.isArray(node?.props?.children) ? node.props.children : []);
    const contains = (node, predicate) =>
        !!node && (predicate(node) || childrenOf(node).some((child) => contains(child, predicate)));
    const scrollOf = (form) =>
        childrenOf(form.output()).find((node) => node?.type === "KeyboardAwareScrollView");
    const create = mountForm();
    const createSection = create.elements().find((node) => node.type === "FormSection");
    const createLayout = childrenOf(scrollOf(create)).find(
        (node) => node?.type === "View" && contains(node, (child) => child.type === "FormSection"),
    );
    const actionLayout = childrenOf(createLayout).find(
        (node) => node?.type === "View" && contains(node, (child) => child.type === "Button"),
    );

    assert.equal(createSection.props.title, "Create automation");
    assert.equal(
        createSection.props.actions,
        undefined,
        "create actions are outside the fixed section slot",
    );
    assert.equal(createLayout.props.style.flexGrow, 1);
    assert.equal(actionLayout.props.style.marginTop, "auto");
    for (const key of ["triggers", "conditions", "results"]) {
        create.tab(key);
        assert.ok(
            create.button(key === "results" ? "Create automation" : "Next"),
            `${key} keeps the step action`,
        );
    }

    const footer = { type: "OwnerFooter", props: {} };
    const notice = { type: "Notice", props: {} };
    const details = mountForm({
        mode: "details",
        initialValues: { name: "Old name", icon: "legacy-icon-key", isEnabled: true },
        footer,
        notice,
    });
    const detailsSection = details.elements().find((node) => node.type === "FormSection");
    assert.equal(detailsSection.props.title, undefined, "the header already names the automation");
    assert.ok(detailsSection.props.actions, "details actions remain with their form fields");
    assert.equal(
        childrenOf(scrollOf(details)).at(-1),
        footer,
        "details footer stays after the form",
    );
    const rootChildren = childrenOf(details.output());
    const noticeIndex = rootChildren.findIndex((node) =>
        contains(node, (child) => child === notice),
    );
    const tabsIndex = rootChildren.findIndex((node) => node?.type === "TabBar");
    assert.ok(noticeIndex >= 0 && noticeIndex < tabsIndex, "the notice is above the tabs");
    details.tab("triggers");
    assert.equal(
        contains(scrollOf(details), (node) => node === footer),
        false,
        "delete footer is on Overview only",
    );
    assert.ok(
        contains(details.output(), (child) => child === notice),
        "notice stays on all tabs",
    );
});

test("global icon sheet cancellation preserves an unknown stored key", () => {
    const selected = [];
    const pickerTheme = {
        current: {
            colors: {
                primary: "primary",
                secondary: "secondary",
                textOnPrimary: "on-primary",
                textOnBackground: "on-background",
                authBorder: "border",
                authFocus: "focus",
                background: "background",
                authForeground: "foreground",
                authMuted: "muted",
            },
        },
    };
    const selector = mountNativeComponent("src/components/common/IconSelector.tsx", {
        props: {
            defaultIcon: "legacy-icon-key",
            iconList: icons,
            onIconSelected: (value) => selected.push(value),
        },
        modules: {
            "@/contexts/ThemeProvider": { useTheme: () => pickerTheme },
            "@/styles/shadowStyles": { shadowStyles: { default: {} } },
            "@/utils/iconLabels": { getEnglishIconLabel: (key) => key },
            "./Icon": { __esModule: true, default: "Icon", AllIcons: icons },
            "./Text": "Text",
            "./SenswaveModal": "SenswaveModal",
            "./Button": "Button",
            "./BottomSheetSelect": "BottomSheetSelect",
        },
    });
    const sheet = selector.elements().find((node) => node.type === "BottomSheetSelect");
    assert.equal(sheet.props.value, "Legacy icon key");
    const list = selector
        .elements(sheet.props.renderOptions(() => false))
        .find((node) => node.type === "FlatList");
    assert.equal(list.props.data.length, 318);
    list.props.renderItem({ item: "airplane-outline" }).props.onPress();
    selector.render();

    assert.deepEqual(selected, []);
});

test("condition and result summaries preserve false, zero, negative bounds and value types", () => {
    const falseCondition = mountNativeComponent(
        "src/components/automations/conditions/AutomationConditionItem.tsx",
        {
            props: {
                item: condition("switch", "Boolean", { value: false }),
                canRemove: false,
                onRemove() {},
            },
            modules: {
                "react-native": { StyleSheet: { create: (v) => v }, View: "View" },
                "@/contexts/ThemeProvider": { useTheme: () => theme },
                "@/components/common/Icon": "Icon",
                "@/components/common/SectionHeaderAction": "SectionHeaderAction",
                "@/components/common/Text": "Text",
            },
        },
    );
    const oneSided = mountNativeComponent(
        "src/components/automations/conditions/AutomationConditionItem.tsx",
        {
            props: {
                item: condition("sensor", "Number", { min: -2.5, max: 0 }),
                canRemove: false,
                onRemove() {},
            },
            modules: {
                "react-native": { StyleSheet: { create: (v) => v }, View: "View" },
                "@/contexts/ThemeProvider": { useTheme: () => theme },
                "@/components/common/Icon": "Icon",
                "@/components/common/SectionHeaderAction": "SectionHeaderAction",
                "@/components/common/Text": "Text",
            },
        },
    );
    const resultRow = mountNativeComponent(
        "src/components/automations/results/AutomationResultItem.tsx",
        {
            props: { item: result("lamp", false), canRemove: false, onRemove() {} },
            modules: {
                "react-native": { StyleSheet: { create: (v) => v }, View: "View" },
                "@/contexts/ThemeProvider": { useTheme: () => theme },
                "@/components/common/Icon": "Icon",
                "@/components/common/SectionHeaderAction": "SectionHeaderAction",
                "@/components/common/Text": "Text",
            },
        },
    );
    assert.ok(falseCondition.text().includes("Is off"));
    assert.ok(oneSided.text().includes("Between -2.5 and 0"));
    const resultTexts = resultRow
        .elements()
        .filter((node) => node.type === "Text")
        .map((node) => node.props.children.flat().join(""));
    assert.ok(resultTexts.includes("Turns off"));
    assert.ok(
        mountNativeComponent("src/components/automations/results/AutomationResultItem.tsx", {
            props: { item: result("lamp", 0), canRemove: false, onRemove() {} },
            modules: {
                "react-native": { StyleSheet: { create: (v) => v }, View: "View" },
                "@/contexts/ThemeProvider": { useTheme: () => theme },
                "@/components/common/Icon": "Icon",
                "@/components/common/SectionHeaderAction": "SectionHeaderAction",
                "@/components/common/Text": "Text",
            },
        })
            .elements()
            .filter((node) => node.type === "Text")
            .map((node) => node.props.children.flat().join(""))
            .includes("Sends 0"),
    );
});

test("draft collection controls pass exact session identity and remove one row by index", () => {
    const provider = makeAutomation({
        conditions: [condition("repeated"), condition("repeated")],
        results: [result("same"), result("same", "0")],
    });
    const navigation = [];
    const conditions = mountNativeComponent(
        "src/components/automations/conditions/AutomationConditions.tsx",
        {
            props: {
                conditions: provider.session.conditions,
                sessionToken: "session-1",
                mode: "create",
                canAdd: true,
                disabled: false,
            },
            modules: {
                "react-native": { FlatList: "FlatList", StyleSheet: { create: (v) => v } },
                "expo-router": {
                    useRouter: () => ({
                        push: (route) => navigation.push(JSON.parse(JSON.stringify(route))),
                    }),
                },
                "@/contexts/custom/AutomationProvider": { useAutomation: provider.value },
                "@/contexts/domain/HomeProvider": {
                    useHomes: () => ({
                        current: { id: "home-1", isOwner: true, canManage: false },
                    }),
                },
                "@/contexts/ThemeProvider": { useTheme: () => theme },
                "@/styles/shadowStyles": { shadowStyles: { default: {} } },
                "@/components/common/Button": "Button",
                "@/components/common/Icon": "Icon",
                "@/components/common/SectionHeaderAction": "SectionHeaderAction",
                "@/components/automations/conditions/AutomationConditionItem":
                    "AutomationConditionItem",
            },
        },
    );
    const add = conditions.elements().find((node) => node.type === "SectionHeaderAction");
    assert.ok(add);
    add.props.onPress();
    assert.deepEqual(navigation, [
        {
            pathname: "/automation/conditions/add",
            params: { sessionToken: "session-1" },
        },
    ]);

    const flatList = conditions.elements().find((node) => node.type === "FlatList");
    assert.equal(flatList.props.data.length, 2, "duplicate operation IDs remain separate rows");
    const row = flatList.props.renderItem({ item: provider.session.conditions[1], index: 1 });
    const item = mountNativeComponent(
        "src/components/automations/conditions/AutomationConditionItem.tsx",
        {
            props: row.props,
            modules: {
                "react-native": { StyleSheet: { create: (v) => v }, View: "View" },
                "@/contexts/ThemeProvider": { useTheme: () => theme },
                "@/contexts/custom/AutomationProvider": { useAutomation: provider.value },
                "@/components/common/Icon": "Icon",
                "@/components/common/SectionHeaderAction": "SectionHeaderAction",
                "@/components/common/Text": "Text",
            },
        },
    );
    const remove = item.elements().find((node) => node.type === "SectionHeaderAction");
    assert.ok(remove, "unsaved row exposes removal");
    remove.props.onPress();
    assert.deepEqual(provider.removals, [["condition", "session-1", 1]]);
    assert.equal(provider.session.conditions.length, 1);
});

test("condition and result Remove stays hidden and inert during pending or accepted callbacks", () => {
    const collections = [
        {
            kind: "condition",
            file: "src/components/automations/conditions/AutomationConditions.tsx",
            itemFile: "src/components/automations/conditions/AutomationConditionItem.tsx",
            itemsKey: "conditions",
            itemName: "AutomationConditionItem",
            pathKey: "@/components/automations/conditions/AutomationConditionItem",
        },
        {
            kind: "result",
            file: "src/components/automations/results/AutomationResults.tsx",
            itemFile: "src/components/automations/results/AutomationResultItem.tsx",
            itemsKey: "results",
            itemName: "AutomationResultItem",
            pathKey: "@/components/automations/results/AutomationResultItem",
        },
    ];

    for (const collection of collections) {
        for (const [reason, state] of [
            ["pending", { pending: true }],
            ["accepted", { accepted: true }],
        ]) {
            const provider = makeAutomation({
                conditions: [condition()],
                results: [result()],
            });
            const parent = mountForm({ provider, ...state });
            parent.tab(collection.itemsKey);
            const parentCollection = parent
                .elements()
                .find(
                    (node) =>
                        node.type ===
                        (collection.kind === "condition"
                            ? "AutomationConditions"
                            : "AutomationResults"),
                );
            const disabled = parentCollection.props.disabled;
            assert.equal(disabled, true, `parent propagates ${reason} to ${collection.kind}s`);
            const props = {
                [collection.itemsKey]: provider.session[collection.itemsKey],
                sessionToken: "session-1",
                mode: "create",
                canAdd: true,
                disabled: false,
            };
            const modules = {
                "react-native": { FlatList: "FlatList", StyleSheet: { create: (v) => v } },
                "expo-router": { useRouter: () => ({ push() {} }) },
                "@/contexts/custom/AutomationProvider": { useAutomation: provider.value },
                "@/contexts/domain/HomeProvider": {
                    useHomes: () => ({
                        current: { id: "home-1", isOwner: true, canManage: false },
                    }),
                },
                "@/contexts/ThemeProvider": { useTheme: () => theme },
                "@/components/common/Icon": "Icon",
                "@/components/common/SectionHeaderAction": "SectionHeaderAction",
                [collection.pathKey]: collection.itemName,
            };
            const component = mountNativeComponent(collection.file, { props, modules });
            const firstRow = component
                .elements()
                .find((node) => node.type === "FlatList")
                .props.renderItem({ item: provider.session[collection.itemsKey][0], index: 0 });
            const retainedRemove = firstRow.props.onRemove;
            component.render({ ...props, disabled });
            retainedRemove();

            assert.deepEqual(
                provider.removals,
                [],
                `${collection.kind} retained callback cannot remove while ${reason}`,
            );
            const disabledRow = component
                .elements()
                .find((node) => node.type === "FlatList")
                .props.renderItem({ item: provider.session[collection.itemsKey][0], index: 0 });
            assert.equal(disabledRow.props.canRemove, false);

            const item = mountNativeComponent(collection.itemFile, {
                props: disabledRow.props,
                modules: {
                    "react-native": { StyleSheet: { create: (v) => v }, View: "View" },
                    "@/contexts/ThemeProvider": { useTheme: () => theme },
                    "@/components/common/Icon": "Icon",
                    "@/components/common/SectionHeaderAction": "SectionHeaderAction",
                    "@/components/common/Text": "Text",
                },
            });
            assert.equal(
                item.elements().some((node) => node.type === "SectionHeaderAction"),
                false,
                `${collection.kind} row hides its Remove control while ${reason}`,
            );
        }
    }
});

test("saved child link includes session token and automation ID", () => {
    const provider = makeAutomation({
        automationId: "automation-8",
        conditions: [condition()],
    });
    const navigation = [];
    const component = mountNativeComponent(
        "src/components/automations/conditions/AutomationConditions.tsx",
        {
            props: {
                conditions: provider.session.conditions,
                sessionToken: "session-1",
                automationId: "automation-8",
                mode: "details",
                canAdd: true,
                disabled: false,
            },
            modules: {
                "react-native": { FlatList: "FlatList", StyleSheet: { create: (v) => v } },
                "expo-router": {
                    useRouter: () => ({
                        push: (route) => navigation.push(JSON.parse(JSON.stringify(route))),
                    }),
                },
                "@/contexts/custom/AutomationProvider": { useAutomation: provider.value },
                "@/contexts/domain/HomeProvider": {
                    useHomes: () => ({
                        current: { id: "home-1", isOwner: true, canManage: false },
                    }),
                },
                "@/contexts/ThemeProvider": { useTheme: () => theme },
                "@/styles/shadowStyles": { shadowStyles: { default: {} } },
                "@/components/common/Button": "Button",
                "@/components/common/Icon": "Icon",
                "@/components/common/SectionHeaderAction": "SectionHeaderAction",
                "@/components/automations/conditions/AutomationConditionItem":
                    "AutomationConditionItem",
            },
        },
    );
    component
        .elements()
        .find((node) => node.type === "SectionHeaderAction")
        .props.onPress();
    assert.deepEqual(navigation[0], {
        pathname: "/automation/conditions/add",
        params: { sessionToken: "session-1", automationId: "automation-8" },
    });
});

test("saved result link includes session token and automation ID", () => {
    const provider = makeAutomation({ automationId: "automation-8", results: [result()] });
    const navigation = [];
    const component = mountNativeComponent(
        "src/components/automations/results/AutomationResults.tsx",
        {
            props: {
                results: provider.session.results,
                sessionToken: "session-1",
                automationId: "automation-8",
                mode: "details",
                canAdd: true,
                disabled: false,
            },
            modules: {
                "react-native": { FlatList: "FlatList", StyleSheet: { create: (v) => v } },
                "expo-router": {
                    useRouter: () => ({
                        push: (route) => navigation.push(JSON.parse(JSON.stringify(route))),
                    }),
                },
                "@/contexts/custom/AutomationProvider": { useAutomation: provider.value },
                "@/contexts/domain/HomeProvider": {
                    useHomes: () => ({ current: { id: "home-1", isOwner: true } }),
                },
                "@/contexts/ThemeProvider": { useTheme: () => theme },
                "@/components/common/Icon": "Icon",
                "@/components/common/SectionHeaderAction": "SectionHeaderAction",
                "@/components/automations/results/AutomationResultItem": "AutomationResultItem",
            },
        },
    );
    component
        .elements()
        .find((node) => node.type === "SectionHeaderAction")
        .props.onPress();
    assert.deepEqual(navigation, [
        {
            pathname: "/automation/results/add",
            params: { sessionToken: "session-1", automationId: "automation-8" },
        },
    ]);
});

test("results keep text 0 and false apart from their typed forms and remove a single draft row", () => {
    const provider = makeAutomation({
        conditions: [condition()],
        results: [result("same", "false"), result("same", "0")],
    });
    const component = mountNativeComponent(
        "src/components/automations/results/AutomationResults.tsx",
        {
            props: {
                results: provider.session.results,
                sessionToken: "session-1",
                mode: "create",
                canAdd: true,
                disabled: false,
            },
            modules: {
                "react-native": { FlatList: "FlatList", StyleSheet: { create: (v) => v } },
                "expo-router": { useRouter: () => ({ push() {} }) },
                "@/contexts/custom/AutomationProvider": { useAutomation: provider.value },
                "@/contexts/domain/HomeProvider": {
                    useHomes: () => ({
                        current: { id: "home-1", isOwner: true, canManage: false },
                    }),
                },
                "@/contexts/ThemeProvider": { useTheme: () => theme },
                "@/styles/shadowStyles": { shadowStyles: { default: {} } },
                "@/components/common/Button": "Button",
                "@/components/common/Icon": "Icon",
                "@/components/common/SectionHeaderAction": "SectionHeaderAction",
                "@/components/automations/results/AutomationResultItem": "AutomationResultItem",
            },
        },
    );
    const flatList = component.elements().find((node) => node.type === "FlatList");
    assert.deepEqual(
        flatList.props.data.map((item) => item.configuration.value),
        ["false", "0"],
    );
    assert.notEqual(
        flatList.props.keyExtractor(flatList.props.data[0], 0),
        flatList.props.keyExtractor(flatList.props.data[1], 1),
    );
    const row = flatList.props.renderItem({ item: provider.session.results[1], index: 1 });
    const item = mountNativeComponent(
        "src/components/automations/results/AutomationResultItem.tsx",
        {
            props: row.props,
            modules: {
                "react-native": { StyleSheet: { create: (v) => v }, View: "View" },
                "@/contexts/ThemeProvider": { useTheme: () => theme },
                "@/components/common/Icon": "Icon",
                "@/components/common/SectionHeaderAction": "SectionHeaderAction",
                "@/components/common/Text": "Text",
            },
        },
    );
    item.elements()
        .find((node) => node.type === "SectionHeaderAction")
        .props.onPress();
    assert.deepEqual(provider.removals, [["result", "session-1", 1]]);
    assert.equal(provider.session.results.length, 1);
});

test("results warn against dangerous devices only while results can be added", () => {
    const mountResults = (props) =>
        mountNativeComponent("src/components/automations/results/AutomationResults.tsx", {
            props: {
                results: [],
                sessionToken: "session-1",
                mode: "create",
                disabled: false,
                ...props,
            },
            modules: {
                "react-native": { FlatList: "FlatList", StyleSheet: { create: (v) => v } },
                "expo-router": { useRouter: () => ({ push() {} }) },
                "@/contexts/custom/AutomationProvider": { useAutomation: makeAutomation().value },
                "@/contexts/domain/HomeProvider": {
                    useHomes: () => ({ current: { id: "home-1", isOwner: true } }),
                },
                "@/components/common/Icon": "Icon",
                "@/components/common/SectionHeaderAction": "SectionHeaderAction",
                "@/components/automations/AutomationSafetyNotice": "AutomationSafetyNotice",
                "@/components/automations/results/AutomationResultItem": "AutomationResultItem",
            },
        });
    const notices = (component) =>
        component.elements().filter((node) => node.type === "AutomationSafetyNotice");

    assert.equal(notices(mountResults({ canAdd: true })).length, 1);
    assert.equal(notices(mountResults({ canAdd: true, results: [result()] })).length, 1);
    assert.equal(
        notices(mountResults({ canAdd: true, mode: "details", automationId: "automation-1" }))
            .length,
        1,
    );
    // The notice must not disappear and move the form while a save is pending.
    assert.equal(notices(mountResults({ canAdd: true, disabled: true })).length, 1);
    assert.equal(notices(mountResults({ canAdd: false })).length, 0);
});

test("safety notice states the risk as one static, readable text", () => {
    const notice = mountNativeComponent("src/components/automations/AutomationSafetyNotice.tsx", {
        props: {},
        modules: {
            "react-native": { StyleSheet: { create: (v) => v }, View: "View" },
            "lucide-react-native": { TriangleAlert: "TriangleAlert" },
            "@/contexts/ThemeProvider": { useTheme: () => theme },
            "@/components/ui/text": { Text: "Text" },
        },
    });
    const nodes = notice.elements();
    const root = nodes.find((node) => node.type === "View");
    assert.equal(root.props.accessible, true);
    // It is always on screen, so it must not interrupt TalkBack like a new alert.
    assert.equal(root.props.accessibilityRole, "text");
    assert.equal(root.props.accessibilityLiveRegion, undefined);
    const texts = nodes.filter((node) => node.type === "Text");
    assert.match(texts[0].props.children.join(""), /dangerous devices/);
    assert.match(texts[1].props.children.join(""), /without asking/);
    for (const text of texts) {
        assert.equal(text.props.numberOfLines, undefined);
        assert.equal(Object.assign({}, ...text.props.style).color, "warning-foreground");
    }
});

test("create result limit disables Add while saved lists remain uncapped", () => {
    for (const [mode, count, disabled] of [
        ["create", 7, true],
        ["details", 8, false],
    ]) {
        const provider = makeAutomation({
            results: Array.from({ length: count }, (_, i) => result(`op-${i}`)),
        });
        const component = mountNativeComponent(
            "src/components/automations/results/AutomationResults.tsx",
            {
                props: {
                    results: provider.session.results,
                    sessionToken: "session-1",
                    automationId: mode === "details" ? "automation-1" : undefined,
                    mode,
                    canAdd: true,
                    disabled: false,
                },
                modules: {
                    "react-native": { FlatList: "FlatList", StyleSheet: { create: (v) => v } },
                    "expo-router": { useRouter: () => ({ push() {} }) },
                    "@/contexts/custom/AutomationProvider": { useAutomation: provider.value },
                    "@/contexts/domain/HomeProvider": {
                        useHomes: () => ({
                            current: { id: "home-1", isOwner: true, canManage: false },
                        }),
                    },
                    "@/contexts/ThemeProvider": { useTheme: () => theme },
                    "@/components/common/Icon": "Icon",
                    "@/components/common/SectionHeaderAction": "SectionHeaderAction",
                    "@/components/automations/results/AutomationResultItem": "AutomationResultItem",
                },
            },
        );
        const action = component.elements().find((node) => node.type === "SectionHeaderAction");
        assert.equal(action.props.disabled, disabled);
        assert.equal(
            component.elements().find((node) => node.type === "FlatList").props.data.length,
            count,
        );
    }
});

test("condition Add caps drafts at seven and keeps larger saved collections readable", () => {
    for (const [mode, count, disabled] of [
        ["create", 7, true],
        ["details", 8, false],
    ]) {
        const provider = makeAutomation({
            automationId: mode === "details" ? "automation-1" : undefined,
            conditions: Array.from({ length: count }, (_, i) => condition(`op-${i}`)),
        });
        const component = mountNativeComponent(
            "src/components/automations/conditions/AutomationConditions.tsx",
            {
                props: {
                    conditions: provider.session.conditions,
                    sessionToken: "session-1",
                    automationId: mode === "details" ? "automation-1" : undefined,
                    mode,
                    canAdd: true,
                    disabled: false,
                },
                modules: {
                    "react-native": { FlatList: "FlatList", StyleSheet: { create: (v) => v } },
                    "expo-router": { useRouter: () => ({ push() {} }) },
                    "@/contexts/custom/AutomationProvider": { useAutomation: provider.value },
                    "@/contexts/domain/HomeProvider": {
                        useHomes: () => ({ current: { id: "home-1", isOwner: true } }),
                    },
                    "@/contexts/ThemeProvider": { useTheme: () => theme },
                    "@/components/common/Icon": "Icon",
                    "@/components/common/SectionHeaderAction": "SectionHeaderAction",
                    "@/components/automations/conditions/AutomationConditionItem":
                        "AutomationConditionItem",
                },
            },
        );
        const action = component.elements().find((node) => node.type === "SectionHeaderAction");
        assert.equal(action.props.disabled, disabled);
        assert.equal(
            component.elements().find((node) => node.type === "FlatList").props.data.length,
            count,
        );
    }
});

test("create route sends exact session children without isEnabled", async () => {
    const route = mountAddRoute();
    route.render();
    route.render();
    assert.deepEqual(route.begins, ["home-1"]);
    route.provider.session = {
        ...route.provider.session,
        conditions: [
            {
                operationId: "op-condition",
                operationName: "Door",
                type: "Boolean",
                configuration: { value: false },
            },
        ],
        triggers: [
            { type: "Operation", operationId: "op-trigger", operationName: "Motion", extra: 1 },
        ],
        results: [
            {
                type: "Operation",
                operationId: "op",
                operationName: "Lamp",
                configuration: { value: false },
            },
        ],
    };
    route.render();
    await route.form().props.onSubmit({
        name: "New name",
        icon: "plugin:stored-icon",
        isEnabled: true,
    });
    assert.deepEqual(route.requests, [
        [
            "v1/automations/",
            {
                homeId: "home-1",
                name: "New name",
                icon: "plugin:stored-icon",
                triggers: [{ type: "Operation", operationId: "op-trigger", configuration: {} }],
                conditions: [
                    {
                        operationId: "op-condition",
                        type: "Boolean",
                        configuration: { value: false },
                    },
                ],
                results: [
                    { type: "Operation", operationId: "op", configuration: { value: false } },
                ],
            },
        ],
    ]);
    assert.equal("isEnabled" in route.requests[0][1], false);
    assert.deepEqual(route.refreshCalls, ["home-1"]);
});

test("create route refuses an invalid condition instead of emitting unsupported input", async () => {
    const route = mountAddRoute();
    route.provider.session = {
        ...route.provider.session,
        conditions: [
            {
                operationId: "bad-condition",
                operationName: "Broken sensor",
                type: "Number",
                configuration: { min: 5, max: 5 },
            },
        ],
        results: [result()],
    };
    route.render();
    await route.form().props.onSubmit({
        name: "New name",
        icon: "flash-outline",
        isEnabled: true,
    });
    route.render();
    assert.deepEqual(route.requests, []);
    assert.ok(route.form().props.actionError);
});

test("accepted create recovers after blur or router failure without a second POST", async () => {
    let postCount = 0;
    let release;
    const pending = new Promise((resolve) => (release = resolve));
    let backCount = 0;
    const route = mountAddRoute({
        post: () => {
            postCount++;
            return pending;
        },
        back: () => {
            if (++backCount === 1) throw new Error("router unavailable");
        },
    });
    route.provider.session = {
        ...route.provider.session,
        conditions: [condition()],
        results: [result()],
    };
    route.render();
    const submit = route.form().props.onSubmit;
    const first = submit({
        name: "New name",
        icon: "flash-outline",
        isEnabled: true,
    });
    const duplicate = submit({
        name: "New name",
        icon: "flash-outline",
        isEnabled: true,
    });
    route.blur();
    assert.equal(postCount, 1);
    release({ isSuccess: true });
    await Promise.all([first, duplicate]);
    assert.equal(route.refreshCalls.length, 1);
    assert.equal(route.navigation.length, 0, "blurred accepted route waits for focus");

    route.focus();
    route.render();
    assert.equal(postCount, 1);
    assert.equal(route.navigation.length, 1, "first return attempt may fail after acceptance");
    await route.form().props.onSubmit({
        name: "New name",
        icon: "flash-outline",
        isEnabled: true,
    });
    assert.equal(postCount, 1, "return retry never repeats accepted POST");
    assert.equal(route.navigation.length, 2);
});

test("create failure or thrown request keeps current session draft for retry", async () => {
    let attempt = 0;
    const route = mountAddRoute({
        post: async () => {
            if (++attempt === 1) return { isSuccess: false, statusCode: 409 };
            throw new Error("offline");
        },
    });
    route.provider.session = {
        ...route.provider.session,
        conditions: [condition()],
        results: [result("op", "0")],
    };
    route.render();
    const submit = route.form().props.onSubmit;
    const values = {
        name: "New name",
        icon: "flash-outline",
        isEnabled: true,
    };
    await submit(values);
    assert.equal(route.provider.session.conditions.length, 1);
    assert.equal(route.provider.session.results[0].configuration.value, "0");
    await route.form().props.onSubmit(values);
    assert.equal(attempt, 2);
    assert.equal(route.provider.session.results[0].configuration.value, "0");
    assert.deepEqual(route.refreshCalls, []);
});

test("accepted create uses list fallback when history is empty and refresh fails", async () => {
    const route = mountAddRoute({
        canGoBack: false,
        refresh: async () => {
            throw new Error("offline");
        },
    });
    route.provider.session = {
        ...route.provider.session,
        conditions: [condition()],
        results: [result()],
    };
    route.render();
    await route.form().props.onSubmit({
        name: "New name",
        icon: "flash-outline",
        isEnabled: true,
    });
    route.render();
    assert.deepEqual(route.navigation, [["replace", "/automation/list"]]);
    assert.equal(route.requests.length, 1);
    await route.form().props.onSubmit({
        name: "New name",
        icon: "flash-outline",
        isEnabled: true,
    });
    assert.equal(route.requests.length, 1);
});

test("create draft stays bound to original home and cleanup cannot clear newer session", async () => {
    const home = { current: { id: "home-1", isOwner: true, canManage: false } };
    const route = mountAddRoute({ home });
    const submit = route.form().props.onSubmit;
    route.provider.session = {
        ...route.provider.session,
        conditions: [condition()],
        results: [result()],
    };
    home.current = { id: "home-2", isOwner: true, canManage: false };
    route.render();
    assert.equal(route.form(), undefined);
    await submit({
        name: "Old home draft",
        icon: "flash-outline",
        isEnabled: true,
    });
    assert.equal(route.requests.length, 0);

    route.provider.session = {
        ...route.provider.session,
        token: "newer-session",
        homeId: "home-2",
    };
    route.unmount();
    assert.deepEqual(route.cleared, ["visit-1"]);
    assert.equal(route.provider.session.token, "newer-session");
});

test("accepted create offers explicit return after permission loss without repeating POST", async () => {
    let release;
    const pending = new Promise((resolve) => (release = resolve));
    let postCount = 0;
    const route = mountAddRoute({
        canGoBack: false,
        post: () => {
            postCount++;
            return pending;
        },
    });
    route.provider.session = {
        ...route.provider.session,
        conditions: [condition()],
        results: [result()],
    };
    route.render();
    const submit = route.form().props.onSubmit({
        name: "New name",
        icon: "flash-outline",
        isEnabled: true,
    });

    route.home.current = { id: "home-1", name: "Home 1", isOwner: false, canManage: false };
    route.provider.session = undefined;
    route.render();
    release({ isSuccess: true });
    await submit;
    route.render();

    const returnButton = route
        .elements()
        .find((node) => node.type === "Button" && node.props.name === "Return to automations");
    assert.ok(returnButton, "invalidated accepted create keeps an explicit recovery action");
    await returnButton.props.onPress();
    assert.deepEqual(route.navigation, [["replace", "/automation/list"]]);
    assert.equal(postCount, 1, "explicit return never repeats the accepted POST");
});

function mountSection(kind, { items, mode = "details", role = "Owner", onRemoveSaved, ...props }) {
    const Kind = kind[0].toUpperCase() + kind.slice(1);
    const provider = makeAutomation({
        automationId: mode === "details" ? "automation-8" : undefined,
        [`${kind}s`]: items,
    });
    const navigation = [];
    const component = mountNativeComponent(
        `src/components/automations/${kind}s/Automation${Kind}s.tsx`,
        {
            props: {
                [`${kind}s`]: items,
                sessionToken: "session-1",
                automationId: mode === "details" ? "automation-8" : undefined,
                mode,
                canAdd: role !== "Display",
                disabled: false,
                onRemoveSaved,
                ...props,
            },
            modules: {
                "react-native": {
                    FlatList: "FlatList",
                    StyleSheet: { create: (v) => v },
                    View: "View",
                },
                "expo-router": {
                    useRouter: () => ({
                        push: (route) => navigation.push(JSON.parse(JSON.stringify(route))),
                    }),
                },
                "@/contexts/custom/AutomationProvider": { useAutomation: provider.value },
                "@/contexts/domain/HomeProvider": {
                    useHomes: () => ({
                        current: {
                            id: "home-1",
                            isOwner: role === "Owner",
                            canManage: role === "Manage",
                        },
                    }),
                },
                "@/contexts/ThemeProvider": { useTheme: () => theme },
                "@/components/common/ContentSection": "ContentSection",
                "@/components/common/Icon": "Icon",
                "@/components/common/SectionHeaderAction": "SectionHeaderAction",
                "@/components/common/Text": "Text",
                "@/components/automations/AutomationSafetyNotice": "AutomationSafetyNotice",
                [`@/components/automations/${kind}s/Automation${Kind}Item`]: "Item",
            },
        },
    );
    const section = () => component.elements().find((node) => node.type === "ContentSection");
    const rows = () => {
        const list = component.elements().find((node) => node.type === "FlatList");
        return list
            ? list.props.data.map((item, index) => list.props.renderItem({ item, index }))
            : [];
    };
    return { component, provider, navigation, section, rows };
}

test("trigger section explains itself, links to the add route and removes draft rows", () => {
    const empty = mountSection("trigger", { items: [], mode: "create" });
    assert.equal(empty.section().props.title, "Triggers");
    assert.equal(
        empty.section().props.helper,
        "Runs when any of these values changes. 0 of 7 added.",
    );
    assert.ok(empty.component.text().includes("No triggers yet."));
    empty.section().props.headerAction.props.onPress();
    assert.deepEqual(empty.navigation, [
        { pathname: "/automation/triggers/add", params: { sessionToken: "session-1" } },
    ]);

    const draft = mountSection("trigger", {
        items: [trigger("a"), trigger("b")],
        mode: "create",
        role: "Manage",
    });
    assert.deepEqual(
        draft.rows().map((row) => row.props.canRemove),
        [true, true],
    );
    draft.rows()[1].props.onRemove();
    assert.deepEqual(draft.provider.removals, [["trigger", "session-1", 1]]);

    const full = mountSection("trigger", {
        items: Array.from({ length: 7 }, (_, index) => trigger(`t-${index}`)),
        mode: "create",
    });
    assert.equal(full.section().props.headerAction.props.disabled, true);
    full.section().props.headerAction.props.onPress();
    assert.deepEqual(full.navigation, []);

    const saved = mountSection("trigger", { items: [trigger("a")], role: "Manage" });
    assert.equal(saved.section().props.helper, "Runs when any of these values changes.");
    saved.section().props.headerAction.props.onPress();
    assert.deepEqual(saved.navigation, [
        {
            pathname: "/automation/triggers/add",
            params: { sessionToken: "session-1", automationId: "automation-8" },
        },
    ]);
    const viewer = mountSection("trigger", { items: [trigger("a")], role: "Display" });
    assert.equal(viewer.section().props.headerAction, undefined);

    const item = (value) =>
        mountNativeComponent("src/components/automations/triggers/AutomationTriggerItem.tsx", {
            props: { item: value, canRemove: true, onRemove() {} },
            modules: {
                "react-native": { StyleSheet: { create: (v) => v }, View: "View" },
                "@/contexts/ThemeProvider": { useTheme: () => theme },
                "@/components/common/Icon": "Icon",
                "@/components/common/SectionHeaderAction": "SectionHeaderAction",
                "@/components/common/Text": "Text",
            },
        });
    const known = item(trigger("a"));
    assert.ok(known.text().includes("Motion sensor"));
    assert.ok(known.text().includes("When the value changes"));
    assert.equal(
        known.elements().find((node) => node.type === "SectionHeaderAction").props
            .accessibilityLabel,
        "Remove Motion sensor trigger",
    );
    assert.ok(
        item({ ...trigger("a"), type: "Schedule" })
            .text()
            .includes("Unsupported trigger"),
    );
});

test("saved rows are removable by owners and managers, except the last trigger and result", () => {
    const withId = (make, id) => ({ id, ...make(id) });
    for (const role of ["Owner", "Manage"]) {
        for (const [kind, make, keepsLast] of [
            ["trigger", trigger, true],
            ["condition", condition, false],
            ["result", result, true],
        ]) {
            const removed = [];
            const onRemoveSaved = (id) => removed.push(id);
            const two = mountSection(kind, {
                items: [withId(make, "one"), withId(make, "two")],
                role,
                onRemoveSaved,
            });
            assert.deepEqual(
                two.rows().map((row) => row.props.canRemove),
                [true, true],
                `${role} removes saved ${kind}s`,
            );
            two.rows()[1].props.onRemove();
            assert.deepEqual(removed, ["two"]);
            assert.deepEqual(two.provider.removals, [], "a saved row is never removed locally");

            const one = mountSection(kind, { items: [withId(make, "one")], role, onRemoveSaved });
            assert.equal(one.rows()[0].props.canRemove, !keepsLast);
            assert.equal(
                one.component.text().includes(`Add another ${kind} before you remove this one.`),
                keepsLast,
            );
            one.rows()[0].props.onRemove();
            assert.equal(removed.length, keepsLast ? 1 : 2);

            const busy = mountSection(kind, {
                items: [withId(make, "one"), withId(make, "two")],
                role,
                onRemoveSaved,
                disabled: true,
            });
            assert.equal(busy.rows()[0].props.canRemove, false, "no removal while a write runs");
            const unsaved = mountSection(kind, {
                items: [make("a"), make("b")],
                role,
                onRemoveSaved,
            });
            assert.equal(unsaved.rows()[0].props.canRemove, false, "a row without an ID stays");
        }
    }
    const viewer = mountSection("condition", {
        items: [withId(condition, "one")],
        role: "Display",
        onRemoveSaved() {},
    });
    assert.equal(viewer.rows()[0].props.canRemove, false);
    const readOnly = mountSection("condition", { items: [withId(condition, "one")] });
    assert.equal(readOnly.rows()[0].props.canRemove, false, "no handler, no removal");
    assert.equal(readOnly.section().props.helper, "All conditions must match.");
    const none = mountSection("condition", { items: [] });
    assert.ok(
        none.component
            .text()
            .includes("No conditions. This automation runs every time a trigger changes."),
    );
});

test("create route explains a taken name and a full home, and sends typed children", async () => {
    for (const [code, message] of [
        ["NameAlreadyExists", "An automation with this name already exists in this home."],
        [
            "AutomationsLimitReached",
            "This home has reached its automation limit. Delete an automation to add another.",
        ],
        ["Unknown", "Couldn't create this automation. Try again."],
    ]) {
        const route = mountAddRoute({
            post: async () => ({
                isSuccess: false,
                statusCode: 409,
                response: { json: async () => ({ errors: [{ code }] }) },
            }),
        });
        route.provider.session = {
            ...route.provider.session,
            triggers: [trigger()],
            conditions: [condition("mode", "Option", { values: ["Eco", "Night"] })],
            results: [result("level", 5), result("mode", "Eco")],
        };
        route.render();
        await route.form().props.onSubmit({ name: "Name", icon: "flash-outline", isEnabled: true });
        route.render();
        assert.equal(route.form().props.actionError, message);
        assert.deepEqual(route.requests[0][1].conditions, [
            { operationId: "mode", type: "Option", configuration: { values: ["Eco", "Night"] } },
        ]);
        assert.deepEqual(route.requests[0][1].results, [
            { type: "Operation", operationId: "level", configuration: { value: 5 } },
            { type: "Operation", operationId: "mode", configuration: { value: "Eco" } },
        ]);
    }
    const invalid = mountAddRoute();
    invalid.provider.session = {
        ...invalid.provider.session,
        triggers: [trigger()],
        results: [{ ...result("level"), type: "Notification" }],
    };
    invalid.render();
    await invalid.form().props.onSubmit({ name: "Name", icon: "flash-outline", isEnabled: true });
    invalid.render();
    assert.deepEqual(invalid.requests, []);
    assert.equal(invalid.form().props.actionError, "One or more results are invalid.");
});
