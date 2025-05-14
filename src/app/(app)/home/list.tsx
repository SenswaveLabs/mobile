import ImageButton from "@/components/common/ImageButton";
import InitializeHome from "@/components/home/InitializeHome";
import CurrentHome from "@/components/home/lists/CurrentHome";
import HomeList from "@/components/home/lists/HomeList";
import { useHomes } from "@/contexts/domain/HomeProvider";
import { useMenu } from "@/contexts/MenuProvider";
import { useRouter, useFocusEffect } from "expo-router";
import { View, SafeAreaView } from "react-native";

function Homes() {
    const router = useRouter();
    const menu = useMenu();
    const homes = useHomes();

    const addClicked = () => {
        router.push("home/add");
    };

    const joinClicked = () => {
        router.push("home/join");
    };

    useFocusEffect(() => {
        menu.reset();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    });

    if (!homes.current) {
        return <InitializeHome />;
    }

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
                <ImageButton icon="enter-outline" size={40} onPress={joinClicked} />
                <ImageButton icon="add-outline" size={40} onPress={addClicked} />
            </View>
        </SafeAreaView>
    );
}

export default Homes;
