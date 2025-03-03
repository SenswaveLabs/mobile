import Loading from "@/components/common/Loading";
import DataSourceTile from "@/components/dataSource/tile/DataSourceTile";
import { useHttpClient } from "@/contexts/HttpClientProvider";
import { useToast } from "@/contexts/ToastProvider";
import React, { useEffect, useState } from "react";
import { FlatList, RefreshControl, View } from "react-native";
import Text from "@/components/common/Text";
import { ListResponse } from "@/utils/httpClient";

export type DataSource = {
    id: string;
    name: string;
    server: string;
    createdAt: string;
    updatedAt: string;
};

function DataSourceList() {
    const httpCLient = useHttpClient();
    const toast = useToast();
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [dataSources, setDataSources] = useState<DataSource[]>([]);

    const onRefresh = async () => {
        setRefreshing(true);
        const result = await httpCLient.get("v1/datasources/brokers");

        if (result.isSuccess) {
            const content = (await result.response!.json()) as ListResponse<DataSource>;
            setDataSources(content.items);
            setRefreshing(false);
        } else {
            toast.error("Failed to load data sources.");
            setRefreshing(false);
        }
    };

    useEffect(() => {
        const getDataSources = async () => {
            setLoading(true);
            const result = await httpCLient.get("v1/datasources/brokers");

            if (result.isSuccess) {
                const content = (await result.response!.json()) as ListResponse<DataSource>;
                setDataSources(content.items);
                setLoading(false);
            } else {
                toast.error("Failed to load data sources.");
                setLoading(false);
            }
        };

        getDataSources();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    if (loading) {
        return <Loading />;
    }

    return (
        <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
            <FlatList
                data={dataSources}
                keyExtractor={(item, index) => index.toString()}
                style={{ paddingHorizontal: 15, flex: 1 }}
                renderItem={({ item }) => <DataSourceTile dataSource={item} />}
                refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
                ListEmptyComponent={
                    <Text size={"medium"} color={"onBackground"}>
                        No data sources found.
                    </Text>
                }
                ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
                contentContainerStyle={{ paddingVertical: 10, paddingBottom: 150 }}
            />
        </View>
    );
}

export default DataSourceList;
