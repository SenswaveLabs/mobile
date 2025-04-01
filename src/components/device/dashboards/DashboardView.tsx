import { View, StyleSheet } from "react-native";
import React from "react";
import Text from "@/components/common/Text";
import Loading from "@/components/common/Loading";
import GridDashboardView from "./GridDashboardView";
import { useDevice } from "@/contexts/custom/DeviceProvider";

export type DashboardDto = {
    id: string;
    name: string;
    icon: string;
    type: "grid";
    configuration: any;
};

export interface DashboardViewProps {
    dashboardId: string;
}

function DashboardView() {
    const dashboards = useDevice();

    if (dashboards.loading) {
        return <Loading />;
    }

    if (dashboards.currentDashboardId === "" || dashboards.currentDashboard === undefined) {
        return (
            <View style={styles.container}>
                <Text size={"medium"} color={"onPrimary"}>
                    Failed to fetch dashboard please refresh.
                </Text>
            </View>
        );
    }

    if (dashboards.currentDashboard!.type === "grid") {
        return <GridDashboardView />;
    }

    return (
        <View style={{ ...styles.container, alignContent: "center", justifyContent: "center" }}>
            <Text size={"medium"} color={"onPrimary"}>
                Dashboard type not supported. {dashboards.currentDashboard!.type}
            </Text>
        </View>
    );
}

export default DashboardView;

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
});
