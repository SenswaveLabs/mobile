import { useDeviceList } from "@/contexts/custom/DeviceListProvider";
import type { DevicePermissions } from "@/types/DeviceTypes";

/**
 * What the current user may do with one device. A setting of the device replaces the access to
 * the home, so device screens never decide from the home. `loading` is true until the device is known.
 */
export const useDevicePermissions = (
    deviceId: string | undefined,
    /** Used while the list does not have the device, for example right after its deletion. */
    fallback?: DevicePermissions,
) => {
    const { devices, loading } = useDeviceList();
    const permissions = devices.find((device) => device.id === deviceId)?.permissions ?? fallback;
    return {
        acts: permissions?.acts === true,
        manages: permissions?.manages === true,
        owns: permissions?.owns === true,
        loading: !permissions && loading,
    };
};
