import HorizontalSelector from "@/components/common/HorizontalSelector";
import Text from "@/components/common/Text";
import DevicesView from "@/components/device/DeviceList";
import HomeWidgets from "@/components/home/widgets/HomeWidgets";
import RoomsView from "@/components/room/RoomsView";
import React from "react";
import { View, StyleSheet } from "react-native";

const sections: string[] = ["Devices", "Automations"];

function Index() {
    const [section, setSection] = React.useState(sections[0]);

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
                        <DevicesView />
                    </View>
                )}

                {section === "Automations" && (
                    <Text size="large" color="onBackground" style={{ marginTop: 20 }}>
                        Automations
                    </Text>
                )}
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
