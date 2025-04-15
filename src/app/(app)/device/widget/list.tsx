import ImageButton from "@/components/common/ImageButton";
import WidgetList from "@/components/device/widgets/WidgetList";
import { useMenu } from "@/contexts/MenuProvider";
import { useFocusEffect, useRouter } from "expo-router";
import React from "react";
import { View } from "react-native";

function List() {
    const menu = useMenu();
    const router = useRouter();

    useFocusEffect(() => {
        menu.reset();
    });

    const addOperationClicked = async () => {
        console.info("[Widget List Page] Add Operation Clicked.");
        router.push({ pathname: "device/operation/add" });
    };

    return (
        <View style={{ flex: 1 }}>
            <WidgetList />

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
                <ImageButton icon="add-outline" size={40} onPress={addOperationClicked} />
            </View>
        </View>
    );
}

export default List;
