import ImageButton from "@/components/common/ImageButton";
import CurrentHome from "@/components/home/lists/CurrentHome";
import HomeList from "@/components/home/lists/HomeList";
import React from "react";
import { View, SafeAreaView } from "react-native";

function Homes() {
    return (
        <SafeAreaView style={{ flex: 1 }}>
            <View>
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
                <ImageButton icon="add-outline" size={40} />
            </View>
        </SafeAreaView>
    );
}

export default Homes;
