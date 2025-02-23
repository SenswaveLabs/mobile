import React, { FC } from "react";
import { StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "@/contexts/ThemeProvider";

interface IconProps {
    icon: keyof typeof Ionicons.glyphMap;
    size: number;
    color?: "textOnPrimary" | "error" | "onBackground";
}

const Icon: FC<IconProps> = ({ icon, size, color = "textOnPrimary" }) => {
    const theme = useTheme();

    const calculateIconColor = (color: string) => {
        switch (color) {
            case "textOnPrimary":
                return theme.current.colors.textOnPrimary;
            case "error":
                return theme.current.colors.error;
            default:
                return theme.current.colors.textOnBackground;
        }
    };

    return (
        <Ionicons size={size} name={icon} style={styles.icon} color={calculateIconColor(color)} />
    );
};

export default Icon;

const styles = StyleSheet.create({
    icon: {
        alignItems: "center",
        justifyContent: "center",
    },
});
