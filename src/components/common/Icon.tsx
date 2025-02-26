import React, { FC } from "react";
import { StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "@/contexts/ThemeProvider";

export type IconColor =
    | "onPrimary"
    | "error"
    | "warning"
    | "success"
    | "error"
    | "onBackground"
    | "onSecondary";

interface IconProps {
    icon: string;
    size: number;
    color?: IconColor;
    style?: object;
}

const Icon: FC<IconProps> = ({ icon, size, color = "textOnPrimary", style }) => {
    const theme = useTheme();

    const calculateIconColor = (color: string) => {
        switch (color) {
            case "onPrimary":
                return theme.current.colors.textOnPrimary;
            case "error":
                return theme.current.colors.error;
            case "warning":
                return theme.current.colors.warning;
            case "success":
                return theme.current.colors.success;
            case "onSecondary":
                return theme.current.colors.textOnSecondary;
            default:
                return theme.current.colors.textOnBackground;
        }
    };

    return (
        <Ionicons
            size={size}
            name={icon as keyof typeof Ionicons.glyphMap}
            style={[styles.icon, style]}
            color={calculateIconColor(color)}
        />
    );
};

export default Icon;

const styles = StyleSheet.create({
    icon: {
        alignItems: "center",
        justifyContent: "center",
    },
});
