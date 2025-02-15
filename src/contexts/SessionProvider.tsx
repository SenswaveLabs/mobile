import React, { useState } from "react";
import * as SecureStore from "expo-secure-store";
import { useRouter } from "expo-router";
import { createContext, useContext, useEffect } from "react";

const RememberMeName = "rememberMe";
const RefreshTokenName = "refreshToken";
//const AccessTokenName = "accessToken";

type Session = {
    loading: boolean;
    authenticated: boolean;
    refreshToken: string;
    accessToken: string;
};

const Unauthenticated: Session = {
    loading: false,
    authenticated: false,
    accessToken: "",
    refreshToken: "",
};

const Initialized: Session = {
    loading: true,
    authenticated: false,
    refreshToken: "",
    accessToken: "",
};

interface SessionProperties {
    session: Session;
}

const SessionContext = createContext<SessionProperties>({
    session: Initialized,
});

export const SessionProvider: React.FC<React.PropsWithChildren> = ({ children }) => {
    const router = useRouter();

    const [session, setSession] = useState<Session>(Initialized);

    const refresh = async (refreshToken: string): Promise<boolean> => {
        return true;
    };

    useEffect(() => {
        const initialize = async () => {
            try {
                const rememberMe = await SecureStore.getItemAsync(RememberMeName);

                if (rememberMe !== "true") {
                    console.debug("[Session Provider] User not remembered.");
                    setSession(Unauthenticated);
                    return;
                }

                const refreshToken = await SecureStore.getItemAsync(RefreshTokenName);

                if (!refreshToken) {
                    console.debug("[Session Provider] No refresh token stored.");
                    setSession(Unauthenticated);
                    return;
                }

                const response = await refresh(refreshToken);

                if (!response) {
                    console.debug("[Session Provider] Failed to restore user.");
                    return;
                }

                router.replace({ pathname: "/" });
            } catch (error) {
                setSession(Unauthenticated);
                console.error(`[Session Provider] ${error}`);
            }
        };
        initialize();
    });

    return <SessionContext.Provider value={{ session }}>{children}</SessionContext.Provider>;
};

export const useSession = () => useContext(SessionContext);
