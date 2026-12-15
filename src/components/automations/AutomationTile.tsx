import React, { FC } from "react";
import { Pressable, StyleSheet, Text as NativeText, View } from "react-native";
import { useTheme } from "@/contexts/ThemeProvider";
import Icon from "@/components/common/Icon";
import { useRouter } from "expo-router";
import { Switch } from "@/components/common/Switch";

interface AutomationTileProps {
    automationId: string;
    automationIcon: string;
    automationName: string;
    automationIsEnabled?: boolean;

    isPressDisabled: boolean;
    variant?: "list" | "grid";
    separator?: boolean;
    /** Shown only to owners/managers; viewers keep the read-only status line. */
    onToggle?: (next: boolean) => void;
    togglePending?: boolean;
}

const AutomationTile: FC<AutomationTileProps> = ({
    automationId,
    automationIcon,
    automationName,
    automationIsEnabled,
    isPressDisabled,
    variant = "list",
    separator = false,
    onToggle,
    togglePending = false,
}: AutomationTileProps) => {
    const { colors } = useTheme().current;
    const router = useRouter();
    const enabled = automationIsEnabled === true;
    const statusLabel = togglePending ? "Saving…" : enabled ? "Enabled" : "Disabled";

    const onPress = () => {
        if (isPressDisabled) return;
        router.push({ pathname: "automation/details", params: { automationId } });
    };

    const status = (
        <View
            style={styles.statusDescription}
            accessibilityLiveRegion={togglePending ? "polite" : "none"}>
            <View
                style={[
                    styles.statusDot,
                    { backgroundColor: enabled ? colors.success : colors.authMuted },
                ]}
            />
            <NativeText style={[styles.statusText, { color: colors.authMuted }]}>
                {statusLabel}
            </NativeText>
        </View>
    );

    const toggle = onToggle ? (
        <View style={styles.toggle}>
            <Switch
                value={{ value: enabled }}
                onPress={() => onToggle(!enabled)}
                orientation="horizontal"
                accessibilityLabel={`${automationName} enabled`}
                disabled={isPressDisabled || togglePending}
                trackColors={{ on: colors.authPrimary, off: colors.authBorder }}
                thumbColor={enabled ? colors.authOnPrimary : colors.authFieldBackground}
                style={styles.switch}
            />
        </View>
    ) : undefined;

    const accessibilityLabel = `${automationName}, ${statusLabel}`;

    if (variant === "grid")
        return (
            <View
                style={[
                    styles.card,
                    {
                        backgroundColor: colors.deviceTileSurface,
                        borderColor: colors.deviceTileBorder,
                    },
                ]}>
                <Pressable
                    cssInterop={false}
                    accessibilityRole="button"
                    accessibilityLabel={accessibilityLabel}
                    disabled={isPressDisabled}
                    onPress={onPress}
                    style={({ pressed }) => [styles.cardMain, pressed && styles.pressed]}>
                    <Icon icon={automationIcon} size={20} color="brand" />
                    <View style={styles.cardIdentity}>
                        <NativeText style={[styles.cardName, { color: colors.authForeground }]}>
                            {automationName}
                        </NativeText>
                        {!toggle && status}
                    </View>
                </Pressable>
                {/* Own row, so the switch never narrows the name. */}
                {toggle && (
                    <View style={styles.cardFooter}>
                        {status}
                        {toggle}
                    </View>
                )}
            </View>
        );

    // List rows match Home device list rows: open, 84 dp, divider between siblings.
    return (
        <View
            style={[
                styles.row,
                { borderBottomColor: colors.deviceTileBorder },
                separator && styles.separator,
            ]}>
            <Pressable
                cssInterop={false}
                accessibilityRole="button"
                accessibilityLabel={accessibilityLabel}
                disabled={isPressDisabled}
                onPress={onPress}
                style={({ pressed }) => [styles.rowMain, pressed && styles.pressed]}>
                <Icon icon={automationIcon} size={22} color="brand" />
                <View style={styles.rowIdentity}>
                    <NativeText style={[styles.rowName, { color: colors.authForeground }]}>
                        {automationName}
                    </NativeText>
                    {status}
                </View>
            </Pressable>
            {toggle}
        </View>
    );
};

export default AutomationTile;

const styles = StyleSheet.create({
    statusDescription: { flexDirection: "row", alignItems: "center", gap: 6 },
    statusDot: { width: 8, height: 8, borderRadius: 4 },
    statusText: { fontSize: 12, lineHeight: 18 },
    toggle: { minWidth: 48, minHeight: 48, alignItems: "center", justifyContent: "center" },
    switch: { width: 52, height: 32 },
    card: {
        width: "100%",
        flex: 1,
        minHeight: 112,
        borderRadius: 12,
        borderWidth: 1,
    },
    cardFooter: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 8,
        paddingHorizontal: 12,
        paddingBottom: 4,
    },
    cardMain: { flexGrow: 1, minWidth: 0, minHeight: 48, padding: 12, gap: 10, borderRadius: 12 },
    cardIdentity: { gap: 4 },
    cardName: { fontSize: 14, lineHeight: 20, fontWeight: "600" },
    row: {
        width: "100%",
        minHeight: 84,
        paddingVertical: 14,
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
    },
    separator: { borderBottomWidth: 1 },
    rowMain: {
        flex: 1,
        minWidth: 0,
        minHeight: 48,
        flexDirection: "row",
        alignItems: "center",
        gap: 9,
    },
    rowIdentity: { flex: 1, minWidth: 0, gap: 2 },
    rowName: { fontSize: 15, lineHeight: 21, fontWeight: "600" },
    pressed: { opacity: 0.72 },
});
