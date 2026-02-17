import AutomationList from "@/components/automations/AutomationList";
import Button from "@/components/common/Button";
import ImageButton from "@/components/common/ImageButton";
import Loading from "@/components/common/Loading";
import UserNote from "@/components/common/UserNote";
import DeviceList from "@/components/device/DeviceList";
import HomeWidgets from "@/components/home/widgets/HomeWidgets";
import RoomsView from "@/components/room/RoomsView";
import { useHomes } from "@/contexts/domain/HomeProvider";
import { useToast } from "@/contexts/ToastProvider";
import { useFocusEffect, useRouter } from "expo-router";
import React, { useCallback, useState } from "react";
import { View, BackHandler, StyleSheet, Alert, ScrollView, RefreshControl } from "react-native";
import HorizontalSelector from "@/components/common/HorizontalSelector";

const sections: string[] = ["Devices", "Automations"];

function Index() {
    const toast = useToast();

    useFocusEffect(
        useCallback(() => {
            const onBackPress = () => {
                Alert.alert(
                    "Exit App",
                    "Are you sure you want to exit?",
                    [
                        { text: "Cancel", style: "cancel", onPress: () => null },
                        { text: "Yes", onPress: () => BackHandler.exitApp() },
                    ],
                    { cancelable: true },
                );
                return true; // Prevent default back behavior
            };

            const subscription = BackHandler.addEventListener("hardwareBackPress", onBackPress);

            return () => subscription.remove(); // Clean up when unfocused
        }, []),
    );

    const router = useRouter();
    const homes = useHomes();

    //enable when autoimatiuons are added
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const [section, setSection] = useState(sections[0]);

    const homeClicked = () => {
        router.navigate("home/details");
    };

    const addClicked = () => {
        if (homes.current?.dataSource === undefined || homes.current.dataSource === null) {
            toast.info("First assign data source to home to add devices or automations.");
            return;
        }

        if (section === "Devices") router.navigate("device/add");
        else if (section === "Automations") router.navigate("automation/add");
        else console.error("[Index] Unknown section selected: " + section);
    };

    const addHomeClicked = () => {
        router.push({ pathname: "home/add", params: { firstHome: "first" } });
    };

    const joinHomeClicked = () => {
        router.push({ pathname: "home/join" });
    };

    const [refreshing, setRefreshing] = useState(false);

    const onRefresh = async () => {
        setRefreshing(true);
        await homes.initializeCurrentHome(); // or `refreshCurrent()` depending on your logic
        setRefreshing(false);
    };

    if (homes.loading) {
        return <Loading activityColor="textOnBackground" />;
    }

    if (!homes.current) {
        return (
            <ScrollView
                contentContainerStyle={{ ...styles.container, padding: 15, alignItems: "center" }}
                refreshControl={
                    <RefreshControl
                        refreshing={refreshing}
                        onRefresh={onRefresh}
                        colors={["#000"]} // Optional: customize spinner color
                    />
                }>
                <Button
                    name="Create Home"
                    onPress={addHomeClicked}
                    marginStyles={{ marginTop: 20 }}
                    loading={false}
                />

                <Button
                    name="Join Home"
                    type="alternative"
                    onPress={joinHomeClicked}
                    marginStyles={{ marginTop: 20 }}
                    loading={false}
                />
            </ScrollView>
        );
    }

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
                        <UserNote text="Device state shown on all pages is informational only. It may not reflect the actual device condition." />
                        <DeviceList />
                    </View>
                )}

                {section === "Automations" && <AutomationList />}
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
