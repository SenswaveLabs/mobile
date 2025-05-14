import React, { createContext, useState, useContext, ReactNode, FC, useEffect } from "react";
import { useHttpClient } from "../HttpClientProvider";
import * as ExpoLocation from "expo-location";
import { useToast } from "../ToastProvider";

export interface Room {
    roomId?: string | undefined;
    roomName?: string | undefined;

    id: string;
    name: string;
}

export interface Location {
    latitude: number;
    longitude: number;
}

export interface Home {
    id: string;
    dataSourceId: string;
    name: string;
    icon: string;
    isOwner: boolean;

    location: Location;
}

interface HomesContextProps {
    loading: boolean;
    current: Home | undefined;
    refreshRoomsTrigger: boolean;
    setCurrent: (homeId: string) => Promise<boolean>;
    refreshCurrent: () => Promise<void>;
    triggerRefreshRooms: () => void;
    initializeCurrentHome: () => Promise<boolean>;
}

const HomesContext = createContext<HomesContextProps>({
    loading: true,
    current: undefined,
    refreshRoomsTrigger: false,
    setCurrent: async () => {
        console.error("[HomesContext] Not initialized.");
        return false;
    },
    triggerRefreshRooms: () => {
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
    const [toogleRefreshRooms, setToogleRefreshRooms] = useState<boolean>(false);

    const setCurrent = async (homeId: string) => {
        const response = await httpClient.get(`v1/homes/${homeId}`);

        if (response.isSuccess) {
            const data = await response.response!.json();
            const home = data as Home;
            setCurrentHome(home);
            return true;
        } else {
            console.error("[HomesProvider] Failed to set current home.");
            return false;
        }
    };

    const triggerRefreshRooms = () => {
        console.info("[HomesProvider] Triggering rooms refresh.");
        setToogleRefreshRooms(!toogleRefreshRooms);
    };

    const getCurrentLocation = async (): Promise<ExpoLocation.LocationObjectCoords | null> => {
        try {
            const { status } = await ExpoLocation.requestForegroundPermissionsAsync();

            if (status !== "granted") {
                return null;
            }

            const timeoutPromise = new Promise<null>((resolve) =>
                setTimeout(() => resolve(null), 6000),
            );

            const locationPromise = ExpoLocation.getCurrentPositionAsync({}).then(
                ({ coords }) => coords,
            );

            return await Promise.race([locationPromise, timeoutPromise]);
        } catch (err) {
            console.error(`[HomesProvider] Failed to get current location. ${err}`);
            return null;
        }
    };

    const initializeCurrentHome = async () => {
        let path = "";
        const currentLocation = await getCurrentLocation();
        setLoading(true);

        if (currentLocation) {
            const { latitude, longitude } = currentLocation;
            path = `?latitude=${latitude}&longitude=${longitude}`;
        }

        const response = await httpClient.get(`v1/homes/current${path}`);

        if (response.isSuccess) {
            const data = await response.response!.json();
            const currentHome = data as Home;

            const response2 = await httpClient.get(`v1/homes/${currentHome.id}`);

            if (response2.isSuccess) {
                const data = await response2.response!.json();
                const home = data as Home;
                setCurrentHome(home);
                console.info("[HomesProvider] Current home loaded.");
                setLoading(false);
                return true;
            } else {
                console.error("[HomesProvider] Failed to set current home.");
                setLoading(false);
                return false;
            }
        } else if (response.statusCode === 404) {
            toast.info("Create your first home!");
            console.info("[HomesProvider] Homes not found.");
            setCurrentHome(undefined);
            setLoading(false);
            return false;
        } else {
            console.error("[HomesProvider] Failed to load current home. Logging out.");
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
                refreshRoomsTrigger: toogleRefreshRooms,
                setCurrent,
                triggerRefreshRooms,
                initializeCurrentHome,
                refreshCurrent,
            }}>
            {children}
        </HomesContext.Provider>
    );
};
