import React, { useCallback } from "react";
import DeviceTile from "./tile/DeviceTile";
import { Dimensions, FlatList, View, StyleSheet, RefreshControl } from "react-native";
import { useRouter } from "expo-router";
import { useDeviceList } from "@/contexts/custom/DeviceListProvider";
import SenswaveButton from "../common/Button";
import { useToast } from "@/contexts/ToastProvider";

const numColumns = 2;
const screenWidth = Dimensions.get("window").width;
const edgePadding = 15;
const innerSpacing = 20;
const itemWidth = (screenWidth - edgePadding * 2 - innerSpacing * (numColumns - 1)) / numColumns;

export default function DeviceList() {
    const devices = useDeviceList();
    const router = useRouter();
    const toast = useToast();

    const addClicked = () => {
        router.push({
            pathname: "device/add",
        });
    };

    const onRefresh = useCallback(() => {
        const refresh = async () => {
            const result = await devices.refresh();

            if (!result) {
                toast.error("Failed to load devices.");
            }
        };

        refresh();

        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    if (!devices.loading) {
        if (devices.devices.length === 0) {
            return (
                <View style={{ paddingHorizontal: 15, paddingTop: edgePadding }}>
                    <SenswaveButton
                        name="Create your first device"
                        loading={false}
                        onPress={addClicked}
                    />
                </View>
            );
        }
    }

    return (
        <FlatList
            data={devices.filteredDevices}
            renderItem={({ item }) => (
                <View style={styles.itemContainer}>
                    <DeviceTile device={item} />
                </View>
            )}
            keyExtractor={(item) => item.id}
            numColumns={numColumns}
            columnWrapperStyle={{ justifyContent: "space-between" }}
            contentContainerStyle={{
                paddingHorizontal: edgePadding,
                paddingTop: edgePadding,
                paddingBottom: 120,
            }}
            refreshControl={<RefreshControl refreshing={devices.loading} onRefresh={onRefresh} />}
            showsVerticalScrollIndicator={false}
        />
    );
}

const styles = StyleSheet.create({
    itemContainer: {
        width: itemWidth,
        justifyContent: "center",
        alignItems: "center",
        marginBottom: innerSpacing,
        borderRadius: 8,
    },
    itemText: {
        fontSize: 16,
    },
});
