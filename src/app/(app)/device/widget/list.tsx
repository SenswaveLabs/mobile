import React, { FC, useRef } from "react";
import { StyleSheet, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { CircleAlert } from "lucide-react-native";
import Button from "@/components/common/Button";
import Loading from "@/components/common/Loading";
import DeviceWidgetsPane from "@/components/device/settings/DeviceWidgetsPane";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useDevice } from "@/contexts/custom/DeviceProvider";
import { useHomes } from "@/contexts/domain/HomeProvider";
import { useTheme } from "@/contexts/ThemeProvider";
import { useDevicePermissions } from "@/hooks/useDevicePermissions";

const List: FC = () => {
    const router = useRouter();
    const params = useLocalSearchParams<{ deviceId?: string | string[] }>();
    const device = useDevice();
    const rawDeviceId = Array.isArray(params.deviceId) ? params.deviceId[0] : params.deviceId;
    const deviceId = rawDeviceId?.trim() ? rawDeviceId : device.deviceId;
    const home = useHomes();
    const { colors } = useTheme().current;
    const permissions = useDevicePermissions(deviceId);
    const canManage = permissions.manages;
    const current = useRef({ canManage, deviceId, loading: home.loading });
    current.current = { canManage, deviceId, loading: home.loading };

    if (home.loading || permissions.loading) return <Loading />;
    return (
        <View style={[styles.screen, { backgroundColor: colors.background }]}>
            {canManage && deviceId ? (
                <DeviceWidgetsPane
                    deviceId={deviceId}
                    canManage={canManage}
                    loading={home.loading}
                />
            ) : (
                <View style={styles.recovery}>
                    <Alert icon={CircleAlert} variant="destructive" accessibilityRole="alert">
                        <AlertDescription>
                            {canManage
                                ? "Choose a device to manage its widgets."
                                : "You don't have permission to manage this device."}
                        </AlertDescription>
                    </Alert>
                    <Button
                        name="Return to device"
                        type="auth"
                        loading={false}
                        onPress={() => {
                            if (router.canGoBack()) router.back();
                            else if (deviceId)
                                router.replace({
                                    pathname: "/device/device",
                                    params: { deviceId },
                                });
                            else router.replace("/");
                        }}
                    />
                </View>
            )}
        </View>
    );
};

export default List;
const styles = StyleSheet.create({
    screen: { flex: 1 },
    recovery: {
        flex: 1,
        justifyContent: "center",
        gap: 16,
        padding: 16,
        maxWidth: 480,
        width: "100%",
        alignSelf: "center",
    },
});
