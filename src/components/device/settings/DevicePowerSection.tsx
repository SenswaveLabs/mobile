import ContentSection from "@/components/common/ContentSection";
import SwitchDeviceTile from "@/components/device/tile/SwitchDeviceTile";
import type { Device } from "@/contexts/custom/DeviceListProvider";
import { useHomes } from "@/contexts/domain/HomeProvider";
import { useTheme } from "@/contexts/ThemeProvider";
import { useDeviceTileAction } from "@/hooks/useDeviceTileAction";
import { blocksCommands, dataSourceStatus } from "@/utils/dataSourceStatus";
import React, { FC } from "react";
import { StyleSheet, Text, View } from "react-native";

interface DevicePowerSectionProps {
    device: Device;
    disabled: boolean;
}

/** Turns a device with a Switch tile on or off; its dashboards have no control for that. */
const DevicePowerSection: FC<DevicePowerSectionProps> = ({ device, disabled }) => {
    const home = useHomes().current;
    const { colors } = useTheme().current;
    const offline = device.presence?.value === false;
    const sourceDown = !!home && blocksCommands(dataSourceStatus(home));
    const action = useDeviceTileAction({
        deviceId: device.id,
        name: device.name,
        tile: device.tile,
        disabled: false,
        inactive: offline || sourceDown,
    });
    return (
        <ContentSection
            title="Power"
            helper={
                offline
                    ? "This device is offline."
                    : sourceDown
                      ? "The data source is disconnected, so this device cannot be controlled."
                      : "Same as the switch on the device's Home tile."
            }
            headerAction={
                <View style={styles.control}>
                    <SwitchDeviceTile
                        name={`${device.name} power`}
                        action={action}
                        disablePress={disabled || sourceDown}
                        inactive={offline}
                        layout="list"
                    />
                </View>
            }
            separated>
            {!!action.error && (
                <Text
                    accessibilityRole="alert"
                    accessibilityLiveRegion="polite"
                    style={[styles.error, { color: colors.error }]}>
                    {action.error}
                </Text>
            )}
        </ContentSection>
    );
};

export default DevicePowerSection;

const styles = StyleSheet.create({
    // Fixed, so the saving spinner never moves the heading.
    control: { width: 144 },
    error: { fontSize: 14, lineHeight: 20 },
});
