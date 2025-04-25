import React, { FC, PropsWithChildren, useState } from "react";
import * as SecureStore from "expo-secure-store";
import { useRouter } from "expo-router";
import { createContext, useContext, useEffect } from "react";
import { executeTimeout } from "@/utils/httpClient";
import { senswaveUrl } from "@/utils/configuration";
import { SimpleResult } from "@/utils/result";

const RememberMeName: string = "rememberMe";
const RememberedValue: string = "remembered";
const RefreshTokenName: string = "refreshToken";
const AccessTokenName: string = "accessToken";

type Tokens = {
    tokenType: string;
    refreshToken: string;
    accessToken: string;
};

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
    refresh: () => Promise<boolean>;
    login: (username: string, password: string) => Promise<SimpleResult>;
    logout: () => void;
}

const SessionContext = createContext<SessionProperties>({
    session: Initialized,
    rememberMe: false,
    toogleRememberMe: async () => {},
    refresh: async () => false,
    login: async (username: string, password: string) =>
        SimpleResult.failure("Context not initialized"),
    logout: () => {},
});

export const useSession = () => useContext(SessionContext);

export const SessionProvider: FC<PropsWithChildren> = ({ children }) => {
    const router = useRouter();

    const [session, setSession] = useState<Session>(Initialized);
    const [rememberMe, setRememberMe] = useState(false);

    const toogleRememberMe = async (): Promise<void> => {
        if (rememberMe) {
            await SecureStore.deleteItemAsync(RememberMeName);
            await SecureStore.deleteItemAsync(AccessTokenName);
            await SecureStore.deleteItemAsync(RefreshTokenName);
            setRememberMe(false);
            console.debug("[Session Provider] User data will not be remembered.");
            return;
        } else {
            console.debug("[Session Provider] User data will be remembered.");
            await SecureStore.setItemAsync(RememberMeName, RememberedValue);
            setRememberMe(true);
        }
    };

    const login = async (email: string, password: string): Promise<SimpleResult> => {
        try {
            setSession({ ...session, loading: true });

            const url = senswaveUrl("v1/auth/login");

            const body = JSON.stringify({ email, password });
            const options: RequestInit = {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    accept: "application/json",
                },
                body,
            };

            const result = await executeTimeout(url, options);

            if (result.isSuccess) {
                const data: Tokens = await result.response!.json();

                if (data.tokenType !== "Bearer") {
                    console.error(`[Session Provider] Unexpected token type: ${data.tokenType}`);
                    setSession(Unauthenticated);
                    return SimpleResult.failure("Login failed unexpectedly. Plase update app.");
                }

                if (rememberMe) {
                    console.debug("[Session Provider] User stored.");
                    await SecureStore.setItemAsync(AccessTokenName, data.accessToken);
                    await SecureStore.setItemAsync(RefreshTokenName, data.refreshToken);
                }

                setSession({
                    loading: false,
                    authenticated: true,
                    accessToken: data.accessToken,
                    refreshToken: data.refreshToken,
                });

                console.debug("[Session Provider] User logged in successfully.");
                router.replace({ pathname: "/" });

                return SimpleResult.success();
            }

            setSession(Unauthenticated);
            console.debug(`[Session Provider] Login failed with status code ${result.statusCode}`);

            if (result.statusCode === 401) {
                return SimpleResult.failure("Invalid email or password.");
            }

            if (result.statusCode === 500) {
                return SimpleResult.failure("Server not available.");
            }
        } catch (error) {
            console.error(`[Session Provider] Login error: ${error}`);
            setSession(Unauthenticated);
        }

        return SimpleResult.failure("Login failed unexpectedly.");
    };

    const refresh = async (): Promise<boolean> => {
        try {
            setSession({ ...session, loading: true });

            if (!session.refreshToken) {
                setSession(Unauthenticated);
                return false;
            }

            const payload = { refreshToken: session.refreshToken };

            const url = senswaveUrl("v1/auth/refresh");
            const options: RequestInit = {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify(payload),
            };

            const response = await executeTimeout(url, options);

            if (response.statusCode === 200) {
                console.debug("[Session Provider] Token refreshed successfully");

                const data: Tokens = await response.response!.json();

                await SecureStore.setItemAsync(AccessTokenName, data.accessToken);
                await SecureStore.setItemAsync(RefreshTokenName, data.refreshToken);
                setSession({
                    loading: false,
                    authenticated: true,
                    accessToken: data.accessToken,
                    refreshToken: data.refreshToken,
                });

                return true;
            }

            setSession(Unauthenticated);
            router.replace("start");
            console.error(
                `[Session Provider] Refresh failed with status code: ${response.statusCode}`,
            );

            return false;
        } catch (error) {
            setSession(Unauthenticated);
            console.error(`[Session Provider] Unexpected error when refreshing tokens. ${error}`);
            return false;
        }
    };

    const logout = () => {
        SecureStore.deleteItemAsync(AccessTokenName);
        SecureStore.deleteItemAsync(RefreshTokenName);
        setSession(Unauthenticated);
        router.replace("start");
    };

    useEffect(() => {
        const initialize = async () => {
            try {
                const rememberMeString = await SecureStore.getItemAsync(RememberMeName);

                console.debug(`[Session Provider] Remember me: ${rememberMeString} `);

                if (!(rememberMeString === RememberedValue)) {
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

                const payload = { refreshToken: refreshToken };

                const url = senswaveUrl("v1/auth/refresh");
                const options: RequestInit = {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify(payload),
                };

                const response = await executeTimeout(url, options);

                if (response.statusCode === 200) {
                    console.debug("[Session Provider] Token refreshed successfully");

                    const data: Tokens = await response.response!.json();

                    await SecureStore.setItemAsync(AccessTokenName, data.accessToken);
                    await SecureStore.setItemAsync(RefreshTokenName, data.refreshToken);

                    setSession({
                        loading: false,
                        authenticated: true,
                        accessToken: data.accessToken,
                        refreshToken: data.refreshToken,
                    });
                    return;
                }

                console.error(
                    `[Session Provider] Refresh failed with status code: ${response.statusCode}`,
                );
                setSession({ ...session, loading: false });
            } catch (error) {
                setSession(Unauthenticated);
                console.error(
                    `[Session Provider] Unexpected exception when refreshing token ${error}`,
                );
            }
        };
        initialize();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    return (
        <SessionContext.Provider
            value={{ session, rememberMe, toogleRememberMe, login, refresh, logout }}>
            {children}
        </SessionContext.Provider>
    );
};
