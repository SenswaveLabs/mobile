import assert from "node:assert/strict";
import test from "node:test";
import { mountNativeComponent } from "./nativeComponentHarness.mjs";

// Adapter assertions only; picker layout and touch QA are verified on Android.
function mountTile(props, { requests = [], navigation = [] } = {}) {
    const route = mountNativeComponent("src/components/device/widgets/WidgetListTile.tsx", {
        props: { id: "widget-a", name: "Ceiling light", type: "Switch", enabled: false, ...props },
        modules: {
            "expo-router": {
                useRouter: () => ({ push: (value) => navigation.push(value) }),
            },
            "react-native": {
                Pressable: "Pressable",
                View: "View",
                Text: "NativeText",
                ActivityIndicator: "ActivityIndicator",
                StyleSheet: { create: (styles) => styles },
            },
            "@/contexts/ThemeProvider": {
                useTheme: () => ({
                    current: {
                        colors: {
                            authForeground: "#111",
                            success: "#0a0",
                            error: "#a00",
                            primary: "#cc9900",
                            authBackground: "#fff",
                        },
                    },
                }),
            },
            "@/contexts/ToastProvider": {
                useToast: () => ({ info: () => {}, httpError: () => {} }),
            },
            "@/contexts/HttpClientProvider": {
                useHttpClient: () => ({
                    put: async (path, body) => {
                        requests.push([path, body]);
                        return { isSuccess: true };
                    },
                }),
            },
            "@/components/common/Text": "Text",
            "@/components/common/ListRow": "ListRow",
            "@/components/common/Switch": { Switch: "Switch" },
            "@/components/common/ImageButton": "ImageButton",
            "@/components/common/Icon": "Icon",
            "@/styles/shadowStyles": { shadowStyles: { default: {} } },
        },
    });
    return {
        route,
        requests,
        navigation,
        row: () => route.elements().find((node) => node.type === "ListRow"),
    };
}

function mountOperationTile({ id = "operation-a", deviceId = "device-a" } = {}) {
    const navigation = [];
    const tile = mountNativeComponent("src/components/device/operation/OperationTile.tsx", {
        props: { id, deviceId, name: "Living room", type: "Boolean", variant: "list" },
        modules: {
            "expo-router": { useRouter: () => ({ push: (value) => navigation.push(value) }) },
            "@/contexts/ThemeProvider": {
                useTheme: () => ({ current: { colors: { primary: "#c90" } } }),
            },
            "@/components/common/Text": "Text",
            "@/components/common/ListRow": "ListRow",
            "@/styles/shadowStyles": { shadowStyles: { default: {} } },
        },
    });
    return { tile, navigation };
}

const widgetsPath = (page = 1) =>
    `v2/devices/widgets/display?deviceId=device-a&page=${page}&pageSize=100`;
const ok = (body) => ({ isSuccess: true, statusCode: 200, response: { json: async () => body } });
const operationA = { id: "operation-a", name: "Living room", type: "Boolean" };
const widgetA = {
    id: "widget-a",
    operationId: "operation-a",
    name: "Ceiling light",
    type: "Switch",
    enabled: true,
};

function mountWidgetList({
    deviceId = "device-a",
    providerDeviceId = "device-b",
    canManage = true,
    getWidgets = async () => ok({ items: [widgetA], operations: [operationA], totalCount: 1 }),
    excludedWidgetIds = [],
    onSelect = async () => {},
} = {}) {
    const requests = [];
    const navigation = [];
    let focusEffect;
    const component = mountNativeComponent("src/components/device/widgets/WidgetList.tsx", {
        props: {
            deviceId,
            overrideOnClick: onSelect,
            selectedWidgetId: "widget-a",
            excludedWidgetIds,
        },
        modules: {
            "expo-router": {
                useRouter: () => ({ push: (value) => navigation.push(value) }),
                useFocusEffect: (callback) => (focusEffect = callback),
            },
            "react-native": {
                StyleSheet: { create: (styles) => styles },
                View: "View",
                Pressable: "Pressable",
                RefreshControl: "RefreshControl",
                SectionList: "SectionList",
            },
            "lucide-react-native": { CircleAlert: "CircleAlert" },
            "@/components/common/Button": "Button",
            "@/components/common/Icon": "Icon",
            "@/components/common/Loading": "Loading",
            "@/components/common/Text": "Text",
            "@/components/device/operation/OperationTile": "OperationTile",
            "@/components/device/widgets/WidgetListTile": "WidgetListTile",
            "@/components/ui/alert": { Alert: "Alert", AlertDescription: "AlertDescription" },
            "@/contexts/custom/DeviceProvider": {
                useDevice: () => ({ deviceId: providerDeviceId }),
            },
            "@/contexts/domain/HomeProvider": {
                useHomes: () => ({ current: { isOwner: canManage, canManage: false } }),
            },
            "@/contexts/HttpClientProvider": {
                useHttpClient: () => ({
                    get: async (path) => {
                        requests.push(path);
                        return getWidgets(path);
                    },
                }),
            },
        },
    });
    return {
        component,
        requests,
        navigation,
        load: async () => {
            focusEffect?.();
            for (let index = 0; index < 20; index++) await Promise.resolve();
            component.render();
        },
        sectionList: () => component.elements().find((node) => node.type === "SectionList"),
    };
}

test("picker widget row selects without power mutation and exposes selected state", async () => {
    const selected = [];
    const tile = mountTile({
        variant: "list",
        selected: true,
        overrideOnClick: async (id) => selected.push(id),
    });
    const row = tile.row();

    assert.equal(row.props.selected, true);
    assert.equal(row.props.accessibilityLabel, "Ceiling light, selected");
    assert.equal(row.props.trailing.type, "Icon");
    assert.equal(row.props.trailing.props.icon, "checkmark-outline");
    await row.props.onPress();
    assert.deepEqual(selected, ["widget-a"]);
    assert.deepEqual(tile.requests, []);
});

test("standalone widget list uses a standard switch for widget status", () => {
    const tile = mountTile({ variant: "list" });
    const row = tile.row();
    const control = tile.route.elements(row.props.trailing).find((node) => node.type === "Switch");

    assert.equal(control.props.accessibilityLabel, "Ceiling light enabled");
    assert.equal(typeof control.props.onPress, "function");
    assert.equal(row.props.description.includes("Enabled"), false);
});

test("picker excludes already placed widgets and supplies the selected widget summary", async () => {
    const selected = [];
    const list = mountWidgetList({
        onSelect: async (id, widget) => selected.push([id, widget.name]),
    });
    await list.load();
    const section = list.sectionList().props.sections[0];
    const row = list.component
        .elements(list.sectionList().props.renderItem({ item: section.data[0], index: 0, section }))
        .find((node) => node.type === "WidgetListTile");
    await row.props.overrideOnClick("widget-a");
    assert.deepEqual(selected, [["widget-a", "Ceiling light"]]);
    const filtered = mountWidgetList({ excludedWidgetIds: ["widget-a"] });
    await filtered.load();
    assert.equal(filtered.sectionList().props.sections[0].data[0].empty, true);
});

test("picker reads the captured device and disables operation navigation", async () => {
    const list = mountWidgetList();
    await list.load();

    assert.deepEqual(list.requests, [widgetsPath()]);
    const section = list.sectionList().props.sections[0];
    const header = list.sectionList().props.renderSectionHeader({ section });
    const operation = list.component.elements(header).find((node) => node.type === "OperationTile");
    const addWidget = list.component.elements(header).find((node) => node.type === "Pressable");
    const row = list.component
        .elements(list.sectionList().props.renderItem({ item: section.data[0], index: 0, section }))
        .find((node) => node.type === "WidgetListTile");

    assert.equal(operation.props.disablePress, true);
    assert.equal(operation.props.deviceId, "device-a");
    assert.equal(row.props.deviceId, "device-a");
    assert.equal(row.props.selected, true);
    assert.equal(typeof row.props.overrideOnClick, "function");
    addWidget.props.onPress();
    assert.deepEqual(JSON.parse(JSON.stringify(list.navigation)), [
        {
            pathname: "device/widget/add",
            params: { operationId: "operation-a", deviceId: "device-a" },
        },
    ]);
});

test("operation tile forwards its bound device to read-only details", () => {
    const mounted = mountOperationTile({ id: "operation-101", deviceId: "device-a" });
    mounted.tile
        .elements()
        .find((node) => node.type === "ListRow")
        .props.onPress();

    assert.deepEqual(JSON.parse(JSON.stringify(mounted.navigation)), [
        {
            pathname: "device/operation/details",
            params: { operationId: "operation-101", deviceId: "device-a" },
        },
    ]);
});

test("Display gets no widget-definition add action", async () => {
    const list = mountWidgetList({ canManage: false });
    await list.load();
    const section = list.sectionList().props.sections[0];
    const header = list.sectionList().props.renderSectionHeader({ section });
    const addWidget = list.component.elements(header).find((node) => node.type === "Pressable");

    assert.equal(addWidget, undefined);
    assert.deepEqual(list.navigation, []);
});

test("picker distinguishes a failed widget read from an empty device", async () => {
    const unavailable = async () => ({ isSuccess: false, statusCode: 503 });
    const missing = async () => ({ isSuccess: false, statusCode: 404 });
    for (const reads of [
        { getWidgets: unavailable },
        { getWidgets: missing },
        { getWidgets: async () => ok({ items: [widgetA], totalCount: 1 }) },
        { getWidgets: async () => ok({ items: [widgetA], operations: [operationA] }) },
        {
            getWidgets: async () =>
                ok({ items: [{ id: "widget-a" }], operations: [operationA], totalCount: 1 }),
        },
    ]) {
        const failed = mountWidgetList(reads);
        await failed.load();
        assert.match(failed.component.text(), /Couldn't load widgets\. Try again\./);
        assert.equal(failed.sectionList(), undefined);
    }

    const empty = mountWidgetList({
        getWidgets: async () => ok({ items: [], operations: [], totalCount: 0 }),
    });
    await empty.load();
    assert.match(empty.component.text(), /No widgets available\./);
    assert.equal(empty.component.text().includes("Couldn't load widgets"), false);
});

test("an operation without widgets keeps its section and its Add widget action", async () => {
    const list = mountWidgetList({
        getWidgets: async () =>
            ok({
                items: [widgetA],
                operations: [operationA, { id: "operation-b", name: "Kitchen", type: "Number" }],
                totalCount: 1,
            }),
    });
    await list.load();
    const sections = list.sectionList().props.sections;

    assert.deepEqual(
        Array.from(sections, (section) => [section.operation.id, section.data[0].id]),
        [
            ["operation-a", "widget-a"],
            ["operation-b", ""],
        ],
    );
    assert.equal(sections[1].data[0].empty, true);
    const header = list.sectionList().props.renderSectionHeader({ section: sections[1] });
    list.component
        .elements(header)
        .find((node) => node.type === "Pressable")
        .props.onPress();
    assert.equal(list.navigation[0].params.operationId, "operation-b");
});

test("picker reads every page of widgets", async () => {
    const widgets = Array.from({ length: 101 }, (_, index) => ({
        ...widgetA,
        id: `widget-${index}`,
    }));
    const list = mountWidgetList({
        getWidgets: async (path) => {
            const page = Number(new URL(path, "https://senswave.test").searchParams.get("page"));
            return ok({
                items: widgets.slice((page - 1) * 100, page * 100),
                operations: [operationA],
                totalCount: 101,
            });
        },
    });
    await list.load();

    assert.deepEqual(list.requests, [widgetsPath(1), widgetsPath(2)]);
    assert.equal(list.sectionList().props.sections[0].data.length, 101);
});

test("picker retries a failed read locally", async () => {
    let available = false;
    const list = mountWidgetList({
        getWidgets: async () =>
            available
                ? ok({ items: [widgetA], operations: [operationA], totalCount: 1 })
                : { isSuccess: false, statusCode: 503 },
    });
    await list.load();
    available = true;
    const retry = list.component
        .elements()
        .find((node) => node.type === "Button" && node.props.name === "Retry");
    retry.props.onPress();
    for (let index = 0; index < 20; index++) await Promise.resolve();
    list.component.render();

    assert.equal(list.requests.length, 2);
    assert.equal(list.sectionList().props.sections.length, 1);
});
