import { useTheme } from "@/contexts/ThemeProvider";
import { shadowStyles } from "@/styles/shadowStyles";
import React, { FC } from "react";
import { StyleSheet, Pressable, ActivityIndicator } from "react-native";
import Text from "./Text";

interface ButtonPropertiess {
    name: string;
    loading: boolean;
    onPress: (e: any) => void;
    type?: "default" | "alternative" | "outlined";
    marginStyles?: {
        marginTop?: number;
        marginBottom?: number;
        marginkLeft?: number;
        marginRight?: number;
    };
}

const SenswaveButton: FC<ButtonPropertiess> = ({
    name,
    loading,
    onPress,
    type = "default",
    marginStyles = {
        marginTop: 0,
        marginBottom: 0,
        marginkLeft: 0,
        marginRight: 0,
    },
}) => {
    const theme = useTheme();

    const buttonStyles = {
        borderColor: type === "outlined" ? theme.current.colors.secondary : "transparent",
        backgroundColor:
            type === "alternative" ? theme.current.colors.secondary : theme.current.colors.primary,
        ...marginStyles,
        ...styles.button,
    };

    return (
        <Pressable
            style={({ pressed }) => [
                buttonStyles,
                pressed && styles.buttonPressed,
                shadowStyles.default,
            ]}
            onPress={!loading ? onPress : undefined}>
            {loading ? (
                <ActivityIndicator
                    size={36}
                    color={
                        type === "alternative"
                            ? theme.current.colors.textOnSecondary
                            : theme.current.colors.textOnPrimary
                    }
                />
            ) : (
                <Text
                    bold={true}
                    size="large"
                    color={type === "alternative" ? "onSecondary" : "onPrimary"}>
                    {name}
                </Text>
            )}
        </Pressable>
    );
};

export default SenswaveButton;

const styles = StyleSheet.create({
    button: {
        width: "100%",
        margin: 0,
        padding: 0,
        borderRadius: 12,
        borderWidth: 1.5,
        alignItems: "center",
        justifyContent: "center",
        height: 54,
    },
    buttonPressed: {
        opacity: 0.8,
        transform: [{ scale: 0.97 }],
    },
});
