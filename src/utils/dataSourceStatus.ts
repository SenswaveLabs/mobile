import type { Home } from "@/types/HomeTypes";

export type DataSourceStatus =
    | "ready"
    | "checking"
    | "connecting"
    | "restarting"
    | "missing"
    | "disconnected"
    | "error"
    | "unknown";

/** Local state of a source until its first state arrives. The API never sends it. */
export const CHECKING_STATE = "Checking";
/** The API sends this when it cannot read the state. The app also uses it after a failed first read. */
export const UNAVAILABLE_STATE = "Empty";

/** One reading of the home's data source, shared by Home and the device dashboards. */
export const dataSourceStatus = (home: Pick<Home, "dataSource">): DataSourceStatus => {
    if (!home.dataSource?.id) return "missing";
    switch (home.dataSource.state) {
        case "Working":
        case "Connected":
            return "ready";
        case CHECKING_STATE:
            return "checking";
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

/** Commands cannot reach devices. A checking, connecting or unknown source keeps controls available. */
export const blocksCommands = (status: DataSourceStatus) =>
    status === "missing" || status === "disconnected" || status === "error";
