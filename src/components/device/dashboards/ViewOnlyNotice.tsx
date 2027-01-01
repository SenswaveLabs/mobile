import { Text } from "@/components/ui/text";
import { useTheme } from "@/contexts/ThemeProvider";
import { Eye } from "lucide-react-native";
import React, { FC } from "react";
import { StyleSheet, View } from "react-native";

/** Explains disabled controls to a person who may only see the device. */
const ViewOnlyNotice: FC = () => {
    const { colors } = useTheme().current;
    return (
        <View
            accessible
            accessibilityRole="text"
            style={[styles.notice, { backgroundColor: colors.deviceTileSubtle }]}>
            <Eye size={18} color={colors.authForeground} accessible={false} />
            <Text style={[styles.text, { color: colors.authForeground }]}>
                You can only view this device. The home owner can let you control it.
            </Text>
        </View>
    );
};

export default ViewOnlyNotice;

const styles = StyleSheet.create({
    notice: {
        minHeight: 48,
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
        borderRadius: 12,
        paddingHorizontal: 12,
        paddingVertical: 8,
    },
    text: { flex: 1, fontSize: 14, lineHeight: 20 },
});
