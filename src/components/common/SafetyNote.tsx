import { useTheme } from "@/contexts/ThemeProvider";
import { FC } from "react";
import { View, ViewProps } from "react-native";
import Text from "./Text";

interface SafetyNoteProps extends ViewProps {
    text: string;
    numberOfLines?: number;
    ellipsizeMode?: "head" | "middle" | "tail" | "clip";
}

const SafetyNote: FC<SafetyNoteProps> = ({ 
    text, 
    style,
    numberOfLines = 3,
    ellipsizeMode = "tail",
    ...props }) => {
    const theme = useTheme()

    return (
        <View style={[{ width: "100%", paddingHorizontal: 12 }, style]} {...props}>
            <View style={{
                width: "100%",
                borderColor: theme.current.colors.info,
                backgroundColor: theme.current.colors.info + "14",
                paddingHorizontal: 8,
                paddingVertical: 5,
                borderWidth: 2,
                borderRadius: 12
            }}>
                <Text size={"small"} color={"info"} numberOfLines={numberOfLines} ellipsizeMode={ellipsizeMode} >{text}</Text>
            </View>
        </View>
    )
};

export default SafetyNote;
