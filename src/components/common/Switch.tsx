import React from "react";
import { Pressable, StyleSheet } from "react-native";
import Animated, {
    interpolate,
    interpolateColor,
    useAnimatedStyle,
    useSharedValue,
    withTiming,
} from "react-native-reanimated";

import { ViewStyle } from "react-native";
import { useTheme } from "@/contexts/ThemeProvider";

interface SwitchProps {
    value: { value: boolean };
    onPress: () => void;
    style?: ViewStyle;
    duration?: number;
    orientation: "horizontal" | "vertical";
    disabled?: boolean;
}

export const Switch = ({
    value,
    onPress,
    style = {} as ViewStyle,
    duration = 400,
    orientation = "horizontal",
    disabled = false,
}: SwitchProps) => {
    const theme = useTheme();

    const height = useSharedValue(0);
    const width = useSharedValue(0);

    const trackAnimatedStyle = useAnimatedStyle(() => {
        const color = interpolateColor(
            value.value! ? 1 : 0,
            [0, 1],
            [theme.current.colors.error, theme.current.colors.success],
        );
        const colorValue = withTiming(color, { duration });

        return {
            backgroundColor: colorValue,
            borderRadius: height.value / 2,
        };
    });

    const thumbAnimatedStyle = useAnimatedStyle(() => {
        const moveValue = interpolate(Number(value.value), [0, 1], [0, width.value - height.value]);
        const translateValue = withTiming(moveValue, { duration });

        return {
            transform: [{ translateX: translateValue }],
            borderRadius: height.value / 2,
        };
    });

    const orientationStyle =
        orientation === "horizontal" ? {} : { transform: [{ rotate: "-90deg" }] };

    const onSwitchPressed = () => {
        if (disabled) return;

        value.value = !value.value;
        onPress();
    };

    return (
        <Pressable onPress={onSwitchPressed} style={orientationStyle}>
            <Animated.View
                onLayout={(e) => {
                    height.value = e.nativeEvent.layout.height;
                    width.value = e.nativeEvent.layout.width;
                }}
                style={[switchStyles.track, style, trackAnimatedStyle]}>
                <Animated.View
                    style={[
                        switchStyles.thumb,
                        thumbAnimatedStyle,
                        { backgroundColor: theme.current.colors.secondary },
                    ]}></Animated.View>
            </Animated.View>
        </Pressable>
    );
};

const switchStyles = StyleSheet.create({
    track: {
        alignItems: "flex-start",
        width: 100,
        height: 40,
        padding: 5,
    },
    thumb: {
        height: "100%",
        aspectRatio: 1,
    },
});
