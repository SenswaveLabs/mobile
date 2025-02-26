import React, {
    createContext,
    useState,
    useEffect,
    useContext,
    PropsWithChildren,
    FC,
} from "react";
import { useHttpClient } from "../HttpClientProvider";
import { useHomes } from "../domain/HomeProvider";
import { ListResponse } from "@/utils/httpClient";

interface DeviceTile {
    type: string;
    value: any;
}

interface Device {
    id: string;
    roomId?: string;
    icon: string;
    name: string;
    tile: DeviceTile;
    display: any;
    createdAtUtc: string;
    updatedAtUtc: string;
}

interface DevicesContextProps {
    loading: boolean;
    devices: Device[];
    filteredDevices: Device[];
    filter: string;

    refresh(): Promise<void>;
    setFilter(roomId: string): void;
    updateDeviceOperation(device: Device): void;
}

const DeviceListContext = createContext<DevicesContextProps>({
    loading: false,
    devices: [],
    filteredDevices: [],
    filter: "",

    refresh: async () => {
        console.log("refresh not implemented.");
    },
    setFilter: (roomId: string) => {
        console.log("setFilter not implemented.");
    },
    updateDeviceOperation: (device: Device) => {
        console.log("updateDeviceOperation not implemented.");
    },
});

export const useDeviceList = () => useContext(DeviceListContext);

const DeviceListProvider: FC<PropsWithChildren> = ({ children }) => {
    const homes = useHomes();
    const httpClient = useHttpClient();
    const [filter, setFilter] = useState<string>("all");
    const [devices, setDevices] = useState<Device[]>([]);
    const [filteredDevices, setFilteredDevices] = useState<Device[]>([]);
    const [loading, setLoading] = useState<boolean>(true);

    const refresh = async () => {
        setLoading(true);
        setDevices([]);
        setFilteredDevices([]);

        const result = await httpClient.get("v1/devices/display");

        if (result.isSuccess) {
            const data = (await result.response!.json()) as ListResponse<Device>;
            setDevices(data.items);
            setFilterFunc(filter);
            console.info("[DeviceListProvider] Successfully fetched devices.");
        } else {
            console.error(
                "[DeviceListProvider] Failed to fetch devices. Status code: ",
                result.statusCode,
            );
        }

        setLoading(false);
    };

    const setFilterFunc = (roomId: string) => {
        if (roomId === "all" || roomId === "") {
            setFilter(roomId);
            setFilteredDevices(devices);
            return;
        }

        setFilter(roomId);
        const filtered = devices.filter((device) => device.roomId === roomId);
        setFilteredDevices(filtered);
    };

    const updateDeviceOperation = async (device: Device) => {
        const newDevices = devices.map((d) => {
            if (d.id === device.id) {
                return device;
            }
            return d;
        });

        setDevices(newDevices);
        setFilterFunc(filter);
    };

    useEffect(() => {
        const getDevices = async () => {
            if (!homes.current?.id) {
                console.debug("[DeviceListProvider] No home selected.");
                return;
            }

            setLoading(true);
            setFilter("all");

            const result = await httpClient.get("v1/devices/display?homeId=" + homes.current?.id);

            if (result.isSuccess) {
                const data = (await result.response!.json()) as ListResponse<Device>;

                setDevices(data.items);
                setFilteredDevices(data.items);

                console.info("[DeviceListProvider] Successfully fetched devices.");
            } else {
                console.error(
                    "[DeviceListProvider] Failed to fetch devices. Status code: ",
                    result.statusCode,
                );
            }

            setLoading(false);
        };

        getDevices();

        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [homes.current?.id]);

    console.log("[DeviceListProvider] Initialized.");

    return (
        <DeviceListContext.Provider
            value={{
                devices,
                filteredDevices,
                filter,
                loading,
                refresh,
                setFilter: setFilterFunc,
                updateDeviceOperation,
            }}>
            {children}
        </DeviceListContext.Provider>
    );
};

export { DeviceListProvider, DeviceListContext, Device };
