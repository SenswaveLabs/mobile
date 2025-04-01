import Button from "@/components/common/Button";
import EnhancedHorizontalSelector, { Option } from "@/components/common/EnhancedHorizontalSelector";
import ImageButton from "@/components/common/ImageButton";
import Loading from "@/components/common/Loading";
import DashboardView from "@/components/device/dashboards/DashboardView";
import { useDevice } from "@/contexts/custom/DeviceProvider";
import { useMenu } from "@/contexts/MenuProvider";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect } from "react";
import { View, StyleSheet } from "react-native";

function Device() {
    const { deviceId } = useLocalSearchParams();
    const dashboards = useDevice();
    const router = useRouter();
    const menu = useMenu();

    const setCurrentDashboard = (dashboard: Option) => {
        dashboards.setCurrentDashboardId(dashboard.id);
    };

    const addDashboardClicked = () => {
        console.info("[Dashboards] Add Dashboard Clicked.");
        router.push({ pathname: "device/dashboard/add", params: { deviceId: deviceId } });
    };

    const editDashboardClicked = () => {
        console.info("[Dashboards] Edit dashboard clicked: " + dashboards.currentDashboardId);
        router.push({
            pathname: "device/dashboard/details",
            params: { dashboardId: dashboards.currentDashboardId },
        });
    };

    const manageWidgetClicked = () => {
        console.info("[Dashboards] Manage Widget Clicked.");
    };

    const operationsClicked = () => {
        console.info("[Dashboards] Operations Clicked.");
        router.push({ pathname: "device/operation/list" });
    };

    const widgetClicked = () => {
        console.info("[Dashboards] Widget Clicked.");
        router.push({ pathname: "device/widget/list" });
    };

    const deviceDetailsClicked = () => {
        console.info("[Dashboards] Device Details Clicked.");
        router.push({ pathname: "device/details", params: { deviceId: deviceId } });
    };

    useEffect(() => {
        let id = deviceId as string;
        dashboards.setDeviceId(id);

        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    useFocusEffect(() => {
        console.info("[Dashboards] Focused.");

        let menuOptions = [
            {
                name: "Add Dashboard",
                onPress: addDashboardClicked,
            },
            {
                name: "Device Operations",
                onPress: operationsClicked,
            },
            {
                name: "Device Widgets",
                onPress: widgetClicked,
            },
            {
                name: "Device Details",
                onPress: deviceDetailsClicked,
            },
        ];

        if (dashboards.currentDashboardId !== "") {
            menuOptions.push({
                name: "Edit Dashboard",
                onPress: editDashboardClicked,
            });
        }

        menu.initialize(menuOptions);
    });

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
