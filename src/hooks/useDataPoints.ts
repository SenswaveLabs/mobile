import { useHttpClient } from "@/contexts/HttpClientProvider";
import { DataPoint, readDataPointPage } from "@/utils/dataPoints";
import { requestFailure } from "@/utils/requestFailure";
import { useRef, useState } from "react";

const PAGE_SIZE = 100;
const LOAD_ERROR = "Couldn't load topics. Check your connection and try again.";

/** The data points of a home. `load` reads every page and keeps the known rows until it finishes. */
export const useDataPoints = (homeId: string | undefined) => {
    const httpClient = useHttpClient();
    const [state, setState] = useState<{
        items: DataPoint[];
        loaded: boolean;
        loading: boolean;
        error: string;
    }>({ items: [], loaded: false, loading: false, error: "" });
    const generation = useRef(0);

    const load = async () => {
        if (!homeId) return;
        const request = ++generation.current;
        const finish = (next: Partial<typeof state>) => {
            if (generation.current === request)
                setState((current) => ({ ...current, ...next, loading: false }));
        };
        setState((current) => ({ ...current, loading: true, error: "" }));
        try {
            const items = new Map<string, DataPoint>();
            for (let page = 1; ; page++) {
                const result = await httpClient.get(
                    `v1/devices/datapoints?homeId=${homeId}&page=${page}&size=${PAGE_SIZE}`,
                );
                if (!result.isSuccess || !result.response) {
                    finish({ error: requestFailure(result, LOAD_ERROR) });
                    return;
                }
                const content = readDataPointPage(await result.response.json());
                content.items.forEach((item) => items.set(item.id, item));
                if (!content.items.length || page * PAGE_SIZE >= content.totalCount) break;
            }
            const sorted = [...items.values()].sort((a, b) => a.topic.localeCompare(b.topic));
            finish({ items: sorted, loaded: true });
        } catch {
            finish({ error: LOAD_ERROR });
        }
    };

    return { ...state, load };
};
