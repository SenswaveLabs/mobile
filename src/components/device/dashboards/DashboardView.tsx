import { View, StyleSheet } from "react-native";
import React, { useEffect, useState } from "react";
import { useHttpClient } from "@/contexts/HttpClientProvider";
import Text from "@/components/common/Text";
import Loading from "@/components/common/Loading";
import GridDashboardView from "./GridDashboardView";

export type DashboardDto = {
    id: string;
    name: string;
    icon: string;
    type: string;
    configuration: any;
};

export interface DashboardViewProps {
    dashboardId: string;
}

function DashboardView({ dashboardId }: DashboardViewProps) {
    const httpClient = useHttpClient();
    const [loading, setLoading] = useState(true);
    const [dashboard, setDashboard] = useState<DashboardDto | null>(null);

    useEffect(() => {
        const getDashboard = async () => {
            const result = await httpClient.get(`v1/devices/dashboards/${dashboardId}`);

            if (result.isSuccess) {
                const content = (await result.response!.json()) as DashboardDto;
                setDashboard(content);
            } else {
                console.error("Failed to fetch dashboard.");
            }

            setLoading(false);
        };

        getDashboard();

        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    if (loading) {
        return <Loading />;
    }

    console.log(dashboard);

    if (!dashboard) {
        return (
            <View style={styles.container}>
                <Text size={"medium"} color={"onPrimary"}>
                    Failed to fetch dashboard please refresh.
                </Text>
            </View>
        );
    }

    if (dashboard!.type === "grid") {
        return <GridDashboardView dashbaoard={dashboard!} />;
    }

    return (
        <View style={styles.container}>
            <Text size={"medium"} color={"onPrimary"}>
                Dashboard type not supported. {dashboard!.type}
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
