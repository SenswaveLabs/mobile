import React, { useState } from "react";
import { Pressable } from "react-native";
import Text from "@/components/common/Text";
import Loading from "@/components/common/Loading";
import { useTheme } from "@/contexts/ThemeProvider";
import { useHttpClient } from "@/contexts/HttpClientProvider";
import { CalculatedWidget } from "../../dashboards/DashboardView";

interface ButtonWidgetProps {
    operations: () => void;
    widget: CalculatedWidget;
    disabled: boolean;
}

export default function ButtonWidget({ widget, operations, disabled }: ButtonWidgetProps) {
    const httpClient = useHttpClient();
    const theme = useTheme();
    const [loading, setLoading] = useState(false);

    const action = async () => {
        if (loading) {
            console.warn("[Button Widget] Action already in progress.");
            return;
        }

        setLoading(true);

        const result = await httpClient.post(`v1/devices/widgets/${widget.id}/action`, {
            value: "",
        });

        if (result.isSuccess) {
            console.info("[Button Widget] Action sent successfully.");
        } else {
            const response = await result.response!.text();
            console.error("[Button Widget] Failed to send action.", response);
        }

        setLoading(false);
    };

    if (loading) return <Loading size={32} useBackgroundColor={false} />;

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
            onPress={action}
            onLongPress={operations}>
            <Text size={"medium"} color={"onPrimary"}>
                {widget?.name}
            </Text>
        </Pressable>
    );
}
