import ImageButton from "@/components/common/ImageButton";
import OperationList from "@/components/device/operation/OperationList";
import { useMenu } from "@/contexts/MenuProvider";
import { useRouter } from "expo-router";
import React, { useEffect } from "react";
import { View } from "react-native";

function List() {
    const router = useRouter();
    const menu = useMenu();

    const addClicked = async (values: any) => {
        console.info("[AddOperation] Add Operation Clicked.");
        router.push({
            pathname: "device/operation/add",
        });
    };

    useEffect(() => {
        menu.initialize([]);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    return (
        <View style={{ flex: 1 }}>
            <OperationList />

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

export default List;
