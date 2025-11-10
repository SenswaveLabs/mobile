import React, { createContext, FC, PropsWithChildren, useContext } from "react";
import { useSession } from "./SessionProvider";
import { executeTimeout, HttpResponse } from "@/utils/httpClient";
import { useConfiguration } from "./ConfigurationProvider";
import { useToast } from "./ToastProvider";

interface HttpClientProviderProps {
    get: (path: string) => Promise<HttpResponse>;
    post: (path: string, body: any) => Promise<HttpResponse>;
    patch: (path: string, body: any) => Promise<HttpResponse>;
    put: (path: string, body: any) => Promise<HttpResponse>;
    delete: (path: string) => Promise<HttpResponse>;
}

const failedResponse: HttpResponse = {
    isSuccess: false,
    statusCode: 0,
    response: null,
};

const unauthorized: HttpResponse = {
    isSuccess: false,
    statusCode: 401,
    response: null,
};

const HttpClientContext = createContext<HttpClientProviderProps>({
    get: async () => {
        console.error("[HttpClient] Not initialized.");
        return failedResponse;
    },
    post: async () => {
        console.error("[HttpClient] Not initialized.");
        return failedResponse;
    },
    patch: async () => {
        console.error("[HttpClient] Not initialized.");
        return failedResponse;
    },
    put: async () => {
        console.error("[HttpClient] Not initialized.");
        return failedResponse;
    },
    delete: async () => {
        console.error("[HttpClient] Not initialized.");
        return failedResponse;
    },
});

export const useHttpClient = () => useContext(HttpClientContext);

export const HttpClientProvider: FC<PropsWithChildren> = ({ children }) => {
    const session = useSession();
    const configuration = useConfiguration();
    const toast = useToast();

    const executeRequest = async (
        path: string,
        method: "GET" | "POST" | "PATCH" | "PUT" | "DELETE",
        body?: any,
        timeoutMs: number = 15000,
    ): Promise<HttpResponse> => {
        const url = configuration.getApiUrl(path);

        if (!session.session.authenticated) {
            session.logout();
            console.error("[HttpClient] User is not authenticated.");
            return unauthorized;
        }

        const headers = {
            "Content-Type": "application/json",
            Authorization: `Bearer ${session.session.accessToken}`,
        };

        const options: RequestInit = {
            method,
            headers,
            body: body ? JSON.stringify(body) : undefined,
        };

        const response = await executeTimeout(url, options, timeoutMs);

        if (response.isSuccess) return response;

        if (response.statusCode === 401) {
            const refreshResult = await session.refresh();

            if (!refreshResult) {
                console.error("[HttpClient] Failed to refresh auth token");
                session.logout();
                return unauthorized;
            }
        }

        // valid only when LegalMiddleware returns 403 for missing consents
        if (response.statusCode === 403) {
            session.logout();
            console.warn("[HttpClient] Logged out due to 403 Forbidden.");
            toast.httpError(response);
            return unauthorized;
        }

        const retryHeaders = {
            "Content-Type": "application/json",
            Authorization: `Bearer ${session.session.accessToken}`,
        };

        const retryOptions: RequestInit = {
            method,
            headers: retryHeaders,
            body: body ? JSON.stringify(body) : undefined,
        };

        return await executeTimeout(url, retryOptions, timeoutMs);
    };

    const get = async (path: string) => {
        console.debug(`[HttpClient] GET ${path}`);
        return await executeRequest(path, "GET");
    };

    const post = async (path: string, body: any) => {
        console.debug(`[HttpClient] POST ${path} ${body}`);
        return await executeRequest(path, "POST", body);
    };

    const patch = async (path: string, body: any) => {
        console.debug(`[HttpClient] PATCH ${path} ${body}`);
        return await executeRequest(path, "PATCH", body);
    };

    const put = async (path: string, body: any) => {
        console.debug(`[HttpClient] PUT ${path} ${body}`);
        return await executeRequest(path, "PUT", body);
    };

    const deleteRequest = async (path: string) => {
        console.debug(`[HttpClient] DELETE ${path}`);
        return await executeRequest(path, "DELETE");
    };

    console.info("[HttpClient] Initialized.");

    return (
        <HttpClientContext.Provider value={{ get, post, patch, put, delete: deleteRequest }}>
            {children}
        </HttpClientContext.Provider>
    );
};
