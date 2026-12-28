export const missingRightMessage =
    "You don't have permission to do this. Ask the home owner for access.";

/** The text for a failed request: a 403 means that the user lacks the right, so Retry can't help. */
export const requestFailure = (response: { statusCode: number }, fallback: string): string =>
    response.statusCode === 403 ? missingRightMessage : fallback;
