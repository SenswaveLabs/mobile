import { useTheme } from "@/contexts/ThemeProvider";
import React, { FC } from "react";
import { View, ActivityIndicator, StyleSheet } from "react-native";

interface SenswaveLoadingProperties {
    size?: number;
    useBackgroundColor?: boolean;
}

const Loading: FC<SenswaveLoadingProperties> = ({ size = 72, useBackgroundColor = true }) => {
    const theme = useTheme();

    const backgroundColor = useBackgroundColor ? theme.current.colors.background : "transparent";

    return (
        <View style={[styles.container, { backgroundColor: backgroundColor }]}>
            <ActivityIndicator size={size} color={theme.current.colors.textOnPrimary} />
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
    },
});

export default Loading;
