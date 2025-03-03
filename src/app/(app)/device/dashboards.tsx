import Button from "@/components/common/Button";
import HorizontalSelector from "@/components/common/HorizontalSelector";
import ImageButton from "@/components/common/ImageButton";
import Loading from "@/components/common/Loading";
import DashboardView from "@/components/device/dashboards/DashboardView";
import { useHttpClient } from "@/contexts/HttpClientProvider";
import { useToast } from "@/contexts/ToastProvider";
import { ListResponse } from "@/utils/httpClient";
import { useLocalSearchParams } from "expo-router";
import React, { useEffect, useState } from "react";
import { View, StyleSheet } from "react-native";

type DashboardDto = {
    id: string;
    name: string;
    icon: string;
    type: string;
};

function Dashboards() {
    const httpCLient = useHttpClient();
    const toast = useToast();
    const { deviceId } = useLocalSearchParams();
    const [loading, setLoading] = useState(true);
    const [dashboards, setDashboards] = useState<DashboardDto[]>([]);

    const [options, setOptions] = useState<string[]>([]);
    const [current, setCurrent] = useState<string>("");

    const addDashboardClicked = () => {
        console.log("[Dashboards] Add Dashboard Clicked.");
    };

    const addWidgetClicked = () => {
        console.log("[Dashboards] Add Widget Clicked.");
    };

    const manageWidgetClicked = () => {
        console.log("[Dashboards] Manage Widget Clicked.");
    };

    useEffect(() => {
        const getDashboards = async () => {
            setLoading(true);
            const result = await httpCLient.get(
                `v1/devices/dashboards/display?deviceId=${deviceId}`,
            );

            if (result.isSuccess) {
                const content = (await result.response!.json()) as ListResponse<DashboardDto>;

                if (content.items.length > 0) {
                    const elements = content.items.map((item) => item.name) as string[];
                    setDashboards(content.items);
                    setCurrent(elements[0]);
                    setOptions(elements);
                } else {
                    setOptions([]);
                    setCurrent("");
                }
            } else if (result.statusCode === 404) {
                toast.info("Create first dashboard for device.");
            } else {
                toast.error("Failed to fetch dashboards for device.");
            }
            setLoading(false);
        };

        getDashboards();

        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    if (loading) {
        return <Loading />;
    }

    if (dashboards.length === 0) {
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

    return (
        <View style={styles.container}>
            <HorizontalSelector
                options={options}
                selected={current}
                onSelect={setCurrent}
                margin={{ top: 0, left: 15, right: 15, bottom: 15 }}
            />

            <View style={{ flex: 1, alignItems: "center" }}>
                <DashboardView dashboardId={dashboards.find((d) => d.name === current)!.id} />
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

export default Dashboards;

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: "transparernt",
        display: "flex",
        flexDirection: "column",
    },
});
