import { useTheme } from "@/contexts/ThemeProvider";
import React, { FC } from "react";
import { Text as BaseText, TextProps as BaseTextProps } from "react-native";

export type TextColor =
    | "onPrimary"
    | "onSecondary"
    | "onBackground"
    | "complementary"
    | "error"
    | "success"
    | "warning";

interface TextProps extends BaseTextProps {
    size: "small" | "medium" | "large" | "xlarge" | "title";
    color: TextColor;
    children?: React.ReactNode;
    style?: object;
    bold?: boolean;
    selectable?: boolean;
    numberOfLines?: number;
    ellipsizeMode?: "head" | "middle" | "tail" | "clip";
}

const Text: FC<TextProps> = ({
    children,
    style,
    selectable = false,
    bold = false,
    size = "medium",
    color = "onPrimary",
    numberOfLines = 3,
    ellipsizeMode = "tail",
    ...props
}) => {
    const theme = useTheme();

    const calculateFontSize = (size: string) => {
        switch (size) {
            case "small":
                return 12;
            case "medium":
                return 16;
            case "large":
                return 20;
            case "xlarge":
                return 24;
            default:
                return 30;
        }
    };

    const calculateTextColor = (color: string) => {
        switch (color) {
            case "onPrimary":
                return theme.current.colors.textOnPrimary;
            case "onSecondary":
                return theme.current.colors.textOnSecondary;
            case "complementary":
                return theme.current.colors.complementary;
            case "error":
                return theme.current.colors.error;
            case "success":
                return theme.current.colors.success;
            case "warning":
                return theme.current.colors.warning;
            default:
                return theme.current.colors.textOnBackground;
        }
    };

    return (
        <BaseText
            style={[
                style,
                {
                    color: calculateTextColor(color),
                    fontSize: calculateFontSize(size),
                    fontWeight: bold ? "bold" : "normal",
                },
            ]}
            numberOfLines={numberOfLines}
            ellipsizeMode={ellipsizeMode}
            selectable={selectable}
            {...props}>
            {children}
        </BaseText>
    );
};

export default Text;
