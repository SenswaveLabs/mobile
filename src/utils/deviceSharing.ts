/** Access of one person to one device. */
export interface DeviceSharing {
    /** Null when the access comes from the home. */
    sharingId: string | null;
    friendEmail: string;
    sharingType: string;
}

export const DEVICE_ACCESS = [
    {
        type: "Display",
        label: "View only",
        description: "Sees values and dashboards.",
    },
    {
        type: "Action",
        label: "Can control",
        description: "Also uses the controls.",
    },
    {
        type: "Manage",
        label: "Can manage",
        description: "Also changes settings, widgets and dashboards.",
    },
] as const;

/** Throws for a response without the consumed fields, so the caller shows a read error. */
export const readDeviceSharings = (body: unknown): DeviceSharing[] => {
    const items = (body as { items?: unknown } | null)?.items;
    if (!Array.isArray(items)) throw new Error("Invalid device sharings.");
    return items.map((item: Partial<DeviceSharing> | null) => {
        if (
            typeof item?.friendEmail !== "string" ||
            typeof item.sharingType !== "string" ||
            (item.sharingId != null && typeof item.sharingId !== "string")
        )
            throw new Error("Invalid device sharing.");
        return {
            sharingId: item.sharingId ?? null,
            friendEmail: item.friendEmail,
            sharingType: item.sharingType,
        };
    });
};

/** For example "View only" or "Can control (from home)". */
export const accessLabel = ({ sharingId, sharingType }: DeviceSharing): string => {
    const label = DEVICE_ACCESS.find(({ type }) => type === sharingType)?.label ?? "Unknown access";
    return sharingId ? label : `${label} (from home)`;
};
