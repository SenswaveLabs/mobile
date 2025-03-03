import React from "react";
import { View, Text } from "react-native";
import { DashboardDto } from "./DashboardView";

interface GridDashboardViewProps {
    dashbaoard: DashboardDto;
}

export default function GridDashboardView({ dashbaoard }: GridDashboardViewProps) {
    return (
        <View style={{ flex: 1, display: "flex" }}>
            <View>
                <Text>Grid dashboard {dashbaoard.name}.</Text>
            </View>
        </View>
    );
}
