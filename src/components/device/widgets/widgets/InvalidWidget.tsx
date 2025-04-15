import React from "react";
import { Pressable } from "react-native";
import Text from "@/components/common/Text";
import { CalculatedWidget } from "../../dashboards/GridDashboardView";

interface InvalidWidgetProps {
    widget: CalculatedWidget;
    operations: (id: string) => void;
}

export default function InvalidWidget({ operations, widget }: InvalidWidgetProps) {
    return (
        <Pressable
            style={{ alignItems: "center", justifyContent: "center", borderRadius: 8 }}
            onPress={() => operations(widget.id)}>
            <Text size={"medium"} color={"error"}>
                Invalid Widget Type
            </Text>
        </Pressable>
    );
}
