import React from "react";
import { SimpleResult } from "@/utils/result";
import { createContext, useContext, useEffect, useState } from "react";
import { useHttpClient } from "../HttpClientProvider";
import { useSession } from "../SessionProvider";

export enum ThemeMode {
    Light = "light",
    Dark = "dark",
    Auto = "default",
}

type UserResponse = {
    Id: string;
    email: string;
    theme: ThemeMode;
    language: string;
};

interface UserData {
    language: string;
    theme: ThemeMode;
    email: string;
    name: string;
    image?: string;
}

interface UserProperties {
    data: UserData;
    updateTheme: (theme: ThemeMode) => Promise<SimpleResult>;
    updateLanguage: (language: string) => Promise<SimpleResult>;
}

const UserContext = createContext<UserProperties>({
    data: { language: "en", theme: ThemeMode.Auto, email: "", name: "" },
    updateTheme: async () => SimpleResult.failure("Not implemented."),
    updateLanguage: async () => SimpleResult.failure("Not implemented."),
});

export const useUser = () => useContext(UserContext);

export const UserProvider = ({ children }: any) => {
    const httpClient = useHttpClient();
    const session = useSession();

    const [userData, setUserData] = useState<UserData>({
        language: "en",
        theme: ThemeMode.Light,
        email: "",
        name: "",
    });

    const updateTheme = async (internalTheme: ThemeMode) => {
        console.debug("Updating theme...");

        const result = await httpClient.patch("v1/user/settings", {
            theme: internalTheme,
            language: userData.language,
        });

        if (result.isSuccess) {
            setUserData({ ...userData, theme: internalTheme });
            //TODO: Update theme in ThemeProvider
            return SimpleResult.success();
        } else {
            return SimpleResult.failure("Failed to update theme.");
        }
    };

    const updateLanguage = async (language: string) => {
        console.debug("Updating language...");

        const result = await httpClient.patch("v1/user/settings", {
            language: language,
            theme: userData.theme,
        });

        if (result.isSuccess) {
            setUserData({ ...userData, language: language });
            return SimpleResult.success();
        } else {
            return SimpleResult.failure("Failed to update language.");
        }
    };

    useEffect(() => {
        const getUserData = async () => {
            const response = await httpClient.get("v1/users");

            if (response.isSuccess) {
                console.debug("[User Provider] User data loaded.");

                const data: UserResponse = await response.response?.json();

                //theme.updateTheme(response.theme);

                const name = data.email.charAt(0).toUpperCase() + data.email.split("@")[0].slice(1);

                setUserData({
                    theme: data.theme,
                    language: data.language,
                    email: data.email,
                    name: name,
                });
            } else {
                console.error("[User Provider] Failed to load user data.");
            }
        };

        if (session.session.authenticated) {
            console.debug("[User Provider] Refreshing user context.");
            getUserData();
        }

        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [session.session.authenticated]);

    const values = {
        data: userData,
        updateTheme: updateTheme,
        updateLanguage: updateLanguage,
    };

    console.debug("[User Provider] Intialized.");

    return <UserContext.Provider value={values}>{children}</UserContext.Provider>;
};
