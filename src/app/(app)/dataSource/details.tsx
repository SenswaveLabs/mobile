import HorizontalSelector from "@/components/common/HorizontalSelector";
import { DataSourceForm } from "@/components/dataSource/DataSourceForm";
import { useHttpClient } from "@/contexts/HttpClientProvider";
import { DataSourceDto } from "@/types/DataSourcesTypes";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import { Alert, View } from "react-native";
import { useToast } from "@/contexts/ToastProvider";
import Loading from "@/components/common/Loading";
import BrokerClient from "@/components/dataSource/brokers/BrokerClient";
import BrokerSubscriptions from "@/components/dataSource/subscriptions/BrokerSubscriptions";
import { useMenu } from "@/contexts/MenuProvider";

const sections: string[] = ["Details", "Client", "Subscriptions"];

function DetailsPage() {
    const toast = useToast();
    const httpClient = useHttpClient();
    const router = useRouter();
    const [loading, setLoading] = useState(false);
    const [section, setSection] = useState(sections[0]);
    const [dataSource, setDataSource] = useState<DataSourceDto | undefined>(undefined);
    const { id } = useLocalSearchParams();
    const menu = useMenu();

    const editClicked = async (values: any) => {
        setLoading(true);

        const response = await httpClient.patch("v1/datasources/brokers/" + id, values);

        if (response.isSuccess) {
            toast.success("Data source updated successfully.");
        } else {
            const content = await response.response?.text();
            console.error(content);
            toast.error("Failed to update data source.");
        }

        setLoading(false);
    };

    const deleteDataSource = async () => {
        setLoading(true);

        try {
            const response = await httpClient.delete("v1/datasources/brokers/" + id);

            if (response.isSuccess) {
                toast.success("Data source removed successfully.");
                router.back();
            } else {
                toast.httpError(response);
            }
        } finally {
            setLoading(false);
        }
    };

    const deleteClicked = () => {
        Alert.alert("Confirm Removal", `Are you sure you want to remove this data source?`, [
            { text: "Cancel", style: "cancel" },
            { text: "Remove", style: "destructive", onPress: deleteDataSource },
        ]);
    };

    useFocusEffect(() => {
        menu.initialize([
            {
                id: "DataSourceDelete",
                name: "Delete",
                onPress: deleteClicked,
            },
        ]);
    });

    useEffect(() => {
        const getDataSources = async () => {
            setLoading(true);

            const response = await httpClient.get("v1/datasources/brokers/" + id);

            if (response.isSuccess) {
                const content = (await response.response?.json()) as DataSourceDto;
                setDataSource(content);
            } else {
                toast.httpError(response);
            }

            setLoading(false);
        };

        getDataSources();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    if (loading) return <Loading />;

    return (
        <View style={{ flex: 1 }}>
            <HorizontalSelector
                options={sections}
                selected={section}
                onSelect={setSection}
                margin={{ top: 15, left: 15, right: 15, bottom: 15 }}
            />

            {section === "Details" && (
                <DataSourceForm
                    edit={true}
                    onClick={editClicked}
                    id={dataSource?.id}
                    initServer={dataSource?.url}
                    initName={dataSource?.name}
                    initClientName={dataSource?.clientName}
                    initPort={dataSource?.port}
                    initMqttVersion={dataSource?.mqttVersion}
                    initTls={dataSource?.tls}
                />
            )}

            {section === "Client" && <BrokerClient />}

            {section === "Subscriptions" && <BrokerSubscriptions />}
        </View>
    );
}

export default DetailsPage;
