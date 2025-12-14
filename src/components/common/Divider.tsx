import { useTheme } from "@/contexts/ThemeProvider";
import { View, ViewProps } from "react-native";

interface DividerProps extends ViewProps {

}

const Divider = (props: DividerProps) => {
    const theme = useTheme();

    return (
        <View style={[{ paddingVertical: 15 }, props.style]}>
            <View style={{
                height: 1,
                borderRadius: 2,
                width: "100%",
                opacity: 0.5,
                backgroundColor: theme.current.colors.textOnBackground
            }} />
        </View>
    )

};

export default Divider;