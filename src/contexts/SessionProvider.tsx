import React, { FC, PropsWithChildren, useState } from "react";
import * as SecureStore from "expo-secure-store";
import { useRouter } from "expo-router";
import { createContext, useContext, useEffect } from "react";

const RememberMeName = "rememberMe";
const RefreshTokenName = "refreshToken";
const AccessTokenName = "accessToken";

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
    rememberMe: boolean;
    toogleRememberMe: () => Promise<void>;
}

const SessionContext = createContext<SessionProperties>({
    session: Initialized,
    rememberMe: false,
    toogleRememberMe: async () => {},
});

export const useSession = () => useContext(SessionContext);

export const SessionProvider: FC<PropsWithChildren> = ({ children }) => {
    const router = useRouter();

    const [session, setSession] = useState<Session>(Initialized);
    const [rememberMe, setRememberMe] = useState(false);

    const toogleRememberMe = async (): Promise<void> => {
        if (rememberMe) {
            await SecureStore.setItemAsync(RememberMeName, "false");
            await SecureStore.deleteItemAsync(AccessTokenName);
            await SecureStore.deleteItemAsync(RefreshTokenName);
            setRememberMe(false);
            console.debug("[Session Provider] User data will not be remembered.");
            return;
        } else {
            console.debug("[Session Provider] User data will be remembered.");
            await SecureStore.setItemAsync(RememberMeName, "true");
            setRememberMe(true);
        }
    };

    const refresh = async (refreshToken: string): Promise<boolean> => {
        return true;
    };

    useEffect(() => {
        const initialize = async () => {
            try {
                const rememberMeString = await SecureStore.getItemAsync(RememberMeName);

                if (rememberMeString === "true") {
                    setRememberMe(true);
                }

                if (!rememberMe) {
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

    return (
        <SessionContext.Provider value={{ session, rememberMe, toogleRememberMe }}>
            {children}
        </SessionContext.Provider>
    );
};
