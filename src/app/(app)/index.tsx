import AutomationList from "@/components/automations/AutomationList";
import BottomTabs from "@/components/common/BottomTabs";
import Button from "@/components/common/Button";
import ConfirmDialog from "@/components/common/ConfirmDialog";
import ContentSection from "@/components/common/ContentSection";
import Icon from "@/components/common/Icon";
import Loading from "@/components/common/Loading";
import SectionHeaderAction from "@/components/common/SectionHeaderAction";
import { SectionTransition } from "@/components/common/tabMotion";
import { WhatsNewModal } from "@/components/common/WhatsNewModal";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { CircleAlert } from "lucide-react-native";
import DeviceList from "@/components/device/DeviceList";
import { homeListStyles } from "@/components/common/homeList";
import DeviceLayoutToggle from "@/components/device/DeviceLayoutToggle";
import NoHomeScreen from "@/components/home/NoHomeScreen";
import HomeStateWidget from "@/components/home/widgets/HomeStateWidget";
import RoomsView from "@/components/room/RoomsView";
import { useDeviceList } from "@/contexts/custom/DeviceListProvider";
import { useHomes } from "@/contexts/domain/HomeProvider";
import { useTheme } from "@/contexts/ThemeProvider";
import { useAutomationLayout, useDeviceLayout } from "@/hooks/useDeviceLayout";
import { useFocusEffect, useRouter } from "expo-router";
import React, { FC, useCallback, useRef, useState } from "react";
import { BackHandler, StyleSheet, Text, View } from "react-native";

type HomeSection = "devices" | "automations";
const homeSections: { key: HomeSection; label: string; icon: string }[] = [
    { key: "devices", label: "Devices", icon: "grid-outline" },
    { key: "automations", label: "Automations", icon: "flash-outline" },
];

const Index: FC = () => {
    const router = useRouter();
    const homes = useHomes();
    const devices = useDeviceList();
    const { layout, setLayout } = useDeviceLayout();
    const automationLayout = useAutomationLayout();
    const { colors } = useTheme().current;
    const [showExitDialog, setShowExitDialog] = useState(false);
    const [refreshing, setRefreshing] = useState(false);
    const [section, setSection] = useState<HomeSection>("devices");
    const [tabsHeight, setTabsHeight] = useState(0);
    const sectionRef = useRef(section);
    sectionRef.current = section;

    useFocusEffect(
        useCallback(() => {
            const subscription = BackHandler.addEventListener("hardwareBackPress", () => {
                // Back from another section returns to Devices before offering to exit.
                if (sectionRef.current !== "devices") setSection("devices");
                else setShowExitDialog(true);
                return true;
            });
            return () => {
                subscription.remove();
                setShowExitDialog(false);
            };
        }, []),
    );

    const onRefresh = async () => {
        setRefreshing(true);
        try {
            await homes.initializeCurrentHome();
        } finally {
            setRefreshing(false);
        }
    };

    const homeError = homes.error ? (
        <View style={styles.homeError}>
            <Alert icon={CircleAlert} variant="destructive">
                <AlertDescription>{homes.error}</AlertDescription>
            </Alert>
            <Button
                name="Retry"
                accessibilityLabel="Retry loading home"
                type="brand-outline"
                loading={refreshing}
                onPress={onRefresh}
            />
            {!homes.current && (
                <Button
                    name="Choose home"
                    type="brand-outline"
                    loading={false}
                    onPress={() => router.push("home/list")}
                />
            )}
        </View>
    ) : null;

    const canManage = homes.current?.isOwner || homes.current?.canManage;
    const hasDataSource = Boolean(homes.current?.dataSource?.id);

    return (
        <View style={[styles.container, { backgroundColor: colors.background }]}>
            <ConfirmDialog
                visible={showExitDialog}
                title="Exit App"
                content="Do you want to exit Senswave?"
                confirmLabel="Exit"
                destructive={false}
                iconName="exit-outline"
                onCancel={() => setShowExitDialog(false)}
                onConfirm={() => BackHandler.exitApp()}
            />
            {homes.loading && !homes.current ? (
                <Loading />
            ) : !homes.current && homes.error ? (
                homeError
            ) : !homes.current ? (
                <NoHomeScreen
                    onCreateHome={() =>
                        router.push({ pathname: "home/add", params: { firstHome: "first" } })
                    }
                    onJoinHome={() => router.push({ pathname: "home/join" })}
                    refreshing={refreshing}
                    onRefresh={onRefresh}
                />
            ) : (
                <>
                    <WhatsNewModal />
                    <SectionTransition
                        section={section}
                        from={section === "automations" ? "right" : "left"}>
                        {section === "automations" ? (
                            <AutomationList
                                layout={automationLayout.layout}
                                onLayoutChange={automationLayout.setLayout}
                                bottomInset={tabsHeight}
                                notice={
                                    <>
                                        {homeError}
                                        <HomeStateWidget />
                                    </>
                                }
                            />
                        ) : (
                            <DeviceList
                                layout={layout}
                                bottomInset={tabsHeight}
                                header={
                                    <View style={homeListStyles.header}>
                                        {homeError}
                                        <HomeStateWidget />
                                        <View style={homeListStyles.heading}>
                                            <ContentSection
                                                title="Devices"
                                                helper={
                                                    devices.devices.some(
                                                        (device) => device.permissions?.manages,
                                                    )
                                                        ? canManage && homes.current?.rooms.length
                                                            ? "Hold a room or device for settings."
                                                            : "Hold a device for settings."
                                                        : undefined
                                                }
                                                headerAction={
                                                    <View style={homeListStyles.headingActions}>
                                                        {canManage &&
                                                        hasDataSource &&
                                                        (devices.loading ||
                                                            devices.error ||
                                                            devices.devices.length > 0) ? (
                                                            <SectionHeaderAction
                                                                label="Add device"
                                                                accessibilityLabel="Add device"
                                                                icon={
                                                                    <Icon
                                                                        icon="add-outline"
                                                                        size={18}
                                                                        color="brand"
                                                                    />
                                                                }
                                                                onPress={() =>
                                                                    router.navigate("device/add")
                                                                }
                                                            />
                                                        ) : null}
                                                        <DeviceLayoutToggle
                                                            layout={layout}
                                                            onChange={setLayout}
                                                        />
                                                    </View>
                                                }
                                            />
                                        </View>
                                        <RoomsView />
                                    </View>
                                }
                                footer={
                                    <View style={styles.note}>
                                        <Icon
                                            icon="information-circle-outline"
                                            size={18}
                                            color="brand"
                                        />
                                        <Text
                                            style={[styles.noteText, { color: colors.authMuted }]}>
                                            Device state shown on all pages is informational only.
                                            It may not reflect the actual device condition.
                                        </Text>
                                    </View>
                                }
                            />
                        )}
                    </SectionTransition>
                    {/* Floats over the list, which scrolls behind it and reserves its height. */}
                    <View
                        pointerEvents="box-none"
                        style={styles.tabs}
                        onLayout={({ nativeEvent }) =>
                            setTabsHeight(Math.ceil(nativeEvent.layout.height))
                        }>
                        <BottomTabs
                            accessibilityLabel="Home sections"
                            items={homeSections}
                            value={section}
                            onChange={setSection}
                        />
                    </View>
                </>
            )}
        </View>
    );
};

export default Index;

const styles = StyleSheet.create({
    homeError: { padding: 16, gap: 12, width: "100%", maxWidth: 448, alignSelf: "center" },
    container: { flex: 1 },
    tabs: { position: "absolute", left: 0, right: 0, bottom: 0 },
    note: { flexDirection: "row", alignItems: "flex-start", gap: 8, marginTop: 24 },
    noteText: { flex: 1, fontSize: 14, lineHeight: 20 },
});
