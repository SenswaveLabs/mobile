import React, { useEffect } from "react";
import { View } from "react-native";
import ImageButton from "@/components/common/ImageButton";
import DataSourceList from "@/components/dataSource/DataSourceList";
import { useFocusEffect, useRouter } from "expo-router";
import { useMenu } from "@/contexts/MenuProvider";

function DataSources() {
    const router = useRouter();
    const menu = useMenu();

    const addClicked = () => {
        console.info("[Data Sources] Add clicked");
        router.navigate("dataSource/add");
    };

    useFocusEffect(() => {
        menu.reset();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    });

    return (
        <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
            <DataSourceList />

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
                <ImageButton icon="add-outline" size={40} onPress={addClicked} />
            </View>
        </View>
    );
}

export default DataSources;
