import Button from "@/components/common/Button";
import Loading from "@/components/common/Loading";
import BrokerClient from "@/components/dataSource/brokers/BrokerClient";
import DataSourceDetailsSection from "@/components/dataSource/sections/DataSourceDetailsSection";
import BrokerSubscriptions from "@/components/dataSource/subscriptions/BrokerSubscriptions";
import ResourceHeader from "@/components/headers/ResourceHeader";
import TabBar, { TabBarItem } from "@/components/common/TabBar";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Text } from "@/components/ui/text";
import { useHomes } from "@/contexts/domain/HomeProvider";
import { useHttpClient } from "@/contexts/HttpClientProvider";
import { useTheme } from "@/contexts/ThemeProvider";
import { DataSourceDto } from "@/types/DataSourcesTypes";
import { CircleAlert, Info } from "lucide-react-native";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import React, { FC, useCallback, useEffect, useRef, useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";

type DetailsTab = "Overview" | "Settings";

const detailsTabs: TabBarItem<DetailsTab>[] = [
    { key: "Overview", label: "Overview" },
    { key: "Settings", label: "Settings" },
];

const isDataSource = (value: unknown, id: string): value is DataSourceDto => {
    if (!value || typeof value !== "object" || Array.isArray(value)) return false;
    const source = value as Record<string, unknown>;
    return (
        source.id === id &&
        typeof source.name === "string" &&
        typeof source.url === "string" &&
        typeof source.clientName === "string" &&
        typeof source.port === "number" &&
        Number.isInteger(source.port) &&
        source.port >= 1 &&
        source.port <= 65535 &&
        typeof source.useTls === "boolean" &&
        typeof source.protocolVersion === "string" &&
        ["MqttV5", "MqttV311", "MqttV310"].includes(source.protocolVersion)
    );
};

const DetailsPage: FC = () => {
    const httpClient = useHttpClient();
    const router = useRouter();
    const homes = useHomes();
    const { colors } = useTheme().current;
    const params = useLocalSearchParams();
    const id = typeof params.id === "string" && params.id.trim() ? params.id : undefined;
    const currentId = useRef(id);
    currentId.current = id;
    const [dataSource, setDataSource] = useState<DataSourceDto>();
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState("");
    const [retry, setRetry] = useState(0);
    const [tab, setTab] = useState<DetailsTab>("Overview");
    const [deletedId, setDeletedId] = useState<string>();
    const [returnError, setReturnError] = useState("");
    const deleted = useRef<string | undefined>(undefined);
    const returned = useRef<string | undefined>(undefined);
    const focused = useRef(false);
    const requestPending = useRef(false);
    const active = useRef(true);

    useFocusEffect(
        useCallback(() => {
            focused.current = true;
            return () => {
                focused.current = false;
            };
        }, []),
    );

    const returnToList = () => {
        if (!focused.current || returned.current === id || currentId.current !== id) return;
        try {
            if (router.canGoBack()) router.back();
            else router.replace("/dataSource/list");
            returned.current = id;
            setReturnError("");
        } catch {
            setReturnError("Couldn't return to the list. Try again.");
        }
    };

    useEffect(() => {
        let current = true;
        active.current = true;
        setDataSource(undefined);
        setLoadError("");
        setLoading(true);

        const load = async () => {
            requestPending.current = true;
            try {
                if (!id) throw new Error("Missing data source id.");
                const response = await httpClient.get(`v1/datasources/brokers/${id}`);
                if (!response.isSuccess || !response.response) {
                    if (response.response?.status === 404)
                        throw new Error("This data source is no longer available.");
                    throw new Error(
                        "Couldn't load this data source. Check your connection and try again.",
                    );
                }
                const result: unknown = await response.response.json();
                if (!isDataSource(result, id)) throw new Error("Invalid data source response");
                if (current) setDataSource(result);
            } catch (error) {
                if (current)
                    setLoadError(
                        error instanceof Error &&
                            error.message === "This data source is no longer available."
                            ? error.message
                            : "Couldn't load this data source. Check your connection and try again.",
                    );
            } finally {
                requestPending.current = false;
                if (current) setLoading(false);
            }
        };

        void load();
        return () => {
            current = false;
            active.current = false;
        };
        // The HTTP client binding changes identity during provider renders; reload only for id/retry.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [id, retry]);

    const retryLoad = () => {
        if (requestPending.current || deleted.current === currentId.current) return;
        requestPending.current = true;
        setRetry((value) => value + 1);
    };

    const saved = (updated: DataSourceDto) => {
        if (active.current && currentId.current === updated.id) setDataSource(updated);
    };

    if (deletedId && deletedId === id) {
        return (
            <ScrollView
                style={[styles.screen, { backgroundColor: colors.background }]}
                contentContainerStyle={styles.returnContent}>
                <ResourceHeader kind="Data source" />
                <Alert accessibilityRole="alert" accessibilityLiveRegion="polite" icon={Info}>
                    <AlertDescription>Data source deleted.</AlertDescription>
                </Alert>
                {!!returnError && (
                    <Alert accessibilityRole="alert" variant="destructive" icon={CircleAlert}>
                        <AlertDescription>{returnError}</AlertDescription>
                    </Alert>
                )}
                <Button
                    name="Return to data sources"
                    type="auth"
                    loading={false}
                    onPress={returnToList}
                />
            </ScrollView>
        );
    }

    if (loading || (dataSource && dataSource.id !== id)) {
        return (
            <View style={[styles.stateContainer, { backgroundColor: colors.background }]}>
                <ResourceHeader kind="Data source" />
                <Loading activityColor="textOnBackground" />
                <Text style={[styles.stateLabel, { color: colors.authForeground }]}>
                    Loading data source…
                </Text>
            </View>
        );
    }

    if (!dataSource) {
        return (
            <View
                style={[
                    styles.stateContainer,
                    styles.stateContent,
                    { backgroundColor: colors.background },
                ]}>
                <ResourceHeader kind="Data source" />
                <Alert accessibilityRole="alert" variant="destructive" icon={CircleAlert}>
                    <AlertDescription>
                        {loadError || "Couldn't load this data source. Try again."}
                    </AlertDescription>
                </Alert>
                <Button
                    name="Retry"
                    type="auth"
                    loading={false}
                    disabled={requestPending.current}
                    onPress={retryLoad}
                />
            </View>
        );
    }

    return (
        <View style={[styles.screen, { backgroundColor: colors.background }]}>
            <ResourceHeader name={dataSource.name} kind="Data source" />
            <TabBar
                items={detailsTabs}
                value={tab}
                onChange={setTab}
                accessibilityLabel="Data source sections"
            />
            <View style={styles.measure}>
                <View style={tab === "Overview" ? styles.screen : styles.hidden}>
                    <ScrollView
                        style={styles.screen}
                        contentContainerStyle={styles.overviewContent}
                        keyboardShouldPersistTaps="handled">
                        <BrokerClient id={dataSource.id} />
                        <BrokerSubscriptions id={dataSource.id} />
                    </ScrollView>
                </View>

                <View style={tab === "Settings" ? styles.screen : styles.hidden}>
                    <DataSourceDetailsSection
                        key={dataSource.id}
                        dataSource={dataSource}
                        onSaved={saved}
                        onDeleted={() => {
                            // A home that used this data source is now without one.
                            if (homes.current?.dataSource?.id === dataSource.id)
                                void homes.refreshCurrent({ background: true });
                            if (!active.current || currentId.current !== dataSource.id) return;
                            deleted.current = dataSource.id;
                            setDeletedId(dataSource.id);
                            returnToList();
                        }}
                    />
                </View>
            </View>
        </View>
    );
};

export default DetailsPage;

const styles = StyleSheet.create({
    screen: { flex: 1 },
    returnContent: { width: "100%", maxWidth: 448, alignSelf: "center", padding: 24, gap: 16 },
    measure: { flex: 1, width: "100%", maxWidth: 448, alignSelf: "center" },
    hidden: { display: "none" },
    overviewContent: { paddingHorizontal: 16, paddingVertical: 16 },
    stateContainer: {
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
        padding: 24,
        gap: 16,
    },
    stateContent: { maxWidth: 560, width: "100%", alignSelf: "center" },
    stateLabel: { fontSize: 16, lineHeight: 24, textAlign: "center" },
});
