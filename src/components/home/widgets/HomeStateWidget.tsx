import Icon from "@/components/common/Icon";
import { useHomes } from "@/contexts/domain/HomeProvider";
import { useLiveUpdate } from "@/contexts/domain/LiveUpdateProvider";
import { useTheme } from "@/contexts/ThemeProvider";
import { useRouter } from "expo-router";
import React from "react";
import { useEffect, useState } from "react";
import { View, StyleSheet, ActivityIndicator, TouchableOpacity } from "react-native";
import Text from "@/components/common/Text";
import { shadowStyles } from "@/styles/shadowStyles";
import DataSourceStateDisplay from "@/components/dataSource/state/DataSourceState";

interface HomeStateWidgetProperties {
    dataSourceId: string;
    state: string;
    loading: boolean;
}

function HomeStateWidget({ dataSourceId, state, loading }: HomeStateWidgetProperties) {
    const home = useHomes();
    const liveUpdate = useLiveUpdate();
    const theme = useTheme();
    const router = useRouter();

    const [dataSourceState, setDataSourceState] = useState<string>(state);

    const addDataSourceClicked = () => {
        router.push({
            pathname: "homes/selectHomeDataSource",
            params: { homeId: home.current!.id },
        });
    };

    const dataSourceClicked = () => {
        router.push({ pathname: "dataSources/details", params: { id: dataSourceId } });
    };

    const liveUpdateCallback = async (message: any) => {
        setDataSourceState(message.state);
    };

    useEffect(() => {
        setDataSourceState(state);
    }, [state]);

    useEffect(() => {
        liveUpdate.addHomeDataSourceCallback(liveUpdateCallback);

        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [home.current]);

    if (!dataSourceId) {
        return (
            <View style={{ ...styles.tile, backgroundColor: theme.current.colors.primary }}>
                <TouchableOpacity onPress={addDataSourceClicked}>
                    <View style={styles.internalContainer}>
                        <Icon icon="add-outline" size={28} color={"onPrimary"} />
                        <Text size={"medium"} color={"onPrimary"}>
                            Select Data Source
                        </Text>
                    </View>
                </TouchableOpacity>
            </View>
        );
    }

    return (
        <View style={{ ...styles.tile, backgroundColor: theme.current.colors.primary }}>
            <TouchableOpacity onPress={dataSourceClicked}>
                {loading ? (
                    <>
                        <ActivityIndicator size={28} color={theme.current.colors.textOnPrimary} />
                        <Text size="medium" color="onPrimary">
                            Loading...
                        </Text>
                    </>
                ) : (
                    <DataSourceStateDisplay connectionStatus={dataSourceState} />
                )}
            </TouchableOpacity>
        </View>
    );
}

export default HomeStateWidget;

const styles = StyleSheet.create({
    internalContainer: {
        width: "100%",
        flexDirection: "column",
        justifyContent: "center",
        alignItems: "center",
    },
    tile: {
        ...shadowStyles.default,
        borderRadius: 12,
        padding: 20,
        marginRight: 10,
        justifyContent: "center",
        alignItems: "center",
    },
});
