import React, { createContext, useState, useContext, ReactNode, FC, useEffect } from "react";
import { useHttpClient } from "../HttpClientProvider";
import * as ExpoLocation from "expo-location";

export interface Room {
    //TODO: A bit invalid names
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
    rooms: Room[];
}

interface HomesContextProps {
    current: Home | undefined;
    refreshRoomsTrigger: boolean;
    setCurrent: (homeId: string) => Promise<boolean>;
    triggerRefreshRooms: () => void;
}

const HomesContext = createContext<HomesContextProps>({
    current: undefined,
    refreshRoomsTrigger: false,
    setCurrent: async () => {
        console.error("[HomesContext] Not initialized.");
        return false;
    },
    triggerRefreshRooms: () => {
        console.error("[HomesContext] Not initialized.");
    },
});

export const useHomes = (): HomesContextProps => useContext(HomesContext);

export const HomeProvider: FC<{ children: ReactNode }> = ({ children }) => {
    const httpClient = useHttpClient();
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

    useEffect(() => {
        const initializeCurrentHome = async () => {
            let path = "";
            const currentLocation = await getCurrentLocation();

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
                    return true;
                } else {
                    console.error("[HomesProvider] Failed to set current home.");
                    return false;
                }
            } else {
                console.error("[HomesProvider] Failed to load current home. Logging out.");
            }
        };

        initializeCurrentHome();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    return (
        <HomesContext.Provider
            value={{
                current: currentHome,
                refreshRoomsTrigger: toogleRefreshRooms,
                setCurrent,
                triggerRefreshRooms,
            }}>
            {children}
        </HomesContext.Provider>
    );
};
