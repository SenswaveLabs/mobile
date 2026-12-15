import { useRouter, type Href } from "expo-router";
import React, { FC, ReactNode } from "react";
import { Pressable, View, StyleSheet, Keyboard, Text } from "react-native";
import Icon from "../common/Icon";
import { useTheme } from "@/contexts/ThemeProvider";

interface DefaultHeaderProps {
    titlePrefix?: string;
    titleSuffix?: string;
    variant?: "brand";
    onBack?: () => void;
    backFallback?: Href;
    /** Short status line under the title, e.g. a device's room. */
    subtitle?: string;
    /** Right-aligned action such as a settings button. */
    trailing?: ReactNode;
}

const DefaultHeader: FC<DefaultHeaderProps> = ({
    titlePrefix,
    titleSuffix,
    onBack,
    backFallback = "/",
    subtitle,
    trailing,
}) => {
    const router = useRouter();
    const { colors } = useTheme().current;
    const backClicked = () => {
        Keyboard.dismiss();
        if (onBack) onBack();
        else if (!router.canGoBack()) router.replace(backFallback);
        else router.back();
    };
    return (
        <View style={[styles.header, { backgroundColor: colors.authBackground }]}>
            <Pressable
                cssInterop={false}
                accessibilityRole="button"
                accessibilityLabel="Go back"
                onPress={backClicked}
                style={({ pressed }) => [styles.back, pressed && styles.pressed]}>
                <Icon icon="arrow-back-outline" size={24} color="brand" />
            </Pressable>
            <View style={styles.titles}>
                <Text
                    accessibilityRole="header"
                    numberOfLines={2}
                    style={[styles.title, { color: colors.authForeground }]}>
                    {[titlePrefix, titleSuffix].filter(Boolean).join(" ")}
                </Text>
                {!!subtitle && (
                    <Text numberOfLines={1} style={[styles.subtitle, { color: colors.authMuted }]}>
                        {subtitle}
                    </Text>
                )}
            </View>
            {trailing}
        </View>
    );
};
export default DefaultHeader;
const styles = StyleSheet.create({
    header: {
        width: "100%",
        minHeight: 56,
        paddingHorizontal: 16,
        paddingVertical: 4,
        gap: 8,
        flexDirection: "row",
        alignItems: "center",
    },
    back: {
        minWidth: 48,
        minHeight: 48,
        // Lines the 24 dp arrow up with the 16 dp content gutter.
        marginLeft: -12,
        alignItems: "center",
        justifyContent: "center",
    },
    pressed: { opacity: 0.7, transform: [{ scale: 0.98 }] },
    titles: { flex: 1, minWidth: 0 },
    title: { fontSize: 18, lineHeight: 24, fontWeight: "600" },
    subtitle: { fontSize: 12, lineHeight: 16 },
});
