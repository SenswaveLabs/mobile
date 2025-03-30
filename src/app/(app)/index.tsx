import HorizontalSelector from "@/components/common/HorizontalSelector";
import ImageButton from "@/components/common/ImageButton";
import Text from "@/components/common/Text";
import DeviceList from "@/components/device/DeviceList";
import HomeWidgets from "@/components/home/widgets/HomeWidgets";
import RoomsView from "@/components/room/RoomsView";
import { useMenu } from "@/contexts/MenuProvider";
import { useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import { View, StyleSheet } from "react-native";

const sections: string[] = ["Devices", "Automations"];

function Index() {
    const router = useRouter();
    const [section, setSection] = useState(sections[0]);
    const menu = useMenu();

    const homeClicked = () => {
        router.navigate("home/home");
    };

    const addClicked = () => {
        router.navigate("device/add");
    };

    useEffect(() => {
        menu.initialize([]);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    //TODO: Create first home ? redirect to home list page ??

    return (
        <View style={styles.container}>
            <HorizontalSelector
                options={sections}
                selected={section}
                onSelect={setSection}
                margin={{ top: 15, left: 15, right: 15, bottom: 15 }}
            />

            <View>
                <HomeWidgets padding={{ top: 0, bottom: 15, left: 15, right: 15 }} />
            </View>

            <View
                style={{
                    flex: 1,
                    alignItems: "center",
                }}>
                {section === "Devices" && (
                    <View style={{ width: "100%" }}>
                        <RoomsView />
                        <DeviceList />
                    </View>
                )}

                {section === "Automations" && (
                    <Text size="large" color="onBackground" style={{ marginTop: 20 }}>
                        Automations
                    </Text>
                )}
            </View>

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
                <ImageButton icon="home-outline" size={40} onPress={homeClicked} />
                <ImageButton icon="add-outline" size={40} onPress={addClicked} />
            </View>
        </View>
    );
}

export default Index;

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: "transparent",
        display: "flex",
        flexDirection: "column",
    },
});
