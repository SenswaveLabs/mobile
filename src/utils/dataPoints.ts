/** One MQTT topic that the broker of a home listens to. Users see it as a topic. */
export interface DataPoint {
    id: string;
    topic: string;
    /** The device that uses the topic, or null when it is free. */
    deviceId: string | null;
}

export type DataPointUse = "free" | "device" | "otherDevice";

export const MAX_TOPIC_LENGTH = 256;

export const dataPointUse = (dataPoint: DataPoint, deviceId: string): DataPointUse => {
    if (!dataPoint.deviceId) return "free";
    return dataPoint.deviceId === deviceId ? "device" : "otherDevice";
};

/** Throws for a page without the consumed fields, so the caller shows a read error. */
export const readDataPointPage = (body: unknown): { items: DataPoint[]; totalCount: number } => {
    const page = body as { items?: unknown; totalCount?: unknown } | null;
    if (!Array.isArray(page?.items) || typeof page.totalCount !== "number")
        throw new Error("Invalid data point page.");
    const items = page.items.map((item: Partial<DataPoint> | null) => {
        if (
            typeof item?.id !== "string" ||
            !item.id ||
            typeof item.topic !== "string" ||
            (item.deviceId != null && typeof item.deviceId !== "string")
        )
            throw new Error("Invalid data point.");
        return { id: item.id, topic: item.topic, deviceId: item.deviceId ?? null };
    });
    return { items, totalCount: page.totalCount };
};

/** Every word of the query must be in the topic, in any order. */
export const searchDataPoints = (dataPoints: DataPoint[], query: string): DataPoint[] => {
    const words = query.toLowerCase().split(/\s+/).filter(Boolean);
    return dataPoints.filter(({ topic }) => {
        const text = topic.toLowerCase();
        return words.every((word) => text.includes(word));
    });
};

/** The topic rules of the backend, as a message for the field. Empty when the topic is valid. */
export const newTopicError = (topic: string): string => {
    if (!topic) return "Topic is required.";
    if (topic.length > MAX_TOPIC_LENGTH)
        return `Topic must be ${MAX_TOPIC_LENGTH} characters or fewer.`;
    if (topic.startsWith("$")) return "Topic can't start with $.";
    if (topic.startsWith("/") || topic.endsWith("/")) return "Topic can't start or end with /.";
    if (topic.includes("//")) return "Topic can't contain //.";
    if (/[#+*]/.test(topic)) return "Topic can't contain #, + or *.";
    if (/\p{C}/u.test(topic)) return "Topic contains characters that aren't allowed.";
    return "";
};
