import assert from "node:assert/strict";
import test from "node:test";
import { mountNativeComponent } from "./nativeComponentHarness.mjs";

const access = {
    Display: { acts: false, manages: false, owns: false },
    Action: { acts: true, manages: false, owns: false },
    Manage: { acts: true, manages: true, owns: false },
    Owner: { acts: true, manages: true, owns: true },
};

test("device access comes from the device for each kind of access, never from the home", () => {
    const read = (devices, deviceId) =>
        mountNativeComponent("src/hooks/useDevicePermissions.ts", {
            exportName: "useDevicePermissions",
            props: deviceId,
            modules: {
                "@/contexts/custom/DeviceListProvider": {
                    useDeviceList: () => ({ devices, loading: true }),
                },
            },
        }).output();
    for (const [kind, permissions] of Object.entries(access)) {
        const devices = [{ id: "a", permissions }];
        assert.deepEqual({ ...read(devices, "a") }, { ...permissions, loading: false }, kind);
        assert.deepEqual({ ...read(devices, "b") }, { ...access.Display, loading: true }, kind);
    }
});

const person = (friendEmail, sharingType, sharingId = null) => ({
    sharingId,
    friendEmail,
    sharingType,
});

function mountSharing(overrides = {}) {
    const state = {
        people: [person("jack@example.com", "Action"), person("eva@example.com", "Manage", "s-1")],
        write: async () => ({ isSuccess: true }),
        ...overrides,
    };
    const requests = [];
    const component = mountNativeComponent("src/components/device/settings/DeviceSharingPane.tsx", {
        props: { deviceId: "device-a" },
        modules: {
            "@/components/common/BottomSheetSelect": "BottomSheetSelect",
            "@/contexts/HttpClientProvider": {
                useHttpClient: () => ({
                    get: async (path) => {
                        requests.push(path);
                        return state.people
                            ? {
                                  isSuccess: true,
                                  response: { json: async () => ({ items: state.people }) },
                              }
                            : { isSuccess: false, statusCode: 500 };
                    },
                    put: async (...args) => {
                        requests.push(JSON.parse(JSON.stringify(args)));
                        return state.write();
                    },
                    delete: async (path) => {
                        requests.push(`DELETE ${path}`);
                        return state.write();
                    },
                }),
            },
        },
    });
    component.flushEffects();
    const fields = () => component.elements().filter((node) => node.type === "BottomSheetSelect");
    return {
        state,
        requests,
        text: () => component.text(),
        fields,
        async settle() {
            await new Promise((resolve) => setImmediate(resolve));
            component.render();
        },
        choose(index, label) {
            const { options } = fields()[index].props;
            options.find((option) => option.label === label).onPress();
        },
        retry: () =>
            component
                .elements()
                .find((node) => node.type === "Button" && node.props.name === "Retry")
                .props.onPress(),
    };
}

test("sharing lists people with their access and where it comes from", async () => {
    const sharing = mountSharing();
    await sharing.settle();
    assert.deepEqual(
        sharing.fields().map(({ props }) => [props.title, props.value]),
        [
            ["jack@example.com", "Can control (from home)"],
            ["eva@example.com", "Can manage"],
        ],
    );
    const selected = (index) => {
        const { options } = sharing.fields()[index].props;
        return options
            .filter((option) => option.selected)
            .map((option) => option.label)
            .join();
    };
    assert.equal(selected(0), "Same as home");
    assert.equal(selected(1), "Can manage");
});

test("the owner sets, changes and removes the access of a person to one device", async () => {
    const sharing = mountSharing();
    await sharing.settle();
    sharing.choose(0, "View only");
    sharing.choose(1, "View only");
    await sharing.settle();
    await sharing.settle();
    const read = "v1/devices/sharings?deviceId=device-a";
    const body = {
        deviceId: "device-a",
        sharingType: "Display",
        friendEmail: "jack@example.com",
    };
    assert.deepEqual(
        sharing.requests,
        [read, ["v1/devices/sharings", body], read],
        "one change at a time",
    );
    sharing.choose(1, "Same as home");
    await sharing.settle();
    await sharing.settle();
    assert.equal(sharing.requests.at(-2), "DELETE v1/devices/sharings/s-1");

    const count = sharing.requests.length;
    sharing.choose(0, "Same as home");
    sharing.choose(1, "Can manage");
    await sharing.settle();
    assert.equal(sharing.requests.length, count, "the current access is not sent again");
});

test("sharing keeps failures beside the person and recovers a failed read", async () => {
    const sharing = mountSharing({ people: undefined });
    await sharing.settle();
    assert.match(sharing.text(), /Couldn't load access to this device/);
    sharing.state.people = [person("jack@example.com", "Action")];
    sharing.retry();
    await sharing.settle();
    await sharing.settle();
    sharing.state.write = async () => ({ isSuccess: false, statusCode: 400 });
    sharing.choose(0, "Can manage");
    await sharing.settle();
    await sharing.settle();
    assert.match(sharing.text(), /Couldn't change the access/);
    assert.equal(sharing.fields()[0].props.value, "Can control (from home)");

    const empty = mountSharing({ people: [] });
    await empty.settle();
    assert.match(empty.text(), /Nobody else has access to this home/);
    const invalid = mountSharing({ people: [{ friendEmail: 1 }] });
    await invalid.settle();
    assert.match(invalid.text(), /Couldn't load access to this device/);
});

test("a changed access reloads the devices", () => {
    let onUpdate;
    let refreshes = 0;
    mountNativeComponent("src/contexts/domain/LiveUpdateProvider.tsx", {
        exportName: "LiveUpdateProvider",
        modules: {
            "../SignalRProvider": {
                useSignalR: () => ({
                    data: {
                        connection: {
                            off() {},
                            invoke() {},
                            on: (name, callback) => name === "Update" && (onUpdate = callback),
                        },
                    },
                }),
            },
            "./HomeProvider": { useHomes: () => ({ current: { id: "home-a" } }) },
            "../custom/DeviceProvider": { useDevice: () => ({}) },
            "../custom/AutomationListProvider": { useAutomationList: () => ({}) },
            "../custom/DeviceListProvider": {
                useDeviceList: () => ({ refresh: async () => refreshes++ }),
            },
        },
    }).flushEffects();
    onUpdate("devicePermissionsUpdate", { deviceId: "device-a" });
    assert.equal(refreshes, 1);
});
