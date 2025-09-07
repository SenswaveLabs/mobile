import { createContext, FC, PropsWithChildren, useContext, useState } from "react";

interface ConfigurationContextType {
    getBaseUrl: () => URL;
    getApiUrl: (path: string) => URL;
    getSignalRUrl: (path: string) => URL;
    overrideUrl: (url: string) => void;
    isDevelopment: () => boolean;
}

const ConfigurationContext = createContext<ConfigurationContextType>({
    getBaseUrl(): URL {
        console.error("[Configuration Context] Not initialized.");
        return new URL("");
    },
    getApiUrl(path: string): URL {
        console.error("[Configuration Context] Not initialized.");
        return new URL("");
    },
    getSignalRUrl(path: string): URL {
        console.error("[Configuration Context] Not initialized.");
        return new URL("");
    },
    overrideUrl(url: string): void {
        console.error("[Configuration Context] Not initialized.");
    },
    isDevelopment(): boolean {
        console.error("[Configuration Context] Not initialized.");
        return false;
    }
});

export const useConfiguration = () => useContext(ConfigurationContext);

export const ConfigurationProvider: FC<PropsWithChildren> = ({ children }) => {

    const [urlOverride, setUrlOverride] = useState<string>("");

    const isDevelopment = (): boolean => {
        return process.env.EXPO_PUBLIC_ENVIRONMENT === "Development";
    }

    const overrideUrl = (url: string) => {
        const devEnv = isDevelopment();

        if (devEnv) {
            setUrlOverride(url);
            console.info(`[Configuration Context] Base URL overridden to ${url}`);
        } else {
            console.warn("[Configuration Context] Cannot override base URL in production mode.");
        }
    };

    const getBaseUrl = (): URL => {
        const devEnv = isDevelopment();

        if (devEnv && urlOverride && urlOverride !== "") {
            console.debug(`[Configuration Context] Using overridden URL: ${urlOverride}`);
            return new URL(urlOverride);
        }

        const env = process.env.EXPO_PUBLIC_SENSWAVE__API__URL;

        if (!env) {
            console.error(
                "Invalid API URL. Please set the environment variable EXPO_PUBLIC_SENSWAVE__API__URL.",
            );
            throw new Error("API URL not set.");
        }

        try {
            return new URL(env);
        } catch (error) {
            console.error(`Error ${error}. Invalid API URL: ${env}`);
            throw new Error("Invalid API URL.");
        }
    };

    const getApiUrl = (path: string): URL => {

        if (!path || path === "") {
            throw new Error("Invalid path.");
        }

        const baseUrl = getBaseUrl();

        if (path.startsWith("/")) {
            path = path.substring(1);
        }

        return new URL(`/api/${path}`, baseUrl);
    };


    const getSignalRUrl = (path: string): URL => {
        if (!path || path === "") {
            throw new Error("Invalid path.");
        }

        const baseUrl = getBaseUrl();

        console.log("Base URL for SignalR:", baseUrl.toString());

        return new URL(path, baseUrl);
    }

    const value = {
        getBaseUrl: getBaseUrl,
        getApiUrl: getApiUrl,
        getSignalRUrl: getSignalRUrl,
        overrideUrl: overrideUrl,
        isDevelopment: isDevelopment,
    };

    return (
        <ConfigurationContext.Provider value={value}>
            {children}
        </ConfigurationContext.Provider>
    );
};