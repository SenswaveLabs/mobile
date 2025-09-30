import React, { useCallback } from "react";
import { FlatList, View, StyleSheet, RefreshControl } from "react-native";
import { useAutomationList } from "@/contexts/custom/AutomationListProvider";
import { useToast } from "@/contexts/ToastProvider";
import Text from "@/components/common/Text";
import AutomationTile from "./AutomationTile";

const numColumns = 1;
const edgePadding = 15;
const topDownSpacing = 5;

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
        <FlatList
            data={automations.automations}
            renderItem={({ item }) => (
                <View style={styles.itemWrapper}>
                    <AutomationTile automation={item}/>
                </View>
            )}
            keyExtractor={(item) => item.id}
            numColumns={numColumns}
            // contentContainerStyle={{
            //     paddingHorizontal: edgePadding,
            //     paddingTop: edgePadding,
            //     paddingBottom: 120,
            // }}
            refreshControl={<RefreshControl refreshing={automations.loading} onRefresh={onRefresh} />}
            showsVerticalScrollIndicator={false}
            removeClippedSubviews={false}
        />
    );
}

const styles = StyleSheet.create({
    itemWrapper: {
        marginBottom : topDownSpacing,
        // backgroundColor: "cyan"
    }
});