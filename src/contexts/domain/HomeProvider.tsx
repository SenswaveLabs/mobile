import React, { createContext, useState, useContext, ReactNode, FC, useEffect } from "react";
import { useHttpClient } from "../HttpClientProvider";
import * as ExpoLocation from "expo-location";
import { useToast } from "../ToastProvider";
import { Home, Room } from "@/types/HomeTypes";
import { ListResponse } from "@/utils/httpClient";

interface HomesContextProps {
    loading: boolean;
    current: Home | undefined;
    setCurrent: (homeId: string) => Promise<boolean>;
    refreshCurrent: () => Promise<void>;
    refreshRooms: () => Promise<void>;
    initializeCurrentHome: () => Promise<boolean>;
}

const HomesContext = createContext<HomesContextProps>({
    loading: true,
    current: undefined,
    setCurrent: async () => {
        console.error("[HomesContext] Not initialized.");
        return false;
    },
    refreshRooms: async () => {
        console.error("[HomesContext] Not initialized.");
    },
    initializeCurrentHome: async () => {
        console.error("[HomesContext] Not initialized.");
        return false;
    },
    refreshCurrent: async () => {
        console.error("[HomesContext] Not initialized.");
    },
});

export const useHomes = (): HomesContextProps => useContext(HomesContext);

export const HomeProvider: FC<{ children: ReactNode }> = ({ children }) => {
    const toast = useToast();
    const httpClient = useHttpClient();
    const [loading, setLoading] = useState<boolean>(true);
    const [currentHome, setCurrentHome] = useState<Home | undefined>(undefined);

    const setCurrent = async (homeId: string) => {
        const response = await httpClient.get(`v1/homes/${homeId}`);

        if (response.isSuccess) {
            const data = await response.response!.json();
            const home = data as Home;
            setCurrentHome(home);
            console.info("[HomesProvider] Current home loaded.");
            return true;
        } else {
            console.error("[HomesProvider] Failed to set current home.");
            return false;
        }
    };

    const refreshRooms = async () => {
        console.info("[HomesProvider] Triggering rooms refresh.");

        if (!currentHome?.id) {
            console.debug("[Rooms View] No home selected.");
            return;
        }

        const result = await httpClient.get(`v1/homes/${currentHome?.id}/rooms/display`);

        if (result.isSuccess) {
            const rooms = (await result.response!.json()) as ListResponse<Room>;

            setCurrentHome((prev) => ({
                ...prev!,
                rooms: rooms.items || [],
            }));

            console.debug("[Rooms View] Rooms refreshed.");
        } else if (result.statusCode === 404) {
            console.debug("[Rooms View] No rooms found.");
            setCurrentHome((prev) => ({
                ...prev!,
                rooms: [],
            }));
        } else {
            const errorBody = await result.response!.text();
            toast.error("Failed to refresh rooms.");
            console.error(
                "[Rooms View] Failed to get rooms. Status code: ",
                result.statusCode + "Error body: " + errorBody,
            );
        }
    };

    const getCurrentLocation = async (): Promise<ExpoLocation.LocationObjectCoords | null> => {
    const overallTimeout = 2000;

    const timeoutPromise = new Promise<null>((resolve) =>
        setTimeout(() => resolve(null), overallTimeout)
    );

    const locationTask = (async () => {
        try {
        const { status } = await ExpoLocation.requestForegroundPermissionsAsync();

        if (status !== "granted") {
            console.warn("[Location] Permission not granted.");
            return null;
        }

        const { coords } = await ExpoLocation.getCurrentPositionAsync({
            accuracy: ExpoLocation.Accuracy.Balanced,
        });

        return coords;
        } catch (err) {
        console.error(`[Location] Failed to get current location: ${err}`);
        return null;
        }
    })();

    return Promise.race([locationTask, timeoutPromise]);
    };

    const initializeCurrentHome = async () => {
        let path = "";
        console.warn("getting lock")
        const currentLocation = await getCurrentLocation();
        console.warn("getting lock")
        setLoading(true);

        if (currentLocation) {
            const { latitude, longitude } = currentLocation;
            path = `?latitude=${latitude}&longitude=${longitude}`;
        }

        const response = await httpClient.get(`v1/homes/current${path}`);

        if (response.statusCode === 404) {
            toast.info("Create your first home!");
            console.info("[HomesProvider] Homes not found.");
            setCurrentHome(undefined);
            setLoading(false);
            return false;
        } else if (response.statusCode >= 300) {
            toast.error("Failed to determinate current home.");
            console.error("[HomesProvider] Failed to load current home.");
            setLoading(false);
            return false;
        }

        const data = await response.response!.json();
        const currentHome = data as Home;

        const homeResponse = await httpClient.get(`v1/homes/${currentHome.id}`);

        if (homeResponse.isSuccess) {
            const data = await homeResponse.response!.json();
            const home = data as Home;
            setCurrentHome(home);
            console.info("[HomesProvider] Current home loaded.");
            setLoading(false);
            return true;
        } else {
            toast.error("Failed to load current home.");
            console.error("[HomesProvider] Failed to set current home.");
            setLoading(false);
            return false;
        }
    };

    const refreshCurrent = async () => {
        setLoading(true);

        const response2 = await httpClient.get(`v1/homes/${currentHome?.id}`);

        if (response2.isSuccess) {
            const data = await response2.response!.json();
            const home = data as Home;
            setCurrentHome(home);
            console.info("[HomesProvider] Current home loaded.");
            setLoading(false);
        } else {
            console.error("[HomesProvider] Failed to set current home.");
            setLoading(false);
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
                current: currentHome,
                setCurrent,
                refreshRooms,
                initializeCurrentHome,
                refreshCurrent,
            }}>
            {children}
        </HomesContext.Provider>
    );
};
