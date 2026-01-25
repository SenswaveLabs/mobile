import React from "react";
import { FC, useEffect, useState } from "react";
import { View, StyleSheet, TouchableOpacity, Pressable } from "react-native";
import { useSession } from "@/contexts/SessionProvider";
import Input from "../common/Input";
import Button from "../common/Button";
import { useRouter } from "expo-router";
import { useToast } from "@/contexts/ToastProvider";
import { Switch } from "../common/Switch";
import Text from "../common/Text";
import { useTheme } from "@/contexts/ThemeProvider";
import Icon from "../common/Icon";
import { GoogleSignin, statusCodes } from "@react-native-google-signin/google-signin";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { keyboardOffset } from "@/styles/defaultStyles";

export const LoginForm: FC = () => {
    const session = useSession();
    const router = useRouter();
    const toasts = useToast();
    const theme = useTheme();

    const [confirmEmailButton, setConfirmEmailButton] = useState(false);
    const [confirmEmailButtonLoading, setConfirmEmailButtonLoading] = useState(false);
    const [lastEmailSentAt, setLastEmailSentAt] = useState<Date | null>(null);

    const [loading, setLoading] = useState(false);

    const [email, setEmail] = useState("");
    const [emailError, setEmailError] = useState("");

    const [password, setPassword] = useState("");
    const [passwordError, setPasswordError] = useState("");

    useEffect(() => {
        GoogleSignin.configure({
            //androidClientId: process.env.EXPO_PUBLIC_APP_GOOGLE_CLIENT_ID_ANDROID,
            iosClientId: process.env.EXPO_PUBLIC_APP_GOOGLE_CLIENT_ID_IOS,
            webClientId: process.env.EXPO_PUBLIC_API_GOOGLE_CLIENT_ID,
            offlineAccess: true,
            scopes: ["profile", "email", "openid"],
        });
    }, []);

    const loginClicked = async () => {
        setLoading(true);

        if (!validateForm()) {
            console.info("[Login Form] Form is not valid.");
            toasts.error("Please fill in all required fields.");
            setLoading(false);
            return;
        }

        const result = await session.login(email, password);

        if (!result.isSuccess) {
            toasts.error(result.errorMessage || "Unexpected fail during login.");

            setConfirmEmailButton(result.data ?? true);
        }

        setLoading(false);
    };

    const loginWithGoogleClicked = async () => {
        setLoading(true);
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
                toasts.error(result.errorMessage!);
            }
        } catch (error: any) {
            if (error.code === statusCodes.SIGN_IN_CANCELLED) {
                console.warn("User cancelled the login flow");
            } else if (error.code === statusCodes.IN_PROGRESS) {
                console.warn("Sign-in in progress");
            } else if (error.code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) {
                toasts.error("Play Services not available or outdated");
            } else {
                console.error("Google Sign-In error", error);
                toasts.error("Google Sign-In error");
            }
        } finally {
            setLoading(false);
        }
    };

    const forgotClicked = () => {
        console.debug("[Login Form] Forgot password clicked.");

        router.push({ pathname: "forgotPassword" });
    };

    const resendConfirmEmailClicked = async () => {
        console.debug("[Loading Form] Resend confirmation email.");

        const now = new Date();

        if (lastEmailSentAt && now.getTime() - lastEmailSentAt.getTime() < 60000) {
            const secondsLeft = Math.ceil(
                (60000 - (now.getTime() - lastEmailSentAt.getTime())) / 1000,
            );
            toasts.error(`Please wait ${secondsLeft}s before resending.`);
            return;
        }

        setConfirmEmailButtonLoading(true);

        if (!validateEmail()) {
            console.info("[Login Form] Form is not valid.");
            toasts.error("Please provide valid email.");
            setConfirmEmailButtonLoading(false);
            return;
        }

        const result = await session.resendEmailConfirmationMessage(email);

        if (result.isSuccess) {
            toasts.success("Confirm email resend, check your mail.");
            setLastEmailSentAt(now);
        } else {
            toasts.error(result.errorMessage!);
        }

        setConfirmEmailButtonLoading(false);
    };

    useEffect(() => {
        validateForm();

        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [email, password]);

    const validateForm = (): boolean => {
        if (password === "") {
            setPasswordError("");
            return false;
        }

        const isEmailValid = validateEmail();

        if (!isEmailValid) return false;

        if (!password) {
            setPasswordError("Password is required.");
            return false;
        }

        if (password.length > 64) {
            setPasswordError("Too long password.");
            return false;
        }

        setPasswordError("");

        return true;
    };

    const validateEmail = (): boolean => {
        if (email === "") {
            setEmailError("");
            return false;
        }

        if (!email) {
            setEmailError("Email is required.");
            return false;
        }

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (!emailRegex.test(email)) {
            setEmailError("Email is not valid.");
            return false;
        }

        setEmailError("");

        return true;
    };

    return (
        <KeyboardAwareScrollView bottomOffset={keyboardOffset} style={styles.container}>
            <Input
                error={emailError}
                value={email}
                setValue={setEmail}
                title="Email"
                placeholder="eaxmple@gmail.com"
                trim={true}
            />

            <Input
                error={passwordError}
                value={password}
                setValue={setPassword}
                title="Password"
                placeholder="MySecretPassword"
                password={true}
            />

            <View style={styles.textContainer}>
                <View
                    style={{
                        width: "50%",
                        flexDirection: "row",
                        alignItems: "center",
                        gap: 10,
                    }}>
                    <Switch
                        value={{ value: session.rememberMe }}
                        onPress={session.toogleRememberMe}
                        orientation={"horizontal"}
                        style={{ height: 26, width: 50 }}
                    />

                    <Text size="small" color="onBackground">
                        Remember me
                    </Text>
                </View>

                <View
                    style={{
                        width: "50%",
                        alignItems: "flex-end",
                        justifyContent: "center",
                    }}>
                    <TouchableOpacity
                        style={{
                            alignItems: "center",
                        }}
                        onPress={forgotClicked}>
                        <Text bold={true} size={"small"} color={"onBackground"}>
                            Forgot Password?
                        </Text>
                    </TouchableOpacity>
                </View>
            </View>

            <Button
                name="Login"
                type="alternative"
                onPress={loginClicked}
                loading={loading}
                marginStyles={{ marginBottom: 15 }}
            />

            {confirmEmailButton && (
                <Button
                    name="Resend Email Confirmation Message"
                    loading={confirmEmailButtonLoading}
                    onPress={resendConfirmEmailClicked}
                />
            )}

            {confirmEmailButton && (
                <View style={{ alignItems: "center", marginTop: 5 }}>
                    <Text size={"small"} color={"error"}>
                        If you haven’t received the message, check your spam or junk folder.
                    </Text>
                </View>
            )}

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
        </KeyboardAwareScrollView>
    );
};

const styles = StyleSheet.create({
    container: {
        width: "100%",
        padding: 0,
        margin: 0,
        marginTop: 10,
    },
    textContainer: {
        flexDirection: "row",
        paddingTop: 5,
        paddingBottom: 10,
    },
    forgotPassword: {
        textAlign: "center",

        width: "100%",
    },
    rememberMe: {
        marginTop: 8,
        marginBottom: 8,
    },
});
