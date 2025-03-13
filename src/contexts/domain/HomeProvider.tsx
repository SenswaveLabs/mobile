import React, { createContext, useState, useContext, ReactNode, FC, useEffect } from "react";
import { useHttpClient } from "../HttpClientProvider";

export interface Room {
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
    setCurrent: (homeId: string) => Promise<boolean>;
}

const HomesContext = createContext<HomesContextProps>({
    current: undefined,
    setCurrent: async () => {
        console.error("[HomesContext] Not initialized.");
        return false;
    },
});

export const useHomes = (): HomesContextProps => useContext(HomesContext);

export const HomeProvider: FC<{ children: ReactNode }> = ({ children }) => {
    const httpClient = useHttpClient();
    const [currentHome, setCurrentHome] = useState<Home | undefined>(undefined);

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

    useEffect(() => {
        const initializeCurrentHome = async () => {
            //TODO: Get localization if allowed

            const response = await httpClient.get("v1/homes/current");

            if (response.isSuccess) {
                const data = await response.response!.json();
                const currentHome = data as Home;

                setCurrentHome(currentHome);

                console.info("[HomesProvider] Current home loaded.");
            } else {
                console.error("[HomesProvider] Failed to load current home.");
                //TODO: Critical error handling
            }
        };

        initializeCurrentHome();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    return (
        <HomesContext.Provider value={{ current: currentHome, setCurrent }}>
            {children}
        </HomesContext.Provider>
    );
};
