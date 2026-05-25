import Button from "@/components/common/Button";
import Text from "@/components/common/Text";
import EnhancedHorizontalSelector, { Option } from "@/components/common/EnhancedHorizontalSelector";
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
        console.info("[Device Page] Add Dashboard Clicked.");
        router.push({ pathname: "device/dashboard/add", params: { deviceId: deviceId } });
    };

    const editDashboardClicked = () => {
        console.info("[Device] Edit dashboard clicked: " + dashboards.currentDashboardId);
        router.push({
            pathname: "device/dashboard/details",
            params: { dashboardId: dashboards.currentDashboardId },
        });
    };

    const operationsClicked = () => {
        console.info("[Device Page] Operations Clicked.");
        router.push({ pathname: "device/operation/list" });
    };

    const widgetClicked = () => {
        console.info("[Device Page] Widget Clicked.");
        router.push({ pathname: "device/widget/list" });
    };

    const deviceDetailsClicked = () => {
        console.info("[Device Page] Device Details Clicked.");
        router.push({ pathname: "device/details", params: { deviceId: deviceId } });
    };

    useEffect(() => {
        const fetchDeviceData = async () => {
            const id = deviceId as string;
            dashboards.setDeviceId(id);
        };

        fetchDeviceData();

        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    useFocusEffect(() => {
        console.info("[Device Page] Focused.");

        const menuOptions = [
            {
                id: "DeviceWidgets",
                name: "Opertaions & Widgets",
                onPress: widgetClicked,
            },
            {
                id: "DeviceDetalis",
                name: "Details",
                onPress: deviceDetailsClicked,
            },
            {
                id: "DeviceAddDash",
                name: "Add Dashboard",
                onPress: addDashboardClicked,
            },
        ];

        if (dashboards.currentDashboardId !== "") {
            menuOptions.push({
                id: "DeviceEditDash",
                name: "Edit Dashboard",
                onPress: editDashboardClicked,
            });
        }

        menu.initialize(menuOptions);
    });

    if (dashboards.loading) {
        return <Loading />;
    }

    if (dashboards.dashboards.length === 0) {
        return (
            <View style={{ flex: 1, paddingHorizontal: 24, paddingBottom: 32 }}>
                <View
                    style={{
                        flex: 1,
                        alignItems: "center",
                        justifyContent: "center",
                        paddingHorizontal: 8,
                    }}>
                    <Text
                        size="title"
                        color="onBackground"
                        bold
                        style={{ textAlign: "center", marginBottom: 16 }}>
                        No Dashboard
                    </Text>
                    <Text
                        size="medium"
                        color="onBackground"
                        style={{ textAlign: "center", opacity: 0.7 }}>
                        No dashboard created yet. Add one to organize and display your device data.
                    </Text>
                </View>
                <View style={{ width: "100%", paddingTop: 16 }}>
                    <Button
                        name="Create First Dashboard"
                        onPress={addDashboardClicked}
                        loading={false}
                    />
                </View>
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

            <View style={{ flex: 1 }}>
                <DashboardView />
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
