import { Text } from "@/components/ui/text";
import { useTheme } from "@/contexts/ThemeProvider";
import { TriangleAlert } from "lucide-react-native";
import React, { FC } from "react";
import { StyleSheet, View } from "react-native";

const AutomationSafetyNotice: FC = () => {
    const tone = useTheme().current.colors.dataSourceStatus.warning;
    return (
        <View
            accessible
            accessibilityRole="text"
            style={[styles.notice, { backgroundColor: tone.background, borderColor: tone.border }]}>
            <TriangleAlert size={20} color={tone.foreground} accessible={false} />
            <View style={styles.message}>
                <Text style={[styles.title, { color: tone.foreground }]}>
                    Don’t automate dangerous devices
                </Text>
                <Text style={[styles.body, { color: tone.foreground }]}>
                    Results run without asking, even when no one is home. Leave out anything that
                    could cause harm if it starts on its own, such as heaters, power tools or garage
                    doors.
                </Text>
            </View>
        </View>
    );
};

export default AutomationSafetyNotice;

const styles = StyleSheet.create({
    notice: {
        width: "100%",
        flexDirection: "row",
        alignItems: "flex-start",
        gap: 12,
        padding: 12,
        borderRadius: 8,
        borderWidth: 1,
    },
    message: { flex: 1, minWidth: 0, gap: 4 },
    title: { fontSize: 14, lineHeight: 20, fontWeight: "600" },
    body: { fontSize: 14, lineHeight: 20 },
});
