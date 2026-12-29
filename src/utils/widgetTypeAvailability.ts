import type { WidgetType } from "@/types/DeviceTypes";

export interface UnavailableWidgetType {
    type: WidgetType;
    reason: string;
}

export interface WidgetTypeAvailability {
    available: WidgetType[];
    unavailable: UnavailableWidgetType[];
}

/** Types with a creation form. The API can list newer types that this app cannot configure. */
const creatableTypes: readonly string[] = [
    "Button",
    "Switch",
    "Radio",
    "Slider",
    "Color",
    "Display",
] satisfies WidgetType[];

const isCreatable = (type: string): type is WidgetType => creatableTypes.includes(type);

const isRecord = (value: unknown): value is Record<string, unknown> =>
    value !== null && typeof value === "object" && !Array.isArray(value);

const isTypeEntry = (value: unknown): value is { type: string } =>
    isRecord(value) && typeof value.type === "string";

const isUnavailableEntry = (
    value: unknown,
): value is { type: string; unavailabilityReasons: { description: string }[] } =>
    isTypeEntry(value) &&
    "unavailabilityReasons" in value &&
    Array.isArray(value.unavailabilityReasons) &&
    value.unavailabilityReasons.every(
        (reason) => isRecord(reason) && typeof reason.description === "string",
    );

/** Returns undefined when the response is malformed or belongs to another operation. */
export const parseWidgetTypeAvailability = (
    value: unknown,
    expectedOperationId: string,
): WidgetTypeAvailability | undefined => {
    if (
        !isRecord(value) ||
        value.operationId !== expectedOperationId ||
        !Array.isArray(value.available) ||
        !value.available.every(isTypeEntry) ||
        !Array.isArray(value.unavailable) ||
        !value.unavailable.every(isUnavailableEntry)
    )
        return undefined;

    return {
        available: value.available.map(({ type }) => type).filter(isCreatable),
        unavailable: value.unavailable
            .map(({ type, unavailabilityReasons }) => ({
                type,
                reason: unavailabilityReasons.map(({ description }) => description).join(" "),
            }))
            .filter((entry): entry is UnavailableWidgetType => isCreatable(entry.type)),
    };
};
