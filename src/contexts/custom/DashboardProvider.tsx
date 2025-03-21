import React, {
    createContext,
    useEffect,
    useContext,
    PropsWithChildren,
    FC,
    useState,
} from "react";
import { useHttpClient } from "../HttpClientProvider";
import { ListResponse } from "@/utils/httpClient";
import { useToast } from "../ToastProvider";

export type ListDashboardDto = {
    id: string;
    name: string;
    icon: string;
    type: string;
};

type DashhoardDto = {
    type: "grid";
    configuration: any;
};

interface DashboardContextProps {
    loading: boolean;
    deviceId: string;
    dashboards: ListDashboardDto[];
    currentDashboard?: DashhoardDto;
    currentDashboardId: string;
    setDeviceId: (id: string) => void;
    setCurrentDashboard: (id: string) => void;
}

const DashboardContext = createContext<DashboardContextProps>({
    loading: false,
    deviceId: "",
    dashboards: [],
    currentDashboardId: "",
    currentDashboard: undefined,
    setDeviceId: (id: string) => {},
    setCurrentDashboard: (id: string) => {},
});

export const useDashboards = () => useContext(DashboardContext);

const DashboardProvider: FC<PropsWithChildren> = ({ children }) => {
    const httpClient = useHttpClient();
    const toast = useToast();
    const [loading, setLoading] = useState(true);
    const [deviceId, setDeviceId] = useState("");
    const [dashboards, setDashboards] = useState<ListDashboardDto[]>([]);
    const [currentDashboardId, setCurrentDashboardId] = useState("");
    const [currentDashboard, setCurrentDashboard] = useState<DashhoardDto | undefined>(undefined);

    const setDeviceIdHandler = (id: string) => {
        setDeviceId(id);
    };

    const getDashboardDetails = async (id: string) => {
        setLoading(true);

        const result = await httpClient.get(`v1/devices/dashboards/${id}/display`);

        if (result.isSuccess) {
            const content = (await result.response!.json()) as DashhoardDto;
            setCurrentDashboard(content);
            console.info("[DashboardProvider] Fetched dashboard details.");
        } else {
            console.error("[DashboardProvider] Failed to fetch dashboard details.");
        }

        setLoading(false);
    };

    const setCurrentDashboardIdHandler = (id: string) => {
        setCurrentDashboardId(id);
        getDashboardDetails(id);
    };

    useEffect(() => {
        if (deviceId === "") {
            console.info("[DashboardProvider] Device Id is empty.");
            return;
        }

        const getDashboards = async () => {
            setLoading(true);
            const result = await httpClient.get(
                `v1/devices/dashboards/display?deviceId=${deviceId}`,
            );

            if (result.isSuccess) {
                const content = (await result.response!.json()) as ListResponse<ListDashboardDto>;
                setDashboards(content.items);
                setCurrentDashboardId(content.items[0].id);
                getDashboardDetails(content.items[0].id);
                console.info("[DashboardProvider] Fetched dashboards for device.");
            } else if (result.statusCode === 404) {
                setDashboards([]);
                setCurrentDashboardId("");
                console.info("[DashboardProvider] No dashboards found for device.");
            } else {
                toast.error("Failed to fetch dashboards for device.");
                setDashboards([]);
                setCurrentDashboardId("");
                console.error("[DashboardProvider] Failed to fetch dashboards for device.");
            }
            setLoading(false);
        };

        getDashboards();

        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [deviceId]);

    console.info("[DashboardProvider] Initialized.");

    return (
        <DashboardContext.Provider
            value={{
                loading,
                dashboards,
                currentDashboard,
                currentDashboardId,
                setCurrentDashboard: setCurrentDashboardIdHandler,
                deviceId,
                setDeviceId: setDeviceIdHandler,
            }}>
            {children}
        </DashboardContext.Provider>
    );
};

export { DashboardProvider };
