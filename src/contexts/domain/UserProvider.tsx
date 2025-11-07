import React from "react";
import { SimpleResult } from "@/utils/result";
import { createContext, useContext, useEffect, useState } from "react";
import { useHttpClient } from "../HttpClientProvider";
import { useSession } from "../SessionProvider";
import { useToast } from "../ToastProvider";
import { useTheme } from "../ThemeProvider";
import { router } from "expo-router";

export enum ThemeMode {
    Light = "light",
    Dark = "dark",
    Default = "default",
}

type UserResponse = {
    Id: string;
    email: string;
    theme: ThemeMode;
    language: string;
    hasActiveConsent: boolean;
};

interface UserData {
    language: string;
    theme: ThemeMode;
    email: string;
    name: string;
    image?: string;
    hasActiveConsent?: boolean;
}

interface UserProperties {
    data: UserData;
    updateTheme: (theme: ThemeMode) => Promise<SimpleResult>;
    updateLanguage: (language: string) => Promise<SimpleResult>;
    makeConsents: () => Promise<SimpleResult>;
    getUserData: () => Promise<void>;
}

const UserContext = createContext<UserProperties>({
    data: { language: "en", theme: ThemeMode.Default, email: "", name: "" },
    updateTheme: async () => SimpleResult.failure("Not implemented."),
    updateLanguage: async () => SimpleResult.failure("Not implemented."),
    makeConsents: async () => SimpleResult.failure("Not implemented."),
    getUserData: async () => {},
});

export const useUser = () => useContext(UserContext);

export const UserProvider = ({ children }: any) => {
    const httpClient = useHttpClient();
    const session = useSession();
    const toast = useToast();
    const theme = useTheme();

    const [userData, setUserData] = useState<UserData>({
        language: "en",
        theme: ThemeMode.Light,
        email: "",
        name: "",
        hasActiveConsent: false,
    });

    const updateThemeInternal = async (internalTheme: ThemeMode) => {
        if (internalTheme === ThemeMode.Default) {
            await theme.resetTheme();
        } else if (internalTheme === ThemeMode.Light) {
            await theme.lightTheme();
        } else {
            await theme.darkTheme();
        }
    };

    const updateTheme = async (internalTheme: ThemeMode) => {
        console.debug("[User provider] Updating theme...");

        const result = await httpClient.patch("v1/users/settings", {
            theme: internalTheme,
        });

        if (result.isSuccess) {
            setUserData({ ...userData, theme: internalTheme });
            updateThemeInternal(internalTheme);
            return SimpleResult.success();
        } else {
            toast.error("Failed to update theme.");
            return SimpleResult.failure("Failed to update theme.");
        }
    };

    const updateLanguage = async (language: string) => {
        console.debug("[User provider] Updating language...");

        const result = await httpClient.patch("v1/user/settings", {
            language: language,
        });

        if (result.isSuccess) {
            setUserData({ ...userData, language: language });
            return SimpleResult.success();
        } else {
            toast.error("Failed to update language.");
            return SimpleResult.failure("Failed to update language.");
        }
    };

    const makeConsents = async () => {
        console.debug("[User provider] Making consents...");

        const result = await httpClient.post("v1/users/consents", {});

        if (result.isSuccess) {
            console.debug("[User provider] Consents made.");
            return SimpleResult.success();
        } else {
            toast.httpError(result);
            return SimpleResult.failure("Failed to make consents.");
        }
    };

    const getUserData = async () => {
        const response = await httpClient.get("v1/users");

        if (response.isSuccess) {
            console.debug("[User Provider] User data loaded.");

            const data: UserResponse = await response.response?.json();
            updateThemeInternal(data.theme);
            const name = data.email.charAt(0).toUpperCase() + data.email.split("@")[0].slice(1);

            setUserData({
                theme: data.theme,
                language: data.language,
                email: data.email,
                name: name,
                hasActiveConsent: data.hasActiveConsent,
            });
        } else {
            console.error("[User Provider] Failed to load user data.");
        }
    };

    // useEffect(() => {
    //     if (session.session.authenticated) {
    //         console.debug("[User Provider] Refreshing user context.");
    //         getUserData();
    //     }
    //     // eslint-disable-next-line react-hooks/exhaustive-deps
    // }, [session.session.authenticated]);

    const values = {
        data: userData,
        updateTheme: updateTheme,
        updateLanguage: updateLanguage,
        makeConsents: makeConsents,
        getUserData: getUserData,
    };

    console.debug("[User Provider] Intialized.");

    return <UserContext.Provider value={values}>{children}</UserContext.Provider>;
};
