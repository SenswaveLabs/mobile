import Loading from "@/components/common/Loading";
import { useHttpClient } from "@/contexts/HttpClientProvider";
import { useToast } from "@/contexts/ToastProvider";
import { useTheme } from "@/contexts/ThemeProvider";
import { SubscriptionDto } from "@/types/DataSourcesTypes";
import { shadowStyles } from "@/styles/shadowStyles";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import React, { FC, useCallback, useEffect, useState } from "react";
import { Alert, FlatList, StyleSheet, TouchableOpacity, View } from "react-native";
import ImageButton from "@/components/common/ImageButton";
import Text from "@/components/common/Text";
import Icon from "@/components/common/Icon";
import { ListResponse } from "@/utils/httpClient";

const BrokerSubscriptions: FC = () => {
    const { id } = useLocalSearchParams();
    const httpClient = useHttpClient();
    const toast = useToast();
    const theme = useTheme();
    const router = useRouter();

    const [loading, setLoading] = useState(false);
    const [subscriptions, setSubscriptions] = useState<SubscriptionDto[]>([]);
    const [refresh, setRefresh] = useState(0);

    useEffect(() => {
        const load = async () => {
            setLoading(true);
            try {
                const result = await httpClient.get(`v1/datasources/brokers/${id}/subscriptions`);
                if (result.isSuccess) {
                    const content =
                        (await result.response?.json()) as ListResponse<SubscriptionDto>;
                    setSubscriptions(content.items);
                } else {
                    toast.httpError(result);
                }
            } finally {
                setLoading(false);
            }
        };

        if (refresh > 0) {
            load();
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [refresh]);

    useFocusEffect(
        useCallback(() => {
            setRefresh((prev) => prev + 1);
        }, []),
    );

    const confirmDelete = (subscriptionId: string) => {
        Alert.alert("Remove Subscription", "Are you sure you want to remove this subscription?", [
            { text: "Cancel", style: "cancel" },
            { text: "Remove", style: "destructive", onPress: () => onDelete(subscriptionId) },
        ]);
    };

    const onDelete = async (subscriptionId: string) => {
        setLoading(true);
        try {
            const result = await httpClient.delete(
                `v1/datasources/brokers/${id}/subscriptions/${subscriptionId}`,
            );
            if (result.isSuccess) {
                toast.success("Subscription removed.");
                setRefresh((prev) => prev + 1);
            } else {
                toast.httpError(result);
            }
        } finally {
            setLoading(false);
        }
    };

    const onAdd = () => {
        router.push({
            pathname: "dataSource/brokers/addSubscription",
            params: { brokerId: id as string },
        });
    };

    if (loading) return <Loading size={64} />;

    return (
        <View style={{ flex: 1 }}>
            <FlatList
                data={subscriptions}
                keyExtractor={(item) => item.id}
                contentContainerStyle={styles.content}
                ListEmptyComponent={
                    <View style={styles.empty}>
                        <Text size="medium" color="onBackground">
                            No subscriptions yet.
                        </Text>
                    </View>
                }
                renderItem={({ item }) => (
                    <View
                        style={[
                            styles.tile,
                            shadowStyles.default,
                            { backgroundColor: theme.current.colors.primary },
                        ]}>
                        <View style={styles.tileIcon}>
                            <Icon icon="git-merge-outline" size={24} color="onPrimary" />
                        </View>
                        <View style={styles.tileContent}>
                            <Text size="medium" color="onPrimary" bold={true}>
                                {item.topic}
                            </Text>
                        </View>
                        <TouchableOpacity
                            style={styles.tileDelete}
                            onPress={() => confirmDelete(item.id)}>
                            <Icon icon="trash-outline" size={22} color="error" />
                        </TouchableOpacity>
                    </View>
                )}
            />

            <View style={styles.addButton}>
                <ImageButton icon="add-outline" size={40} onPress={onAdd} />
            </View>
        </View>
    );
};

export default BrokerSubscriptions;

const styles = StyleSheet.create({
    content: {
        paddingHorizontal: 15,
        paddingTop: 15,
        paddingBottom: 90,
    },
    empty: {
        alignItems: "center",
        marginTop: 30,
    },
    tile: {
        flexDirection: "row",
        alignItems: "center",
        borderRadius: 12,
        paddingHorizontal: 10,
        paddingVertical: 12,
        marginBottom: 10,
    },
    tileIcon: {
        paddingRight: 12,
    },
    tileContent: {
        flex: 1,
    },
    tileDelete: {
        paddingLeft: 12,
    },
    addButton: {
        position: "absolute",
        bottom: 0,
        paddingHorizontal: 15,
        marginBottom: 15,
        alignItems: "center",
        justifyContent: "flex-end",
        width: "100%",
        flexDirection: "row",
        gap: 15,
    },
});
