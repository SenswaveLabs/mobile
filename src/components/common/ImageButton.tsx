import React, { FC } from "react";
import {
    StyleSheet,
    GestureResponderEvent,
    View,
    Pressable,
    ActivityIndicator,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { shadowStyles } from "@/styles/shadowStyles";
import { useTheme } from "@/contexts/ThemeProvider";

interface ImageButtonProps {
    type?: "default" | "alternative" | "outlined";
    marginStyles?: {
        marginTop?: number;
        marginBottom?: number;
        marginLeft?: number;
        marginRight?: number;
    };
    loading?: boolean;
    size?: number;
    onPress?: (e: GestureResponderEvent) => void;
    icon?: keyof typeof Ionicons.glyphMap;
    color?: string;
    additionalStyles?: any;
}

const ImageButton: FC<ImageButtonProps> = ({
    type = "default",
    marginStyles = {
        marginTop: 0,
        marginBottom: 0,
        marginLeft: 0,
        marginRight: 0,
    },
    loading = false,
    size = 32,
    onPress,
    color,
    icon = "chevron-back-outline",
    additionalStyles,
}) => {
    const theme = useTheme();

    let backgroundColor =
        type === "alternative" ? theme.current.colors.secondary : theme.current.colors.primary;

    if (color) {
        backgroundColor = color;
    }

    const buttonStyles = {
        borderColor: type === "outlined" ? theme.current.colors.secondary : "transparent",
        backgroundColor: backgroundColor,
        ...marginStyles,
        ...styles.button,
    };
    const iconColor =
        type === "alternative"
            ? theme.current.colors.textOnSecondary
            : theme.current.colors.textOnPrimary;

    return (
        <Pressable
            style={({ pressed }) => [
                buttonStyles,
                pressed && styles.buttonPressed,
                shadowStyles.default,
                additionalStyles,
            ]}
            onPress={!loading ? onPress : undefined}>
            <View style={styles.iconContainer}>
                {loading ? (
                    <ActivityIndicator size={size} color={iconColor} />
                ) : (
                    //TODO: Icon component
                    <Ionicons
                        size={size}
                        name={icon}
                        style={styles.icon}
                        color={theme.current.colors.textOnPrimary}
                    />
                )}
            </View>
        </Pressable>
    );
};

export default ImageButton;

const styles = StyleSheet.create({
    button: {
        alignSelf: "flex-start",
        margin: 0,
        padding: 6,
        borderRadius: 12,
        borderWidth: 1.5,
    },
    iconContainer: {
        alignItems: "center",
        justifyContent: "center",
        padding: 0,
        margin: 0,
    },
    icon: {
        alignItems: "center",
        justifyContent: "center",
    },
    buttonPressed: {
        opacity: 0.8,
        transform: [{ scale: 0.97 }],
    },
});
