import { useEffect, useRef, useState } from "react";
import { Device, useDeviceList } from "@/contexts/custom/DeviceListProvider";
import { useHomes } from "@/contexts/domain/HomeProvider";
import { useLiveUpdate } from "@/contexts/domain/LiveUpdateProvider";
import { useHttpClient } from "@/contexts/HttpClientProvider";
import { useOptimisticActions } from "@/contexts/OptimisticActionProvider";
import { useTileFeedback } from "@/contexts/custom/TileFeedbackContext";
import { isConsumedDevice } from "@/utils/deviceReadings";
import { ApiErrorCodes, isConflictWithCode, operationNotLinkedMessage } from "@/utils/apiErrors";

interface DeviceTileActionProps {
    deviceId: string;
    name?: string;
    tile: Device["tile"];
    disabled: boolean;
    inactive?: boolean;
}

export type ActionFeedback = "none" | "spinner";
type TileActionFailure =
    | { kind: "command"; value: boolean | number | string }
    | { kind: "read" }
    | null;

export const useDeviceTileAction = ({
    deviceId,
    name = "Device",
    tile,
    disabled,
    inactive = false,
}: DeviceTileActionProps) => {
    const homeId = useHomes().current?.id;
    const devices = useDeviceList();
    const httpClient = useHttpClient();
    const liveUpdate = useLiveUpdate();
    const actions = useOptimisticActions();
    const tileFeedback = useTileFeedback();
    const [reported, setReported] = useState(tile.value);
    const [feedback, setFeedback] = useState<ActionFeedback>("none");
    const [error, setErrorState] = useState("");
    // The shown value missed an update, even after its snackbar is dismissed.
    const [stale, setStale] = useState(false);
    // Each failed command reports again, even when its message matches a dismissed one.
    const [commandFailures, setCommandFailures] = useState(0);
    // Last failure kind, kept in a ref so snackbar Retry can see the outcome synchronously.
    const failure = useRef<TileActionFailure>(null);
    const setError = (message: string, failed: TileActionFailure = null) => {
        failure.current = message ? failed : null;
        setErrorState(message);
        if (!message) setStale(false);
        else if (failed?.kind === "read") setStale(true);
        else setCommandFailures((count) => count + 1);
    };
    const read = useRef<(() => Promise<void>) | null>(null);
    const sendRef =
        useRef<(next: boolean | number | string) => Promise<void> | undefined>(undefined);
    const submitting = useRef(false);
    const version = useRef(0);
    const identity = `${homeId}:${deviceId}:${tile.type}`;
    const pending = actions.values[identity] !== undefined;
    const value = pending ? actions.values[identity] : reported;
    const currentIdentity = useRef(identity);
    currentIdentity.current = identity;
    const canSend = useRef(false);
    canSend.current = !disabled && !inactive && Boolean(deviceId);

    useEffect(() => {
        setReported(tile.value);
        setError("");
    }, [tile]);

    useEffect(() => {
        if (!pending) {
            setFeedback("none");
            return;
        }
        const spinner = setTimeout(() => setFeedback("spinner"), 300);
        return () => clearTimeout(spinner);
    }, [pending]);

    useEffect(() => {
        currentIdentity.current = identity;
        if (disabled || !deviceId) return;
        let active = true;
        const refresh = async () => {
            if (!active || currentIdentity.current !== identity) return;
            const requestedVersion = version.current;
            try {
                const result = await httpClient.get(`v1/devices/${deviceId}/display`);
                if (!result.isSuccess || !result.response) throw new Error("Device update failed");
                const response: unknown = await result.response.json();
                if (
                    !active ||
                    currentIdentity.current !== identity ||
                    requestedVersion !== version.current
                )
                    return;
                if (!isConsumedDevice(response, deviceId)) throw new Error("Invalid device update");
                setReported(response.tile.value);
                devices.updateDeviceOperation(response);
                setError("");
            } catch {
                if (
                    active &&
                    currentIdentity.current === identity &&
                    requestedVersion === version.current
                )
                    setError("Couldn't update this device.", { kind: "read" });
            }
        };
        read.current = refresh;
        const unsubscribe = liveUpdate.addDeviceTileCallback(deviceId, refresh);
        return () => {
            unsubscribe();
            active = false;
            if (read.current === refresh) read.current = null;
            if (currentIdentity.current === identity) currentIdentity.current = "";
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [identity, disabled]);

    const send = (next: boolean | number | string) => {
        if (
            !canSend.current ||
            currentIdentity.current !== identity ||
            submitting.current ||
            next === value
        )
            return;
        submitting.current = true;
        version.current++;
        return actions.run(identity, next, async () => {
            try {
                const result = await httpClient.post(`v1/devices/${deviceId}/tile/action`, {
                    value: next,
                });
                if (!result.isSuccess)
                    throw new Error(
                        (await isConflictWithCode(result, ApiErrorCodes.OperationNotLinked))
                            ? operationNotLinkedMessage
                            : "Device action failed",
                    );
                const response: unknown = result.response ? await result.response.json() : null;
                if (currentIdentity.current !== identity) return;
                if (result.response && !isConsumedDevice(response, deviceId))
                    throw new Error("Invalid device update");
                setReported(next);
                setError("");
                if (isConsumedDevice(response, deviceId))
                    devices.updateDeviceOperation({
                        ...response,
                        tile: { ...response.tile, value: next },
                    });
            } catch (error) {
                if (currentIdentity.current === identity)
                    setError(
                        error instanceof Error && error.message === operationNotLinkedMessage
                            ? `${operationNotLinkedMessage} Previous value restored.`
                            : "Couldn't change this device. Previous value restored.",
                        {
                            kind: "command",
                            value: next,
                        },
                    );
            } finally {
                version.current++;
                submitting.current = false;
            }
        });
    };

    sendRef.current = send;

    useEffect(() => {
        if (!tileFeedback) return;
        if (!error) {
            tileFeedback.clear(identity);
            return;
        }
        tileFeedback.report({
            source: identity,
            name,
            message: error,
            retry: async () => {
                const failed = failure.current;
                if (failed?.kind === "command") await sendRef.current?.(failed.value);
                else if (failed?.kind === "read") await read.current?.();
                return failure.current === null;
            },
        });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [error, identity, commandFailures]);

    useEffect(() => {
        if (!tileFeedback) return;
        return () => tileFeedback.clear(identity);
    }, [tileFeedback, identity]);

    return {
        value,
        pending,
        feedback: pending ? feedback : ("none" as ActionFeedback),
        error,
        stale,
        send,
    };
};
