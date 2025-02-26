import { useHomes } from "@/contexts/domain/HomeProvider";
import { useHttpClient } from "@/contexts/HttpClientProvider";
import { useToast } from "@/contexts/ToastProvider";
import React, { useEffect, useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import HomeStateWidget from "./HomeStateWidget";

type HomeDataSourceDto = {
    id: string;
    name: string;
    state: string;
};

type HomeDisplayDto = {
    dataSource?: HomeDataSourceDto;
};

interface HomeWidgetsProperties {
    padding?: {
        top?: number;
        left?: number;
        right?: number;
        bottom?: number;
    };
}

export default function HomeWidgets({
    padding = { top: 0, left: 0, right: 0, bottom: 0 },
}: HomeWidgetsProperties) {
    const httpClient = useHttpClient();
    const toast = useToast();
    const homes = useHomes();

    const [loading, setLoading] = useState(false);
    const [data, setData] = useState<HomeDisplayDto | undefined>();

    useEffect(() => {
        const displayHome = async () => {
            if (loading) {
                console.debug("Already loading");
                return;
            }

            try {
                setLoading(true);

                if (!homes.current?.id) {
                    console.debug("[HomeWidgets] No home selected.");
                    return;
                }

                const response = await httpClient.get(`v1/homes/${homes.current?.id!}/display`);

                if (response.isSuccess) {
                    const data = (await response.response!.json()) as HomeDisplayDto;
                    setData(data);
                    console.debug("[HomeWidgets] Successfully updated home widgets.");
                } else if (response.statusCode === 404) {
                    console.debug("[HomeWidgets] No home widgets found.");
                }
            } catch (error) {
                console.error("[HomeWidgets] Failed to update home widgets.", error);
                toast.error("Failed to get home widgets.");
            } finally {
                setLoading(false);
            }
        };

        displayHome();

        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [homes.current]);

    return (
        <ScrollView
            style={[
                styles.container,
                {
                    paddingTop: padding!.top,
                    paddingLeft: padding!.left,
                    paddingRight: padding!.right,
                    paddingBottom: padding!.bottom,
                },
            ]}
            horizontal={true}
            showsHorizontalScrollIndicator={false}>
            <View style={styles.internalContainer}>
                <HomeStateWidget
                    dataSourceId={data?.dataSource?.id ?? ""}
                    state={data?.dataSource?.state ?? ""}
                    loading={loading}
                />
            </View>
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    container: {
        width: "100%",
        flexDirection: "row",
    },
    internalContainer: {
        flexDirection: "row",
    },
});
