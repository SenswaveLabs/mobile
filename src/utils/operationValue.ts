import { OperationType } from "@/types/DeviceTypes";

export type OperationValue = string | number | boolean;

export interface ValueOperation {
    type: OperationType;
    configuration?: unknown;
}

const INT32_MIN = -2147483648;
const INT32_MAX = 2147483647;
const HEX = /^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})$/;

const bounds = (operation: ValueOperation) => {
    const configuration = (operation.configuration ?? {}) as { min?: unknown; max?: unknown };
    return { min: configuration.min, max: configuration.max };
};

export const hasBoundedRange = (operation: ValueOperation): boolean => {
    if (operation.type !== "Number" && operation.type !== "Integer") return false;
    const { min, max } = bounds(operation);
    if (typeof min !== "number" || typeof max !== "number") return false;
    if (!Number.isFinite(min) || !Number.isFinite(max) || !Number.isFinite(max - min) || min >= max)
        return false;
    return operation.type === "Integer"
        ? Number.isInteger(min) && Number.isInteger(max) && min !== INT32_MIN && max !== INT32_MAX
        : min !== -Number.MAX_VALUE && max !== Number.MAX_VALUE;
};

export const sliderStep = (operation: ValueOperation): number => {
    if (operation.type === "Integer" || !hasBoundedRange(operation)) return 1;
    const { min, max } = bounds(operation) as { min: number; max: number };
    return (max - min) / 100;
};

/** Mirrors the step cap in `components/common/Slider` (its `validRange`). */
export const SLIDER_MAX_STEPS = 10000;

/** The shared Slider accepts this operation's range; otherwise use a number field. */
export const sliderFits = (operation: ValueOperation): boolean => {
    if (!hasBoundedRange(operation)) return false;
    const { min, max } = bounds(operation) as { min: number; max: number };
    const step = sliderStep(operation);
    return step > 0 && step <= max - min && (max - min) / step <= SLIDER_MAX_STEPS;
};

const decimalPlaces = (value: number): number => {
    const [mantissa, exponent] = String(Math.abs(value)).split("e");
    const decimals = (mantissa.split(".")[1] ?? "").length - Number(exponent ?? 0);
    return Math.max(0, decimals);
};

/** Removes floating-point noise from slider positions (e.g. 0.30000000000000004 -> 0.3). */
export const roundSliderValue = (operation: ValueOperation, value: number): number => {
    if (!Number.isFinite(value)) return value;
    if (operation.type === "Integer") return Math.round(value);
    const { min } = bounds(operation);
    const decimals = Math.min(
        10,
        Math.max(
            decimalPlaces(sliderStep(operation)),
            typeof min === "number" && Number.isFinite(min) ? decimalPlaces(min) : 0,
        ),
    );
    return Number(value.toFixed(decimals));
};

/** Option names in operation order; repeated names keep their first occurrence. */
export const operationOptions = (operation: ValueOperation): string[] => {
    const options = (operation.configuration as { options?: unknown } | undefined)?.options;
    if (!Array.isArray(options)) return [];
    const names: string[] = [];
    for (const option of options as unknown[]) {
        const name = (option as { name?: unknown } | null)?.name;
        if (typeof name === "string" && !names.includes(name)) names.push(name);
    }
    return names;
};

export const defaultOperationValue = (operation: ValueOperation): OperationValue | undefined => {
    switch (operation.type) {
        case "Boolean":
            return false;
        case "Number":
        case "Integer": {
            const { min } = bounds(operation);
            return hasBoundedRange(operation) ? (min as number) : 0;
        }
        case "HexColor":
            return "#000000";
        case "Options":
            return operationOptions(operation)[0];
        default:
            return "";
    }
};

export const validateOperationValue = (operation: ValueOperation, value: unknown): string => {
    switch (operation.type) {
        case "Boolean":
            return typeof value === "boolean" ? "" : "Choose True or False.";
        case "Text":
            return typeof value === "string" && value.length >= 1 && value.length <= 64
                ? ""
                : "Enter between 1 and 64 characters.";
        case "Options":
            return typeof value === "string" && operationOptions(operation).includes(value)
                ? ""
                : "Choose an available operation option.";
        case "HexColor":
            return typeof value === "string" && HEX.test(value) ? "" : "Choose a valid hex color.";
        case "Number":
        case "Integer": {
            const { min, max } = bounds(operation);
            if (typeof value !== "number" || !Number.isFinite(value))
                return "Enter a valid number.";
            if (operation.type === "Integer" && !Number.isInteger(value))
                return "Enter a whole number.";
            if (
                (min !== undefined &&
                    (typeof min !== "number" || !Number.isFinite(min) || value < min)) ||
                (max !== undefined &&
                    (typeof max !== "number" || !Number.isFinite(max) || value > max))
            )
                return "Enter a value within the operation range.";
            return "";
        }
        default:
            return "This operation is not supported.";
    }
};
