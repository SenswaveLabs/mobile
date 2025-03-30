import ImageButton from "@/components/common/ImageButton";
import CurrentHome from "@/components/home/lists/CurrentHome";
import HomeList from "@/components/home/lists/HomeList";
import { useMenu } from "@/contexts/MenuProvider";
import { useRouter } from "expo-router";
import React, { useEffect } from "react";
import { View, SafeAreaView } from "react-native";

function Homes() {
    const router = useRouter();
    const menu = useMenu();

    const addClicked = () => {
        router.navigate("home/add");
    };

    useEffect(() => {
        menu.initialize([]);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    return (
        <SafeAreaView style={{ flex: 1 }}>
            <View
                style={{
                    paddingHorizontal: 15,
                }}>
                <CurrentHome />
            </View>

            <HomeList />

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
                <ImageButton icon="enter-outline" size={40} />
                <ImageButton icon="add-outline" size={40} onPress={addClicked} />
            </View>
        </SafeAreaView>
    );
}

export default Homes;
