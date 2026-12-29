import type { Home } from "@/types/HomeTypes";
import { Text } from "@/components/ui/text";
import { useTheme } from "@/contexts/ThemeProvider";
import { blocksCommands, dataSourceStatus } from "@/utils/dataSourceStatus";
import { useRouter } from "expo-router";
import { CircleAlert, Info, Unplug } from "lucide-react-native";
import React, { FC } from "react";
import { Pressable, StyleSheet, View } from "react-native";

interface DashboardSourceNoticeProps {
    home: Home;
}

const messages = {
    checking: "Checking connection…",
    connecting: "Connecting to data source…",
    restarting: "Restarting data source…",
    missing: "No data source connected. Controls are off.",
    disconnected: "Data source disconnected. Controls are off and values may be out of date.",
    error: "Data source error. Controls are off and values may be out of date.",
    unknown: "Connection status unavailable. Values may be out of date.",
};

// One compact row: the dashboard below shares its height with this notice.
const DashboardSourceNotice: FC<DashboardSourceNoticeProps> = ({ home }) => {
    const { colors } = useTheme().current;
    const router = useRouter();
    const status = dataSourceStatus(home);
    if (status === "ready") return null;

    const blocked = blocksCommands(status);
    const missing = status === "missing";
    const color = status === "error" ? colors.error : colors.authForeground;
    const StatusIcon = status === "error" ? CircleAlert : blocked ? Unplug : Info;
    return (
        <View style={[styles.notice, { backgroundColor: colors.deviceTileSubtle }]}>
            <View
                accessible
                accessibilityRole={blocked ? "alert" : "text"}
                accessibilityLiveRegion="polite"
                style={styles.message}>
                <StatusIcon size={18} color={color} accessible={false} />
                <Text style={[styles.text, { color }]}>
                    {messages[status]}
                    {blocked && !home.isOwner ? " Contact the home owner if this continues." : ""}
                </Text>
            </View>
            {blocked && home.isOwner && (
                <Pressable
                    cssInterop={false}
                    accessibilityRole="button"
                    accessibilityLabel={missing ? "Connect data source" : "Connection details"}
                    onPress={() =>
                        missing
                            ? router.push({
                                  pathname: "home/dataSource/select",
                                  params: { homeId: home.id },
                              })
                            : router.push({
                                  pathname: "dataSource/details",
                                  params: { id: home.dataSource.id },
                              })
                    }
                    style={({ pressed }) => [styles.action, pressed && styles.pressed]}>
                    <Text style={[styles.actionText, { color: colors.authForeground }]}>
                        {missing ? "Connect" : "Details"}
                    </Text>
                </Pressable>
            )}
        </View>
    );
};

export default DashboardSourceNotice;

const styles = StyleSheet.create({
    notice: {
        minHeight: 48,
        flexDirection: "row",
        alignItems: "center",
        borderRadius: 12,
        paddingLeft: 12,
        paddingRight: 4,
    },
    message: {
        flex: 1,
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
        paddingVertical: 8,
        paddingRight: 8,
    },
    text: { flex: 1, fontSize: 14, lineHeight: 20 },
    action: { minHeight: 48, minWidth: 48, paddingHorizontal: 12, justifyContent: "center" },
    actionText: { fontSize: 14, lineHeight: 20, fontWeight: "600" },
    pressed: { opacity: 0.72 },
});
