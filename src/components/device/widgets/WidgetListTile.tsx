import { requestFailure } from "@/utils/requestFailure";
import React, { FC, useEffect, useRef, useState } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { CircleAlert } from "lucide-react-native";
import { useTheme } from "@/contexts/ThemeProvider";
import { useHttpClient } from "@/contexts/HttpClientProvider";
import ListRow from "@/components/common/ListRow";
import Icon from "@/components/common/Icon";
import { Switch } from "@/components/common/Switch";
import { Alert, AlertDescription } from "@/components/ui/alert";

interface WidgetListTileProps {
    id: string;
    name: string;
    type: string;
    enabled: boolean;
    deviceId?: string;
    overrideOnClick?: (widgetId: string) => Promise<void>;
    selected?: boolean;
    disablePress?: boolean;
    canManage?: boolean;
    separator?: boolean;
}

const WidgetListTile: FC<WidgetListTileProps> = ({
    id,
    name,
    type,
    enabled,
    deviceId,
    overrideOnClick,
    selected = false,
    disablePress = false,
    canManage = true,
    separator = false,
}) => {
    const router = useRouter();
    const { colors } = useTheme().current;
    const httpClient = useHttpClient();
    const [loading, setLoading] = useState(false);
    const [enabledState, setEnabledState] = useState(enabled);
    const [error, setError] = useState("");
    const locked = useRef(false);
    const active = useRef(true);
    const current = useRef({ id, disablePress, canManage, overrideOnClick });
    current.current = { id, disablePress, canManage, overrideOnClick };

    useEffect(() => {
        setEnabledState(enabled);
        setError("");
    }, [id, enabled]);
    useEffect(() => {
        active.current = true;
        return () => {
            active.current = false;
        };
    }, []);

    const handleTileClick = async () => {
        if (current.current.id !== id || current.current.disablePress) return;
        if (current.current.overrideOnClick) {
            await current.current.overrideOnClick(id);
            return;
        }
        if (!current.current.canManage) return;
        router.push({
            pathname: "device/widget/details",
            params: { widgetId: id, ...(deviceId ? { deviceId } : {}) },
        });
    };

    const onStateClicked = async () => {
        if (
            !active.current ||
            locked.current ||
            current.current.id !== id ||
            current.current.disablePress ||
            !current.current.canManage ||
            current.current.overrideOnClick
        )
            return;
        locked.current = true;
        setLoading(true);
        setError("");
        const nextEnabled = !enabledState;
        let failure = "Couldn't change this widget's status. Try again.";
        try {
            const result = await httpClient.put(`v1/devices/widgets/${id}/state`, {
                enabled: nextEnabled,
            });
            if (!result.isSuccess) {
                failure = requestFailure(result, failure);
                throw new Error("Widget state update failed");
            }
            if (active.current && current.current.id === id) setEnabledState(nextEnabled);
        } catch {
            if (active.current && current.current.id === id) setError(failure);
        } finally {
            locked.current = false;
            if (active.current) setLoading(false);
        }
    };

    return (
        <View>
            <ListRow
                title={name}
                description={enabledState ? type : `${type} · Disabled`}
                separator={separator}
                onPress={handleTileClick}
                disabled={disablePress}
                selected={selected}
                accessibilityLabel={
                    overrideOnClick ? `${name}, ${selected ? "selected" : "not selected"}` : name
                }
                accessibilityHint={
                    overrideOnClick
                        ? "Selects this widget for dashboard placement"
                        : "View widget configuration"
                }
                trailing={
                    overrideOnClick ? (
                        selected ? (
                            <Icon icon="checkmark-outline" size={24} color="complementary" />
                        ) : null
                    ) : canManage ? (
                        <View style={styles.toggle}>
                            <View style={styles.pendingSlot}>
                                {loading && (
                                    <ActivityIndicator
                                        size="small"
                                        color={colors.authForeground}
                                        accessibilityLabel={`Saving ${name} status`}
                                    />
                                )}
                            </View>
                            <Switch
                                value={{ value: enabledState }}
                                onPress={() => void onStateClicked()}
                                orientation="horizontal"
                                accessibilityLabel={`${name} enabled`}
                                disabled={disablePress || loading}
                                trackColors={{ on: colors.authPrimary, off: colors.authBorder }}
                                thumbColor={
                                    enabledState ? colors.authOnPrimary : colors.authFieldBackground
                                }
                                style={{ width: 52, height: 32 }}
                            />
                        </View>
                    ) : null
                }
            />
            {!!error && (
                <View style={styles.feedback}>
                    <Alert
                        icon={CircleAlert}
                        compact
                        variant="destructive"
                        accessibilityRole="alert"
                        accessibilityLiveRegion="polite">
                        <AlertDescription compact>{error}</AlertDescription>
                    </Alert>
                </View>
            )}
        </View>
    );
};

export default WidgetListTile;
const styles = StyleSheet.create({
    toggle: { flexDirection: "row", alignItems: "center", gap: 4 },
    pendingSlot: { width: 20, height: 20, alignItems: "center", justifyContent: "center" },
    feedback: { paddingHorizontal: 12, paddingBottom: 12 },
});
