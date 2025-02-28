import { useSession } from "@/contexts/SessionProvider";
import { Redirect, Stack } from "expo-router";
import React from "react";
import * as SplashScreen from "expo-splash-screen";
import ProfileHeader from "@/components/headers/ProfileHeader";
import { UserProvider } from "@/contexts/domain/UserProvider";
import { HttpClientProvider } from "@/contexts/HttpClientProvider";
import { useTheme } from "@/contexts/ThemeProvider";
import Text from "../../components/common/Text";
import { HomeProvider } from "@/contexts/domain/HomeProvider";
import { SignalRProvider } from "@/contexts/SignalRProvider";
import { LiveUpdateProvider } from "@/contexts/domain/LiveUpdateProvider";
import { DeviceListProvider } from "@/contexts/custom/DeviceListProvider";

SplashScreen.preventAutoHideAsync();

SplashScreen.setOptions({
    duration: 1000,
    fade: true,
});

export default function AppLayout() {
    const session = useSession();
    const theme = useTheme();

    if (session.session.loading) {
        console.debug("[App Layout] Loading...");
        return null;
    }

    SplashScreen.hide();

    if (!session.session.authenticated) {
        console.debug("[App Layout] Redirect to start...");
        return <Redirect href="start" />;
    }

    console.debug("[App Layout] Entering main application...");

    const screenOptions = {
        headerStyle: { backgroundColor: theme.current.colors.background },
        contentStyle: { backgroundColor: theme.current.colors.background },
    };

    return (
        <HttpClientProvider>
            <SignalRProvider>
                <UserProvider>
                    <HomeProvider>
                        <LiveUpdateProvider>
                            <DeviceListProvider>
                                <Stack screenOptions={screenOptions}>
                                    <Stack.Screen
                                        name="index"
                                        options={{ header: (props) => <ProfileHeader /> }}
                                    />

                                    <Stack.Screen
                                        name="user/profile"
                                        options={{
                                            headerTitle: () => (
                                                <Text
                                                    size={"xlarge"}
                                                    color={"onPrimary"}
                                                    bold={true}>
                                                    Profile
                                                </Text>
                                            ),
                                        }}
                                    />

                                    <Stack.Screen
                                        name="home/homes"
                                        options={{
                                            headerTitle: () => (
                                                <Text
                                                    size={"xlarge"}
                                                    color={"onPrimary"}
                                                    bold={true}>
                                                    My Homes
                                                </Text>
                                            ),
                                            presentation: "modal",
                                        }}
                                    />

                                    <Stack.Screen
                                        name="home/home"
                                        options={{
                                            headerTitle: () => (
                                                <Text
                                                    size={"xlarge"}
                                                    color={"onPrimary"}
                                                    bold={true}>
                                                    Home
                                                </Text>
                                            ),
                                        }}
                                    />
                                </Stack>
                            </DeviceListProvider>
                        </LiveUpdateProvider>
                    </HomeProvider>
                </UserProvider>
            </SignalRProvider>
        </HttpClientProvider>
    );
}
