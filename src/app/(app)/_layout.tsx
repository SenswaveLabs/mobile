import { useSession } from "@/contexts/SessionProvider";
import { Redirect, Stack } from "expo-router";
import React from "react";
import * as SplashScreen from "expo-splash-screen";
import ProfileHeader from "@/components/headers/ProfileHeader";
import { useTheme } from "@/contexts/ThemeProvider";
import { HomeProvider } from "@/contexts/domain/HomeProvider";
import { LiveUpdateProvider } from "@/contexts/domain/LiveUpdateProvider";
import { DeviceListProvider } from "@/contexts/custom/DeviceListProvider";
import DefaultHeader from "@/components/headers/DefaultHeader";
import { DeviceProvider } from "@/contexts/custom/DeviceProvider";
import Loading from "@/components/common/Loading";
import { ModalProvider } from "@/contexts/ModalProvider";
import { AutomationListProvider } from "@/contexts/custom/AutomationListProvider";
import AutomationProvider from "@/contexts/custom/AutomationProvider";

SplashScreen.preventAutoHideAsync();

SplashScreen.setOptions({
    duration: 1000,
    fade: true,
});

function InternalLayout() {
    const theme = useTheme();

    const screenOptions = {
        headerStyle: { backgroundColor: theme.current.colors.background },
        contentStyle: { backgroundColor: theme.current.colors.background },
    };

    return (
        <Stack screenOptions={screenOptions}>
            <Stack.Screen name="index" options={{ header: () => <ProfileHeader /> }} />

            <Stack.Screen
                name="user/profile"
                options={{
                    header: () => <DefaultHeader titlePrefix="My profile" variant="brand" />,
                }}
            />

            <Stack.Screen
                name="user/privacy"
                options={{
                    header: () => <DefaultHeader titlePrefix="Privacy policy" variant="brand" />,
                }}
            />

            <Stack.Screen
                name="user/terms"
                options={{
                    header: () => <DefaultHeader titlePrefix="Terms" variant="brand" />,
                }}
            />

            <Stack.Screen
                name="user/info"
                options={{
                    header: () => <DefaultHeader titlePrefix="App information" variant="brand" />,
                }}
            />

            <Stack.Screen
                name="home/list"
                options={{
                    header: () => <DefaultHeader titlePrefix="Homes" variant="brand" />,
                    contentStyle: { backgroundColor: theme.current.colors.authBackground },
                }}
            />

            <Stack.Screen
                name="home/details"
                options={{
                    header: () => <DefaultHeader titlePrefix="Home settings" variant="brand" />,
                }}
            />

            <Stack.Screen
                name="home/add"
                options={{
                    header: () => <DefaultHeader titlePrefix="Create home" variant="brand" />,
                }}
            />

            <Stack.Screen
                name="home/share"
                options={{
                    header: () => <DefaultHeader titlePrefix="Invite someone" variant="brand" />,
                }}
            />

            <Stack.Screen
                name="home/join"
                options={{
                    header: () => <DefaultHeader titlePrefix="Join home" variant="brand" />,
                }}
            />

            <Stack.Screen
                name="home/dataSource/select"
                options={{
                    header: () => <DefaultHeader titlePrefix="Data sources" variant="brand" />,
                }}
            />

            <Stack.Screen
                name="home/room/add"
                options={{
                    header: () => <DefaultHeader titlePrefix="Create room" variant="brand" />,
                }}
            />

            <Stack.Screen
                name="home/room/details"
                options={{
                    header: () => <DefaultHeader titlePrefix="Room" variant="brand" />,
                }}
            />

            <Stack.Screen
                name="device/device"
                options={{
                    header: () => <DefaultHeader titlePrefix="Device" variant="brand" />,
                }}
            />

            <Stack.Screen
                name="device/add"
                options={{
                    headerShown: true,
                    header: () => <DefaultHeader titlePrefix="Create device" variant="brand" />,
                }}
            />

            <Stack.Screen
                name="device/details"
                options={{
                    headerShown: true,
                    header: () => <DefaultHeader titlePrefix="Device settings" variant="brand" />,
                }}
            />

            <Stack.Screen
                name="device/dashboard/layout"
                options={{
                    headerShown: true,
                    header: () => <DefaultHeader titlePrefix="Edit layout" variant="brand" />,
                }}
            />

            <Stack.Screen
                name="device/widget/details"
                options={{
                    headerShown: true,
                    header: () => <DefaultHeader titlePrefix="Widget" variant="brand" />,
                }}
            />

            <Stack.Screen
                name="device/widget/add"
                options={{
                    headerShown: true,
                    header: () => <DefaultHeader titlePrefix="Create widget" variant="brand" />,
                }}
            />

            <Stack.Screen
                name="device/widget/list"
                options={{
                    headerShown: true,
                    header: () => <DefaultHeader titlePrefix="Widgets" variant="brand" />,
                }}
            />

            <Stack.Screen
                name="device/operation/details"
                options={{
                    headerShown: true,
                    header: () => <DefaultHeader titlePrefix="Operation" variant="brand" />,
                }}
            />

            <Stack.Screen
                name="device/operation/add"
                options={{
                    headerShown: true,
                    header: () => <DefaultHeader titlePrefix="Create operation" variant="brand" />,
                }}
            />

            <Stack.Screen name="device/operation/list" options={{ headerShown: false }} />

            <Stack.Screen
                name="device/dashboard/details"
                options={{
                    headerShown: true,
                    header: () => <DefaultHeader titlePrefix="Dashboard" variant="brand" />,
                }}
            />

            <Stack.Screen
                name="device/dashboard/add"
                options={{
                    headerShown: true,
                    header: () => <DefaultHeader titlePrefix="Create dashboard" variant="brand" />,
                }}
            />

            <Stack.Screen
                name="device/dashboard/placeWidget"
                options={{
                    headerShown: true,
                    header: () => <DefaultHeader titlePrefix="Add widget" variant="brand" />,
                }}
            />

            <Stack.Screen
                name="dataSource/list"
                options={{
                    header: () => <DefaultHeader titlePrefix="Data sources" variant="brand" />,
                }}
            />

            <Stack.Screen
                name="dataSource/add"
                options={{
                    header: () => (
                        <DefaultHeader titlePrefix="Create data source" variant="brand" />
                    ),
                }}
            />

            <Stack.Screen
                name="dataSource/details"
                options={{
                    header: () => <DefaultHeader titlePrefix="Data source" variant="brand" />,
                }}
            />

            <Stack.Screen
                name="dataSource/brokers/startBrokerClient"
                options={{
                    header: () => (
                        <DefaultHeader titlePrefix="Start broker client" variant="brand" />
                    ),
                }}
            />

            <Stack.Screen
                name="dataSource/brokers/addSubscription"
                options={{
                    header: () => <DefaultHeader titlePrefix="Add subscription" variant="brand" />,
                }}
            />
            <Stack.Screen
                name="automation/list"
                options={{
                    headerShown: true,
                    header: () => <DefaultHeader titlePrefix="Automations" variant="brand" />,
                    contentStyle: { backgroundColor: theme.current.colors.background },
                }}
            />

            <Stack.Screen
                name="automation/details"
                options={{
                    header: () => <DefaultHeader titlePrefix="Automation" variant="brand" />,
                }}
            />

            <Stack.Screen
                name="automation/results/add"
                options={{
                    headerShown: true,
                    header: () => <DefaultHeader titlePrefix="Add result" variant="brand" />,
                }}
            />

            <Stack.Screen
                name="automation/add"
                options={{
                    headerShown: true,
                    header: () => <DefaultHeader titlePrefix="Create automation" variant="brand" />,
                }}
            />

            <Stack.Screen
                name="automation/conditions/add"
                options={{
                    headerShown: true,
                    header: () => <DefaultHeader titlePrefix="Add condition" variant="brand" />,
                }}
            />
        </Stack>
    );
}

export default function RootLayout() {
    const session = useSession();

    if (session.session.loading) {
        console.debug("[App Layout] Loading...");
        return <Loading activityColor="textOnBackground" />;
    }

    SplashScreen.hide();

    if (session.maintenance) {
        console.debug("[App Layout] Redirect to maintenance...");
        return <Redirect href="maintenance" />;
    }

    if (!session.session.authenticated) {
        console.debug("[App Layout] Redirect to start...");
        return <Redirect href="start" />;
    }

    console.debug("[App Layout] Entering main application...");

    return (
        <HomeProvider>
            <DeviceListProvider>
                <DeviceProvider>
                    <AutomationListProvider>
                        <AutomationProvider>
                            <LiveUpdateProvider>
                                <ModalProvider>
                                    <InternalLayout />
                                </ModalProvider>
                            </LiveUpdateProvider>
                        </AutomationProvider>
                    </AutomationListProvider>
                </DeviceProvider>
            </DeviceListProvider>
        </HomeProvider>
    );
}
