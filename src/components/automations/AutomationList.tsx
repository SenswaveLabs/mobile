import React, { useCallback } from "react";
import { FlatList, View, StyleSheet, RefreshControl } from "react-native";
import { useAutomationList } from "@/contexts/custom/AutomationListProvider";
import { useToast } from "@/contexts/ToastProvider";
import Text from "@/components/common/Text";
import AutomationTile from "./AutomationTile";

export default function AutomationList() {
    const automations = useAutomationList();
    const toast = useToast();

    const onRefresh = useCallback(() => {
        const refresh = async () => {
            const result = await automations.refresh();

            if (!result) {
                toast.error("Failed to load automations.");
            }
        };

        refresh();

        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    return (
        //  <Text size={"title"} color={"onBackground"} bold={true}>
        //             Lista Automatyzacji
        // </Text>
        <AutomationTile>
            
        </AutomationTile>
        // <FlatList
        //     data={devices.filteredDevices}
        //     renderItem={({ item }) => (
        //         <View style={styles.itemContainer}>
        //             <DeviceTile device={item} />
        //         </View>
        //     )}
        //     keyExtractor={(item) => item.id}
        //     numColumns={numColumns}
        //     columnWrapperStyle={{ justifyContent: "space-between" }}
        //     contentContainerStyle={{
        //         paddingHorizontal: edgePadding,
        //         paddingTop: edgePadding,
        //         paddingBottom: 120,
        //     }}
        //     refreshControl={<RefreshControl refreshing={devices.loading} onRefresh={onRefresh} />}
        //     showsVerticalScrollIndicator={false}
        //     removeClippedSubviews={false}
        // />
    );
}