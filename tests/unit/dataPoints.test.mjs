import assert from "node:assert/strict";
import test from "node:test";
import { mountNativeComponent } from "./nativeComponentHarness.mjs";
import {
    dataPointUse,
    newTopicError,
    readDataPointPage,
    searchDataPoints,
} from "../../src/utils/dataPoints.ts";

const point = (topic, deviceId = null) => ({ id: `id-${topic}`, topic, deviceId });
const page = (items, totalCount = items.length) => ({
    isSuccess: true,
    statusCode: 200,
    response: { json: async () => ({ items, page: 1, pageSize: 100, totalCount }) },
});
const plain = (value) => JSON.parse(JSON.stringify(value));
const settle = () => new Promise((resolve) => setImmediate(resolve));

const catalog = [
    point("kitchen/fridge"),
    point("lamp/power", "device-a"),
    point("heating/mode", "device-b"),
];

function mountSelector({
    get = async () => page(catalog),
    post = async () => ({
        isSuccess: true,
        statusCode: 201,
        response: { json: async () => ({ id: "created" }) },
    }),
    dataSource = { id: "source" },
    topic = "",
} = {}) {
    const reads = [];
    const writes = [];
    const selected = [];
    let closed = 0;
    const component = mountNativeComponent(
        "src/components/device/operation/DataPointSelector.tsx",
        {
            props: {
                deviceId: "device-a",
                topic,
                onSelected: (dataPoint) => selected.push(plain(dataPoint)),
            },
            modules: {
                "@/components/common/BottomSheetSelect": "BottomSheetSelect",
                "@/contexts/custom/DeviceListProvider": {
                    useDeviceList: () => ({ devices: [{ id: "device-b", name: "Thermostat" }] }),
                },
                "@/contexts/domain/HomeProvider": {
                    useHomes: () => ({ current: { id: "home-a", dataSource } }),
                },
                "@/contexts/HttpClientProvider": {
                    useHttpClient: () => ({
                        get: (path) => {
                            reads.push(path);
                            return get(path);
                        },
                        post: (path, body) => {
                            writes.push([path, plain(body)]);
                            return post(path, body);
                        },
                    }),
                },
                "react-native-keyboard-controller": {
                    useReanimatedKeyboardAnimation: () => ({ height: { value: 0 } }),
                },
                "lucide-react-native": {
                    Check: "Check",
                    CircleAlert: "CircleAlert",
                    Plus: "Plus",
                    Search: "Search",
                    X: "X",
                },
            },
        },
    );
    const sheet = () => component.elements().find((node) => node.type === "BottomSheetSelect");
    const close = () => {
        if (sheet().props.dismissDisabled()) return false;
        closed++;
        return true;
    };
    const content = () => component.elements(sheet().props.renderOptions(close));
    const list = () => content().find((node) => node.type === "FlatList");
    return {
        reads,
        writes,
        selected,
        sheet,
        list,
        closed: () => closed,
        /** Section titles and rows, in order. */
        rows: () =>
            Array.from(list().props.data, (item) =>
                "title" in item ? `# ${item.title}` : item.dataPoint.topic,
            ),
        row: (topicName) =>
            list().props.renderItem({
                item: list().props.data.find((item) => item.dataPoint?.topic === topicName),
            }),
        input: () => content().find((node) => node.type === "Input"),
        find: (label) =>
            content().find(
                (node) => node.props?.accessibilityLabel === label || node.props?.name === label,
            ),
        slot: (name) => JSON.stringify(list().props[name] ?? null),
        async act(action) {
            action();
            await settle();
            component.render();
        },
        render: () => component.render(),
    };
}

async function openSelector(options) {
    const selector = mountSelector(options);
    await selector.act(() => selector.sheet().props.onOpen());
    return selector;
}

async function openCreate(selector, topic) {
    await selector.act(() => selector.find("New topic").props.onPress());
    await selector.act(() => selector.input().props.setValue(topic));
}

test("a data point is free, used by this device or used by another one", () => {
    assert.equal(dataPointUse(point("a"), "device-a"), "free");
    assert.equal(dataPointUse(point("a", "device-a"), "device-a"), "device");
    assert.equal(dataPointUse(point("a", "device-b"), "device-a"), "otherDevice");
});

test("search needs every word and ignores case and order", () => {
    const points = [point("bedroom/sensor/Temperature"), point("bedroom/sensor/humidity")];
    assert.deepEqual(
        searchDataPoints(points, " temp SENSOR ").map((item) => item.topic),
        ["bedroom/sensor/Temperature"],
    );
    assert.equal(searchDataPoints(points, "").length, 2);
});

test("new topics follow the rules of the backend", () => {
    for (const valid of ["a", "home/light", "home/my lamp/$state", "t".repeat(256)])
        assert.equal(newTopicError(valid), "", valid);
    for (const invalid of [
        "",
        "/home",
        "home/",
        "a//b",
        "#",
        "home/#",
        "home/+/state",
        "home/*",
        "$SYS/a",
        "a\u0000",
        "t".repeat(257),
    ])
        assert.notEqual(newTopicError(invalid), "", invalid);
});

test("malformed pages are read errors", () => {
    assert.throws(() => readDataPointPage(null));
    assert.throws(() => readDataPointPage({ items: [] }));
    assert.throws(() => readDataPointPage({ items: [{ id: "a" }], totalCount: 1 }));
});

test("opening groups topics by use and blocks those of another device", async () => {
    const selector = await openSelector();
    assert.deepEqual(selector.rows(), [
        "# Used by this device",
        "lamp/power",
        "# Not used yet",
        "kitchen/fridge",
        "# Used by other devices",
        "heating/mode",
    ]);
    assert.equal(selector.row("heating/mode").props.disabled, true);
    assert.equal(
        selector.row("heating/mode").props.accessibilityLabel,
        "heating/mode, used by Thermostat",
    );
    selector.row("lamp/power").props.onPress();
    assert.equal(selector.closed(), 1);
    assert.deepEqual(selector.selected, [point("lamp/power", "device-a")]);
    assert.equal(selector.writes.length, 0);
});

test("every page is read, and each opening reads again", async () => {
    const all = Array.from({ length: 250 }, (_, index) => point(`topic/${index}`));
    const selector = await openSelector({
        get: async (path) => {
            const number = Number(new URLSearchParams(path.split("?")[1]).get("page"));
            return page(all.slice((number - 1) * 100, number * 100), all.length);
        },
    });
    assert.deepEqual(
        selector.reads,
        [1, 2, 3].map((n) => `v1/devices/datapoints?homeId=home-a&page=${n}&size=100`),
    );
    assert.equal(selector.rows().length, 251);
    await selector.act(() => selector.sheet().props.onOpen());
    assert.equal(selector.reads.length, 6);
});

test("an empty list, no match and a missing data source have their own text", async () => {
    const empty = await openSelector({ get: async () => page([]) });
    assert.match(empty.slot("ListEmptyComponent"), /No topics yet/);
    const search = await openSelector();
    await search.act(() => search.input().props.setValue("garage"));
    assert.match(search.slot("ListEmptyComponent"), /No topics match/);
    const missing = await openSelector({ get: async () => page([]), dataSource: null });
    assert.match(missing.slot("ListEmptyComponent"), /no data source/);
    assert.equal(missing.find("New topic"), undefined);
});

test("a failed read offers Retry and still allows a new topic", async () => {
    let fail = true;
    const selector = await openSelector({
        get: async () =>
            fail ? { isSuccess: false, statusCode: 500, response: null } : page(catalog),
    });
    assert.match(selector.slot("ListHeaderComponent"), /Couldn't load topics/);
    assert.doesNotMatch(selector.slot("ListEmptyComponent"), /No topics/);
    assert.ok(selector.find("New topic"));
    fail = false;
    const retry = selector
        .list()
        .props.ListHeaderComponent.props.children.find((node) => node.props.name === "Retry");
    await selector.act(() => retry.props.onPress());
    assert.equal(selector.slot("ListHeaderComponent"), "null");
    assert.equal(selector.rows().length, 6);
});

test("the searched text becomes the new topic, which is created once and chosen", async () => {
    const selector = await openSelector();
    await selector.act(() => selector.input().props.setValue(" garden/pump "));
    await selector.act(() => selector.find("Create topic garden/pump").props.onPress());
    assert.equal(selector.input().props.value, "garden/pump");
    await selector.act(() => {
        selector.find("Create topic").props.onPress();
        selector.find("Create topic").props.onPress();
    });
    assert.deepEqual(selector.writes, [
        ["v1/devices/datapoints", { homeId: "home-a", topic: "garden/pump" }],
    ]);
    assert.deepEqual(selector.selected, [{ id: "created", topic: "garden/pump", deviceId: null }]);
    assert.equal(selector.closed(), 1);
});

test("a search with results is not offered as a new topic", async () => {
    const selector = await openSelector();
    await selector.act(() => selector.input().props.setValue("kitchen"));
    await selector.act(() => selector.find("New topic").props.onPress());
    assert.equal(selector.input().props.value, "");
});

test("a known topic is chosen without a request unless another device uses it", async () => {
    const selector = await openSelector();
    await openCreate(selector, "heating/mode");
    await selector.act(() => selector.find("Create topic").props.onPress());
    assert.match(selector.input().props.error, /Another device/);
    await selector.act(() => selector.input().props.setValue("kitchen/fridge"));
    await selector.act(() => selector.find("Create topic").props.onPress());
    assert.deepEqual(selector.selected, [point("kitchen/fridge")]);
    assert.equal(selector.writes.length, 0);
});

test("a rejected creation keeps the draft and names the cause", async () => {
    for (const [statusCode, text] of [
        [409, /topic limit/],
        [404, /no data source/],
        [403, /permission/],
        [500, /Couldn't create/],
    ]) {
        const selector = await openSelector({
            post: async () => ({ isSuccess: false, statusCode, response: null }),
        });
        await openCreate(selector, "garden/pump");
        await selector.act(() => selector.find("Create topic").props.onPress());
        assert.match(JSON.stringify(selector.sheet().props.renderOptions(() => true)), text);
        assert.equal(selector.input().props.value, "garden/pump");
        assert.equal(selector.selected.length, 0);
    }
});

test("Back returns from the new topic to the list, then closes the sheet", async () => {
    const selector = await openSelector();
    await openCreate(selector, "garden/pump");
    let handled;
    await selector.act(() => (handled = selector.sheet().props.onBack()));
    assert.equal(handled, true);
    assert.ok(selector.list());
    assert.equal(selector.sheet().props.onBack(), false);
});
