import Button from "@/components/common/Button";
import EnhancedHorizontalSelector, { Option } from "@/components/common/EnhancedHorizontalSelector";
import ImageButton from "@/components/common/ImageButton";
import Loading from "@/components/common/Loading";
import DashboardView from "@/components/device/dashboards/DashboardView";
import { useDashboards } from "@/contexts/custom/DashboardProvider";
import { useLocalSearchParams } from "expo-router";
import React, { useEffect } from "react";
import { View, StyleSheet } from "react-native";

function Device() {
    const { deviceId } = useLocalSearchParams();
    const dashboards = useDashboards();

    const setCurrentDashboard = (dashboard: Option) => {
        dashboards.setCurrentDashboard(dashboard.id);
        console.info("[Dashboards] Current Dashboard Changed: ", dashboard);
    };

    const addDashboardClicked = () => {
        console.info("[Dashboards] Add Dashboard Clicked.");
    };

    const addWidgetClicked = () => {
        console.info("[Dashboards] Add Widget Clicked.");
    };

    const manageWidgetClicked = () => {
        console.info("[Dashboards] Manage Widget Clicked.");
    };

    useEffect(() => {
        let id = deviceId as string;
        dashboards.setDeviceId(id);

        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    if (dashboards.dashboards.length === 0) {
        if (dashboards.loading) {
            return <Loading />;
        }

        return (
            <View style={{ flex: 1, paddingTop: 15, paddingHorizontal: 15 }}>
                <Button
                    name="Create First Dashboard"
                    onPress={addDashboardClicked}
                    loading={false}
                />
            </View>
        );
    }

    const options = dashboards.dashboards.map((d) => ({ id: d.id, name: d.name }));

    return (
        <View style={styles.container}>
            <EnhancedHorizontalSelector
                options={options}
                selected={options.find((o) => o.id === dashboards.currentDashboardId)!}
                onSelect={setCurrentDashboard}
                margin={{ top: 0, left: 15, right: 15, bottom: 15 }}
            />

            <View style={{ flex: 1, alignItems: "center" }}>
                <DashboardView />
            </View>

            <View
                style={{
                    position: "absolute",
                    bottom: 0,
                    marginBottom: 15,
                    alignItems: "center",
                    width: "100%",
                    flexDirection: "row",
                    paddingLeft: 15,
                }}>
                <ImageButton icon="apps-outline" size={40} onPress={manageWidgetClicked} />
            </View>

            <View
                style={{
                    position: "absolute",
                    bottom: 0,
                    marginBottom: 15,
                    alignItems: "center",
                    width: "100%",
                    justifyContent: "flex-end",
                    flexDirection: "row",
                    paddingRight: 15,
                }}>
                <ImageButton icon="add-outline" size={40} onPress={addWidgetClicked} />
            </View>
        </View>
    );
}

export default Device;

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: "transparernt",
        display: "flex",
        flexDirection: "column",
    },
});
