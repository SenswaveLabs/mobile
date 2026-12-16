import type { Home } from "@/types/HomeTypes";

export type DataSourceStatus =
    | "ready"
    | "connecting"
    | "restarting"
    | "missing"
    | "disconnected"
    | "error"
    | "unknown";

/** One reading of the home's data source, shared by Home and the device dashboards. */
export const dataSourceStatus = (home: Pick<Home, "dataSource">): DataSourceStatus => {
    if (!home.dataSource?.id) return "missing";
    switch (home.dataSource.state) {
        case "Working":
        case "Connected":
            return "ready";
        case "Connecting":
            return "connecting";
        case "Restarting":
            return "restarting";
        case "NotStarted":
        case "Stopped":
        case "Disconnected":
            return "disconnected";
        case "Error":
            return "error";
        default:
            return "unknown";
    }
};

/** Commands cannot reach devices. An unknown or connecting source keeps controls available. */
export const blocksCommands = (status: DataSourceStatus) =>
    status === "missing" || status === "disconnected" || status === "error";
