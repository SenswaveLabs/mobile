export interface HttpResponse {
    isSuccess: boolean;
    statusCode: number;
    jsonString: string;
    response: Response | null;
}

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
        const result = await fetch(url, overrideOptions);

        return {
            isSuccess: result.ok,
            statusCode: result.status,
            jsonString: await result.text(),
            response: result,
        };
    } catch (error) {
        console.error(`[HttpClient] Failed to invoke request ${error}`);

        if (error instanceof Error && error.name === "AbortError") {
            console.log(`[HttpClient] Request timed out after ${timeoutMs}ms`);

            return {
                isSuccess: false,
                statusCode: 408,
                jsonString: "",
                response: null,
            };
        }

        return {
            isSuccess: false,
            statusCode: 500,
            jsonString: "",
            response: null,
        };
    } finally {
        clearTimeout(timeout);
    }
};
