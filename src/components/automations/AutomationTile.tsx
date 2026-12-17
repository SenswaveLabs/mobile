import React, { FC, useEffect, useState } from "react";
import { Pressable, StyleSheet, Text as NativeText, useWindowDimensions, View } from "react-native";
import { useTheme } from "@/contexts/ThemeProvider";
import Icon from "@/components/common/Icon";
import { useRouter } from "expo-router";
import { homeTileStyles } from "@/components/common/homeTile";
import SwitchDeviceTile from "@/components/device/tile/SwitchDeviceTile";

interface AutomationTileProps {
    automationId: string;
    automationIcon: string;
    automationName: string;
    automationIsEnabled?: boolean;
    automationRequiresReview?: boolean;

    isPressDisabled: boolean;
    variant?: "list" | "grid";
    separator?: boolean;
    /** Shown only to owners/managers; viewers get the status line alone. */
    onToggle?: (next: boolean) => void;
    togglePending?: boolean;
}

const AutomationTile: FC<AutomationTileProps> = ({
    automationId,
    automationIcon,
    automationName,
    automationIsEnabled,
    automationRequiresReview = false,
    isPressDisabled,
    variant = "list",
    separator = false,
    onToggle,
    togglePending = false,
}: AutomationTileProps) => {
    const { colors } = useTheme().current;
    const router = useRouter();
    const enabled = automationIsEnabled === true;
    const statusLabel = enabled ? "Enabled" : "Disabled";

    const { width, fontScale } = useWindowDimensions();

    // Like device tiles, show progress only when saving is noticeably slow.
    const [slow, setSlow] = useState(false);
    useEffect(() => {
        if (!togglePending) return;
        const spinner = setTimeout(() => setSlow(true), 300);
        return () => {
            clearTimeout(spinner);
            setSlow(false);
        };
    }, [togglePending]);

    const onPress = () => {
        if (isPressDisabled) return;
        router.push({ pathname: "automation/details", params: { automationId } });
    };

    const status = (
        <View style={styles.statusDescription}>
            <View
                style={[
                    styles.statusDot,
                    { backgroundColor: enabled ? colors.success : colors.authMuted },
                ]}
            />
            <NativeText style={[styles.statusText, { color: colors.authMuted }]}>
                {statusLabel}
            </NativeText>
            {automationRequiresReview && (
                <View style={styles.review}>
                    <Icon icon="alert-circle-outline" size={14} color="error" />
                    <NativeText style={[styles.statusText, { color: colors.error }]}>
                        Needs review
                    </NativeText>
                </View>
            )}
        </View>
    );

    const list = variant === "list";
    const horizontal = list && width >= 360 && fontScale < 1.25;

    return (
        <View
            style={[
                homeTileStyles.tile,
                {
                    backgroundColor: list ? "transparent" : colors.deviceTileSurface,
                    borderColor: colors.deviceTileBorder,
                },
                list && homeTileStyles.listTile,
                list && { borderBottomWidth: separator ? 1 : 0 },
                horizontal && homeTileStyles.horizontal,
            ]}>
            <Pressable
                cssInterop={false}
                accessibilityRole="button"
                accessibilityLabel={`${automationName}, ${statusLabel}${automationRequiresReview ? ", Needs review" : ""}`}
                disabled={isPressDisabled}
                onPress={onPress}
                style={({ pressed }) => [
                    homeTileStyles.main,
                    !!onToggle && homeTileStyles.controlMain,
                    list && homeTileStyles.listMain,
                    horizontal && homeTileStyles.horizontalMain,
                    pressed && homeTileStyles.pressed,
                ]}>
                <View style={[homeTileStyles.top, horizontal && homeTileStyles.listTop]}>
                    <Icon icon={automationIcon} size={list ? 22 : 20} color="brand" />
                    <View style={homeTileStyles.identity}>
                        <NativeText
                            style={[
                                homeTileStyles.name,
                                list && homeTileStyles.listName,
                                { color: colors.authForeground },
                            ]}>
                            {automationName}
                        </NativeText>
                        {status}
                    </View>
                </View>
            </Pressable>
            {onToggle && (
                <View
                    style={[
                        homeTileStyles.control,
                        list && homeTileStyles.listControl,
                        horizontal && homeTileStyles.horizontalControl,
                    ]}>
                    <SwitchDeviceTile
                        name={automationName}
                        action={{
                            value: enabled,
                            pending: togglePending,
                            feedback: togglePending && slow ? "spinner" : "none",
                            send: onToggle,
                        }}
                        disablePress={isPressDisabled}
                        showValue={false}
                        layout={horizontal ? "list" : "grid"}
                    />
                </View>
            )}
        </View>
    );
};

export default AutomationTile;

const styles = StyleSheet.create({
    statusDescription: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 6 },
    review: { flexDirection: "row", alignItems: "center", gap: 4 },
    statusDot: { width: 8, height: 8, borderRadius: 4 },
    statusText: { fontSize: 12, lineHeight: 18 },
});
