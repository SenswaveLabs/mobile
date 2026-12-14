import { useEffect, useRef, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";

export type DeviceLayout = "grid" | "list";
/** Home lists (devices, automations) share the same list/grid choice shape. */
export type ListLayout = DeviceLayout;

const deviceStorageKey = "senswave.deviceLayout";
const automationStorageKey = "senswave.automationLayout";

// Remembers one home list's list/grid choice across restarts.
export const useListLayout = (storageKey: string) => {
    const [layout, updateLayout] = useState<ListLayout>("grid");
    const changed = useRef(false);
    const writes = useRef(Promise.resolve());

    useEffect(() => {
        let active = true;
        void AsyncStorage.getItem(storageKey)
            .then((saved) => {
                if (active && !changed.current && (saved === "grid" || saved === "list"))
                    updateLayout(saved);
            })
            .catch(() => {});
        return () => {
            active = false;
        };
    }, [storageKey]);

    const setLayout = (next: ListLayout) => {
        changed.current = true;
        updateLayout(next);
        // Serialize writes so a slower previous choice cannot replace the latest one.
        writes.current = writes.current
            .then(() => AsyncStorage.setItem(storageKey, next))
            .catch(() => {});
    };

    return { layout, setLayout };
};

export const useDeviceLayout = () => useListLayout(deviceStorageKey);
export const useAutomationLayout = () => useListLayout(automationStorageKey);
