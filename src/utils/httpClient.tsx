export interface HttpResponse {
    isSuccess: boolean;
    statusCode: number;
    response: Response | null;
}

export type ListResponse<T> = {
    items: T[];
};

export const executeTimeout = async (
    url: URL,
    options: any,
    timeoutMs: number = 15000,
): Promise<HttpResponse> => {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), timeoutMs);

    const overrideOptions = {
        ...options,
        signal: controller.signal,
    };

    try {
        // console.debug(
        //     `[HttpClient] Invoking request to ${url} with options ${JSON.stringify(overrideOptions)}`,
        // );

        const result = await fetch(url, overrideOptions);

        return {
            isSuccess: result.ok,
            statusCode: result.status,
            response: result,
        };
    } catch (error) {
        console.error(`[HttpClient] Failed to invoke request ${error}`);

        if (error instanceof Error && error.name === "AbortError") {
            console.info(`[HttpClient] Request timed out after ${timeoutMs}ms`);

            return {
                isSuccess: false,
                statusCode: 408,
                response: null,
            };
        }

        return {
            isSuccess: false,
            statusCode: 500,
            response: null,
        };
    } finally {
        clearTimeout(timeout);
    }
};
