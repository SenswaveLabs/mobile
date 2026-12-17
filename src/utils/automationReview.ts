import type { AutomationReview } from "@/types/AutomationsTypes";

const isRecord = (value: unknown): value is Record<string, unknown> =>
    typeof value === "object" && value !== null && !Array.isArray(value);

export const noAutomationReview: AutomationReview = {
    requiresReview: false,
    type: "None",
    description: "",
};

/** A missing `review` (older backend) is valid and means no review. */
export const isAutomationReviewField = (value: unknown): boolean =>
    value === undefined ||
    (isRecord(value) &&
        typeof value.requiresReview === "boolean" &&
        typeof value.type === "string" &&
        typeof value.description === "string");

export const requiresReview = (automation: { review?: AutomationReview } | undefined) =>
    automation?.review?.requiresReview === true;

/** A missing `operationMissing` (older backend) is valid and means the operation exists. */
export const isOperationMissingField = (value: unknown): boolean =>
    value === undefined || typeof value === "boolean";

export const reviewMessage = (type: string): string => {
    switch (type) {
        case "OperationDeleted":
            return "An operation used by this automation was deleted. Fix the marked conditions and results, then enable it again.";
        default:
            return "This automation needs a review.";
    }
};

export const brokenChildMessage = (kind: "condition" | "result") =>
    `Operation not found. Delete this ${kind} or add one with another operation.`;

export interface AutomationReviewEvent {
    eventId: string;
    homeId: string;
    automationId: string;
    reviewType: string;
}

/** Validates the consumed fields of the `automationRequiresReview` live update. */
export const parseAutomationReviewEvent = (data: unknown): AutomationReviewEvent | undefined => {
    if (!isRecord(data)) return undefined;
    const { eventId, homeId, automationId, reviewType } = data;
    if (
        typeof eventId !== "string" ||
        typeof homeId !== "string" ||
        !homeId ||
        typeof automationId !== "string" ||
        !automationId ||
        typeof reviewType !== "string"
    )
        return undefined;
    return { eventId, homeId, automationId, reviewType };
};
