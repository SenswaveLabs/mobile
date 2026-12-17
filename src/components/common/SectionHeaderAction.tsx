import React, { FC, ReactNode, Ref } from "react";
import { Pressable, StyleSheet, Text as NativeText, type ViewInstance } from "react-native";
import { useTheme } from "@/contexts/ThemeProvider";

interface SectionHeaderActionProps {
    label: string;
    accessibilityLabel: string;
    icon: ReactNode;
    disabled?: boolean;
    busy?: boolean;
    onPress: () => void;
    /** Lets a screen move accessibility focus here. */
    buttonRef?: Ref<ViewInstance>;
}

const SectionHeaderAction: FC<SectionHeaderActionProps> = ({
    label,
    accessibilityLabel,
    icon,
    disabled = false,
    busy = false,
    onPress,
    buttonRef,
}) => {
    const { colors } = useTheme().current;
    return (
        <Pressable
            ref={buttonRef}
            cssInterop={false}
            accessibilityRole="button"
            accessibilityLabel={accessibilityLabel}
            accessibilityState={{ disabled, busy }}
            disabled={disabled}
            onPress={onPress}
            android_ripple={{ color: colors.authBorder }}
            style={({ pressed }) => [styles.action, pressed && styles.pressed]}>
            {icon}
            <NativeText style={[styles.label, { color: colors.authForeground }]}>
                {label}
            </NativeText>
        </Pressable>
    );
};

export default SectionHeaderAction;

const styles = StyleSheet.create({
    action: {
        minWidth: 72,
        minHeight: 48,
        maxWidth: "100%",
        flexShrink: 1,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: 6,
        paddingHorizontal: 8,
        borderRadius: 8,
    },
    label: { flexShrink: 1, fontSize: 14, lineHeight: 20, fontWeight: "600" },
    pressed: { opacity: 0.72 },
});
