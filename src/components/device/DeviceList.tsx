import React from "react";
import DeviceTile from "./tile/DeviceTile";
import { Dimensions, FlatList, View, StyleSheet } from "react-native";
import { useRouter } from "expo-router";
import { useDeviceList } from "@/contexts/custom/DeviceListProvider";
import Loading from "../common/Loading";
import SenswaveButton from "../common/Button";

const numColumns = 2;
const screenWidth = Dimensions.get("window").width;
const edgePadding = 15;
const innerSpacing = 20;
const itemWidth = (screenWidth - edgePadding * 2 - innerSpacing * (numColumns - 1)) / numColumns;

export default function DevicesView() {
    const devices = useDeviceList();
    const router = useRouter();

    if (devices.loading) {
        return (
            <View
                style={{
                    height: "100%",
                    paddingHorizontal: 15,
                    justifyContent: "center",
                    alignItems: "center",
                }}>
                <Loading />
            </View>
        );
    }

    const addClicked = () => {
        router.push({
            pathname: "device/add",
        });
    };

    if (devices.devices.length === 0) {
        return (
            <View style={{ paddingHorizontal: 15 }}>
                <SenswaveButton
                    name="Create your first device"
                    loading={false}
                    onPress={addClicked}
                />
            </View>
        );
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
                paddingBottom: 80,
            }}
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
