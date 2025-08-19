export const MobileApplicationScheme = "senswave";

const apiUrl = (): URL => {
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

export const senswaveUrl = (path: string): URL => {
    if (!path || path === "") {
        throw new Error("Invalid path.");
    }

    const baseUrl = apiUrl();

    if (path.startsWith("/")) {
        path = path.substring(1);
    }

    return new URL(`/api/${path}`, baseUrl);
};

export const senswaveSignalRUrl = (path: string): URL => {
    if (!path || path === "") {
        throw new Error("Invalid path.");
    }

    const baseUrl = apiUrl();

    return new URL(path, baseUrl);
};

export const isDevelopment = (): boolean => {
    return process.env.EXPO_PUBLIC_ENVIRONMENT === "Development";
};
