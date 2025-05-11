import { CalculatedWidget } from "../../dashboards/DashboardView";
import { Pressable } from "react-native";
import { useTheme } from "@/contexts/ThemeProvider";
import Text from "@/components/common/Text";

interface DisplayNumberWidgetProps {
    operations: () => void;
    widget: CalculatedWidget;
    disabled: boolean;
}

const DisplayNumberWidget = ({ operations, widget, disabled }: DisplayNumberWidgetProps) => {
    const theme = useTheme();

    return (
        <Pressable
            style={({ pressed }) => [
                {
                    backgroundColor: pressed ? theme.current.colors.secondary : "transparent",
                    borderRadius: 8,
                    alignContent: "center",
                    width: "100%",
                    height: "100%",
                    justifyContent: "center",
                    alignItems: "center",
                },
            ]}
            disabled={disabled}
            onPress={operations}
            onLongPress={operations}>
            {typeof widget?.configuration?.runtime?.value === "number" && (
                <Text size={"medium"} color={"onPrimary"}>
                    {widget?.configuration?.runtime?.value} {widget?.configuration?.unit ?? ""}
                </Text>
            )}

            {!(typeof widget?.configuration?.runtime?.value === "number") && (
                <Text size={"medium"} color={"onPrimary"}>
                    No value
                </Text>
            )}
        </Pressable>
    );
};

export default DisplayNumberWidget;
