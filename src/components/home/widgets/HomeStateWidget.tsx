import Button from "../../common/Button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useHomes } from "@/contexts/domain/HomeProvider";
import { useTheme } from "@/contexts/ThemeProvider";
import { dataSourceStatus } from "@/utils/dataSourceStatus";
import { useRouter } from "expo-router";
import { CircleAlert, Info, Unplug } from "lucide-react-native";
import React, { FC } from "react";
import { StyleSheet, Text, View } from "react-native";

const pendingCopy = {
    checking: "Checking connection…",
    connecting: "Connecting to data source…",
    restarting: "Restarting data source…",
};

const HomeStateWidget: FC = () => {
    const { current: home } = useHomes();
    const { colors } = useTheme().current;
    const router = useRouter();
    if (!home) return null;

    const source = home.dataSource;
    const sourceId = source?.id;
    const status = dataSourceStatus(home);
    if (status === "ready") return null;

    if (status === "checking" || status === "connecting" || status === "restarting")
        return (
            <Text
                accessible
                accessibilityRole="text"
                accessibilityLiveRegion="polite"
                style={[styles.pending, { color: colors.authMuted }]}>
                {pendingCopy[status]}
            </Text>
        );

    const missing = status === "missing";
    const disconnected = status === "disconnected";
    const error = status === "error";
    const copy = missing
        ? `No data source connected. ${home.isOwner ? "Connect a data source to add devices." : "Ask the home owner to connect a data source."}`
        : error
          ? "Data source error. Device values may be out of date."
          : disconnected
            ? "Data source disconnected. Device values may be out of date."
            : "Connection status unavailable. Device values may be out of date.";
    const needsOwner = !home.isOwner && (error || disconnected);
    const message = needsOwner ? `${copy} Contact the home owner if this continues.` : copy;
    const canAct = home.isOwner && (missing || disconnected || error);

    return (
        <View style={styles.feedback}>
            <Alert
                variant={error ? "destructive" : undefined}
                icon={error ? CircleAlert : disconnected ? Unplug : Info}
                accessibilityRole="alert"
                accessibilityLiveRegion="polite">
                <AlertDescription>{message}</AlertDescription>
            </Alert>
            {canAct && (
                <Button
                    name={missing ? "Connect data source" : "Connection details"}
                    type="brand-outline"
                    loading={false}
                    onPress={() => {
                        if (sourceId) {
                            router.push({
                                pathname: "dataSource/details",
                                params: { id: sourceId },
                            });
                            return;
                        }
                        router.push({
                            pathname: "home/dataSource/select",
                            params: { homeId: home.id },
                        });
                    }}
                />
            )}
        </View>
    );
};

export default HomeStateWidget;

const styles = StyleSheet.create({
    feedback: { gap: 12 },
    pending: { fontSize: 14, lineHeight: 20 },
});
