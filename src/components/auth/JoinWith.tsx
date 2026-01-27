import { useTheme } from "@/contexts/ThemeProvider";
import { Pressable, View } from "react-native";
import Text from "../common/Text";
import Icon from "../common/Icon";
import { useToast } from "@/contexts/ToastProvider";
import { useSession } from "@/contexts/SessionProvider";
import { GoogleSignin, statusCodes } from "@react-native-google-signin/google-signin";
import React from "react";

const JoinWith: React.FC = () => {
    const theme = useTheme();
    const toast = useToast();
    const session = useSession();

    const loginWithGoogleClicked = async () => {
        try {
            await GoogleSignin.hasPlayServices();
            // allows to switch account
            await GoogleSignin.signOut();
            const userInfo = await GoogleSignin.signIn();

            if (userInfo["type"] === "cancelled") {
                console.info("User cancelled sign in with google.");
                return;
            }

            const serverAuthCode = userInfo["data"]?.["serverAuthCode"] ?? "";

            const result = await session.loginGoogle(serverAuthCode);

            if (result.isSuccess) {
                console.info("[Login Form] Google login successful.");
            } else {
                console.error("[Login Form] Google login failed.");
                toast.error(result.errorMessage!);
            }
        } catch (error: any) {
            if (error.code === statusCodes.SIGN_IN_CANCELLED) {
                console.warn("User cancelled the login flow");
            } else if (error.code === statusCodes.IN_PROGRESS) {
                console.warn("Sign-in in progress");
            } else if (error.code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) {
                toast.error("Play Services not available or outdated");
            } else {
                console.error("Google Sign-In error", error);
                toast.error("Google Sign-In error");
            }
        }
    };

    return (
        <View>
            <View
                style={{
                    flexDirection: "row",
                    padding: 35,
                    paddingHorizontal: 0,
                    alignItems: "center",
                    justifyContent: "center",
                }}>
                <View
                    style={{
                        backgroundColor: theme.current.colors.secondary,
                        height: 2,
                        width: "100%",
                        opacity: 0.6,
                    }}
                />

                <View
                    style={{
                        backgroundColor: theme.current.colors.background,
                        paddingHorizontal: 8,
                        position: "absolute",
                        height: 26,
                        justifyContent: "center",
                        alignSelf: "center",
                    }}>
                    <Text size={"small"} color={"onBackground"} bold>
                        or Join with
                    </Text>
                </View>
            </View>

            <View
                style={{
                    flexDirection: "row",
                    paddingHorizontal: 0,
                    alignItems: "center",
                    justifyContent: "center",
                }}>
                <View>
                    <Pressable
                        onPress={loginWithGoogleClicked}
                        style={({ pressed }) => [
                            {
                                opacity: pressed ? 0.7 : 1,
                            },
                        ]}>
                        <Icon icon={"logo-google"} size={32} color="onBackground" />
                    </Pressable>
                </View>
            </View>
        </View>
    );
};

export default JoinWith;
