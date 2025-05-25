import React, { useEffect, useState } from "react";
import { View, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { useToast } from "@/contexts/ToastProvider";
import { useHttpClient } from "@/contexts/HttpClientProvider";
import { useHomes } from "@/contexts/domain/HomeProvider";
import Loading from "@/components/common/Loading";
import ImageButton from "@/components/common/ImageButton";
import Button from "@/components/common/Button";
import { useMenu } from "@/contexts/MenuProvider";
import DataSourceList from "@/components/dataSource/DataSourceList";

function SelectHomeDataSource() {
    const toast = useToast();
    const router = useRouter();
    const menu = useMenu();
    const httpClient = useHttpClient();
    const homes = useHomes();
    const [loading, setLoading] = useState(false);

    const onAddDataSource = () => {
        router.push("dataSource/add");
    };

    useEffect(() => {
        menu.reset();

        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    if (loading) {
        return <Loading />;
    }

    const onDataSourceSelected = async (id: string) => {
        if (loading) {
            return;
        }

        try {
            setLoading(true);

            const result = await httpClient.put(`/v1/homes/${homes.current?.id}/datasource`, {
                brokerId: id,
            });

            if (result.isSuccess) {
                toast.success("Data source linked to home.");
                homes.refreshCurrent();
                router.back();
            } else {
                const errorText = await result.response?.text();
                console.error(
                    `Failed to link data source to home. (One Broker per Home). ${errorText}`,
                );
                toast.error("Failed to link data source to home. (One Broker per Home)");
            }
        } catch (error) {
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    const unlinkDataSource = async () => {
        if (loading) {
            return;
        }

        try {
            setLoading(true);

            const result = await httpClient.delete(`/v1/homes/${homes.current?.id}/datasource`);

            if (result.isSuccess) {
                console.log("Unlinked data source from home.");
                await homes.refreshCurrent();
                toast.success("Unlinked data source from home.");
            } else {
                const errorText = await result.response?.text();
                console.error(`Failed to unlink data source from home. ${errorText}`);
                toast.error("Failed to unlink data source from home.");
            }
        } catch (error) {
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    return (
        <SafeAreaView style={{ flex: 1 }}>
            <View style={styles.container}>
                {homes.current?.dataSource?.id && (
                    <View style={{ paddingHorizontal: 15 }}>
                        <Button
                            name="Remove current Data Source"
                            type="alternative"
                            onPress={unlinkDataSource}
                            loading={false}
                        />
                    </View>
                )}

                <DataSourceList onListItemSelected={onDataSourceSelected} />
            </View>

            <View
                style={{
                    position: "absolute",
                    bottom: 0,
                    paddingHorizontal: 15,
                    marginBottom: 15,
                    alignItems: "center",
                    justifyContent: "flex-end",
                    width: "100%",
                    flexDirection: "row",
                    gap: 15,
                }}>
                <ImageButton icon="add-outline" size={40} onPress={onAddDataSource} />
            </View>
        </SafeAreaView>
    );
}

export default SelectHomeDataSource;

const styles = StyleSheet.create({
    container: {
        flex: 1,
        padding: 0,
    },
    buttonContainer: {
        position: "absolute",
        bottom: 30,
        right: 10,
        justifyContent: "flex-end",
        alignItems: "center",
    },
});
