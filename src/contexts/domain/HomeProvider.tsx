import React, {
    createContext,
    useState,
    useContext,
    ReactNode,
    FC,
    useEffect,
    useRef,
} from "react";
import { useHttpClient } from "../HttpClientProvider";
import { Home, Room } from "@/types/HomeTypes";
import { ListResponse } from "@/utils/httpClient";
import { getCurrentLocation } from "@/utils/location";
import { CHECKING_STATE, UNAVAILABLE_STATE } from "@/utils/dataSourceStatus";

// The backend waits up to 25 s for the worker that knows the state.
const SOURCE_STATE_TIMEOUT_MS = 30000;

interface InitializeHomeOptions {
    silent?: boolean;
    removedHomeId?: string;
}

interface RefreshRoomsOptions {
    silent?: boolean;
}

export interface RefreshCurrentHomeOptions {
    homeId?: string;
    background?: boolean;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
    !!value && typeof value === "object" && !Array.isArray(value);

/** Reads GET v2/homes/{id}. The state of the data source is not in it and starts as checking. */
const toHome = (value: unknown, homeId: string): Home | undefined => {
    if (
        !isRecord(value) ||
        value.id !== homeId ||
        typeof value.name !== "string" ||
        typeof value.icon !== "string" ||
        !isRecord(value.permissions) ||
        typeof value.permissions.owns !== "boolean" ||
        typeof value.permissions.manages !== "boolean" ||
        !Array.isArray(value.rooms) ||
        !value.rooms.every(
            (room) =>
                isRecord(room) && typeof room.id === "string" && typeof room.name === "string",
        )
    )
        return undefined;

    const { dataSources, location } = value;
    if (
        !Array.isArray(dataSources) ||
        !dataSources.every(
            (source) =>
                isRecord(source) &&
                typeof source.id === "string" &&
                typeof source.name === "string",
        )
    )
        return undefined;

    if (
        location !== undefined &&
        location !== null &&
        (!isRecord(location) ||
            !Number.isFinite(location.latitude) ||
            !Number.isFinite(location.longitude))
    )
        return undefined;

    // The API returns a list, but a home has at most one data source today.
    const dataSource: { id: string; name: string } | undefined = dataSources[0];
    return {
        id: homeId,
        name: value.name,
        icon: value.icon,
        isOwner: value.permissions.owns,
        canManage: value.permissions.manages,
        dataSource: (dataSource
            ? { id: dataSource.id, name: dataSource.name, state: CHECKING_STATE }
            : null) as Home["dataSource"],
        location: location as unknown as Home["location"],
        rooms: value.rooms as Room[],
    };
};

interface HomesContextProps {
    loading: boolean;
    error: string;
    current: Home | undefined;
    setCurrent: (homeId: string) => Promise<boolean>;
    refreshCurrent: (options?: RefreshCurrentHomeOptions) => Promise<boolean>;
    refreshRooms: (options?: RefreshRoomsOptions) => Promise<boolean>;
    initializeCurrentHome: (options?: InitializeHomeOptions) => Promise<boolean>;
    updateHomeDataSourceState: (dataSourceId: string, state: string) => Promise<void>;
}

const HomesContext = createContext<HomesContextProps>({
    loading: true,
    error: "",
    current: undefined,
    setCurrent: async () => {
        console.error("[HomesContext] Not initialized.");
        return false;
    },
    refreshRooms: async () => {
        console.error("[HomesContext] Not initialized.");
        return false;
    },
    initializeCurrentHome: async () => {
        console.error("[HomesContext] Not initialized.");
        return false;
    },
    refreshCurrent: async () => {
        console.error("[HomesContext] Not initialized.");
        return false;
    },
    updateHomeDataSourceState: async () => {
        console.error("[HomesContext] Not initialized.");
    },
});

export const useHomes = (): HomesContextProps => useContext(HomesContext);

export const HomeProvider: FC<{ children: ReactNode }> = ({ children }) => {
    const httpClient = useHttpClient();
    const [loading, setLoading] = useState<boolean>(true);
    const [currentHome, setCurrentHome] = useState<Home | undefined>(undefined);
    const currentHomeRef = useRef(currentHome);
    currentHomeRef.current = currentHome;
    const roomsRequest = useRef(0);
    const homeRequest = useRef(0);
    const [error, setError] = useState("");

    const sourceRequest = useRef(0);
    const liveStateVersion = useRef(0);

    const loadDataSourceState = async (homeId: string, sourceId: string) => {
        const requestId = ++sourceRequest.current;
        const startedAt = liveStateVersion.current;
        let state: string | undefined;
        try {
            const response = await httpClient.get(`v1/homes/${homeId}/datasources`, {
                timeoutMs: SOURCE_STATE_TIMEOUT_MS,
            });
            if (response.isSuccess && response.response) {
                const body: unknown = await response.response.json();
                const sources: unknown[] =
                    isRecord(body) && Array.isArray(body.dataSources) ? body.dataSources : [];
                const read = sources.find(
                    (source) => isRecord(source) && source.id === sourceId,
                ) as Record<string, unknown> | undefined;
                if (typeof read?.state === "string") state = read.state;
            }
        } catch {
            console.error("[HomesProvider] Failed to read the data source state.");
        }

        const current = currentHomeRef.current;
        const source = current?.dataSource;
        if (
            requestId !== sourceRequest.current ||
            liveStateVersion.current !== startedAt ||
            current?.id !== homeId ||
            source?.id !== sourceId
        )
            return;

        // A failed refresh keeps the known state; a failed first read has none.
        if (state === undefined && source.state === CHECKING_STATE) state = UNAVAILABLE_STATE;
        if (state === undefined || state === source.state) return;
        const updated = { ...current, dataSource: { ...source, state } };
        currentHomeRef.current = updated;
        setCurrentHome(updated);
    };

    const acceptHome = (home: Home) => {
        const known = currentHomeRef.current;
        const source = home.dataSource;
        const accepted =
            source && known?.id === home.id && known.dataSource?.id === source.id
                ? { ...home, dataSource: { ...source, state: known.dataSource.state } }
                : home;
        currentHomeRef.current = accepted;
        setCurrentHome(accepted);
        if (source) void loadDataSourceState(home.id, source.id);
    };

    const setCurrent = async (homeId: string) => {
        try {
            const response = await httpClient.get(`v2/homes/${homeId}`);
            const home =
                response.isSuccess && response.response
                    ? toHome(await response.response.json(), homeId)
                    : undefined;
            if (home) {
                acceptHome(home);
                setError("");
                console.info("[HomesProvider] Current home loaded.");
                return true;
            }
        } catch {
            // Reported below as a failed read.
        }
        console.error("[HomesProvider] Failed to set current home.");
        return false;
    };

    const refreshRooms = async (_options: RefreshRoomsOptions = {}) => {
        console.info("[HomesProvider] Triggering rooms refresh.");

        const homeId = currentHome?.id;
        if (!homeId) {
            console.debug("[Rooms View] No home selected.");
            return false;
        }

        const requestId = ++roomsRequest.current;
        try {
            const result = await httpClient.get(`v1/homes/${homeId}/rooms/display`);
            if (!result.isSuccess || !result.response) return false;
            const rooms = ((await result.response.json()) as ListResponse<Room>).items || [];
            if (requestId !== roomsRequest.current) return false;
            const current = currentHomeRef.current;
            if (current?.id !== homeId) return false;
            const updated = { ...current, rooms };
            currentHomeRef.current = updated;
            setCurrentHome(updated);
            return true;
        } catch {
            return false;
        }
    };

    const initializeCurrentHome = async ({ removedHomeId }: InitializeHomeOptions = {}) => {
        const selectedHome = currentHomeRef.current;
        if (removedHomeId && selectedHome && selectedHome.id !== removedHomeId) return true;
        const requestId = ++homeRequest.current;
        setLoading(true);
        setError("");
        if (removedHomeId && currentHomeRef.current?.id === removedHomeId) {
            currentHomeRef.current = undefined;
            setCurrentHome(undefined);
        }
        const startingHomeId = currentHomeRef.current?.id;
        const isCurrent = () =>
            requestId === homeRequest.current && currentHomeRef.current?.id === startingHomeId;
        try {
            let path = "";
            const currentLocation = await getCurrentLocation();
            if (!isCurrent()) return false;
            if (currentLocation) {
                const { latitude, longitude } = currentLocation;
                path = `?latitude=${latitude}&longitude=${longitude}`;
            }
            const response = await httpClient.get(`v1/homes/current${path}`);
            if (!isCurrent()) return false;
            if (response.statusCode === 404) {
                currentHomeRef.current = undefined;
                setCurrentHome(undefined);
                return false;
            }
            if (!response.isSuccess || !response.response) throw new Error("Home read failed");
            const selection: unknown = await response.response.json();
            if (!isCurrent()) return false;
            if (!isRecord(selection) || typeof selection.id !== "string" || !selection.id)
                throw new Error("Invalid current home response");
            const homeResponse = await httpClient.get(`v2/homes/${selection.id}`);
            if (!isCurrent()) return false;
            if (!homeResponse.isSuccess || !homeResponse.response)
                throw new Error("Home read failed");
            const home = toHome(await homeResponse.response.json(), selection.id);
            if (!isCurrent()) return false;
            if (!home || home.id === removedHomeId) throw new Error("Invalid home response");
            acceptHome(home);
            return true;
        } catch {
            if (isCurrent()) setError("Couldn't load your home. Please try again.");
            return false;
        } finally {
            if (requestId === homeRequest.current) setLoading(false);
        }
    };

    const refreshCurrent = async ({
        homeId: requestedHomeId,
        background = false,
    }: RefreshCurrentHomeOptions = {}) => {
        if (!background) setLoading(true);
        const homeId = requestedHomeId ?? currentHomeRef.current?.id;
        try {
            if (!homeId || currentHomeRef.current?.id !== homeId) return false;
            const response = await httpClient.get(`v2/homes/${homeId}`);
            if (!response.isSuccess || !response.response) return false;
            const home = toHome(await response.response.json(), homeId);
            if (!home || currentHomeRef.current?.id !== homeId) return false;
            acceptHome(home);
            setError("");
            console.info("[HomesProvider] Current home loaded.");
            return true;
        } catch {
            console.error("[HomesProvider] Failed to set current home.");
            return false;
        } finally {
            if (!background) setLoading(false);
        }
    };

    const updateHomeDataSourceState = async (dataSourceId: string, state: string) => {
        const current = currentHomeRef.current;
        if (current?.dataSource?.id === dataSourceId) {
            liveStateVersion.current += 1;
            const updated = {
                ...current,
                dataSource: {
                    ...current.dataSource,
                    state: state,
                },
            };
            currentHomeRef.current = updated;
            setCurrentHome(updated);
            console.info(
                "[HomesProvider] Home data source state updated. DataSource:" +
                    dataSourceId +
                    " New state: " +
                    state,
            );
        } else {
            console.info(
                "[HomesProvider] Data source ID does not match current home's data source. No update performed. Current: " +
                    current?.dataSource?.id +
                    ", Given: " +
                    dataSourceId,
            );
        }
    };

    useEffect(() => {
        initializeCurrentHome();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    return (
        <HomesContext.Provider
            value={{
                loading: loading,
                error,
                current: currentHome,
                setCurrent,
                refreshRooms,
                initializeCurrentHome,
                refreshCurrent,
                updateHomeDataSourceState,
            }}>
            {children}
        </HomesContext.Provider>
    );
};
