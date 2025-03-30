import React from "react";
import { FC, useEffect, useState } from "react";
import { View, StyleSheet, TouchableOpacity } from "react-native";
import { useSession } from "@/contexts/SessionProvider";
import Input from "../common/Input";
import Button from "../common/Button";
import Text from "../common/Text";
import { useRouter } from "expo-router";
import Checkbox from "expo-checkbox";
import { useTheme } from "@/contexts/ThemeProvider";
import { useToast } from "@/contexts/ToastProvider";
import { isDevelopment } from "@/utils/configuration";

export const LoginForm: FC = () => {
    const session = useSession();
    const router = useRouter();
    const theme = useTheme();
    const toasts = useToast();

    const [loading, setLoading] = useState(false);

    const emailValue = isDevelopment() ? "user2@gmail.com" : "";
    const [email, setEmail] = useState(emailValue);
    const [emailError, setEmailError] = useState("");

    const passwordValue = isDevelopment() ? "User123!" : "";
    const [password, setPassword] = useState(passwordValue);
    const [passwordError, setPasswordError] = useState("");

    const loginClicked = async () => {
        setLoading(true);

        if (!validateForm()) {
            console.info("[Login Form] Form is not valid.");
            setLoading(false);
            return;
        }

        const result = await session.login(email, password);

        if (result.isSuccess) {
            console.info("[Login Form] Login successful.");
        } else {
            toasts.error(result.errorMessage!);
        }

        setLoading(false);
    };

    const forgotClicked = () => {
        console.debug("[Login Form] Forgot password clicked.");
        router.push({ pathname: "forgot" });
    };

    useEffect(() => {
        validateForm();

        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [email, password]);

    const validateForm = (): boolean => {
        if (email === "" && password === "") {
            setEmailError("");
            setPasswordError("");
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

    return (
        <View style={styles.container}>
            <Input
                error={emailError}
                value={email}
                setValue={setEmail}
                title="Email"
                placeholder="eaxmple@gmail.com"
            />

            <Input
                error={passwordError}
                value={password}
                setValue={setPassword}
                title="Password"
                placeholder="Password"
                password={true}
            />

            <View style={styles.textContainer}>
                <Checkbox
                    style={styles.rememberMe}
                    value={session.rememberMe}
                    color={theme.current.colors.secondary}
                    onValueChange={session.toogleRememberMe}
                />
                <Text size="small" color="onBackground">
                    {" "}
                    Remember me{" "}
                </Text>
            </View>

            <Button name="Login" type="alternative" onPress={loginClicked} loading={loading} />

            <TouchableOpacity onPress={forgotClicked}>
                <Text
                    style={styles.forgotPassword}
                    bold={true}
                    size={"small"}
                    color={"onBackground"}>
                    Forgot Password?
                </Text>
            </TouchableOpacity>
        </View>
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
        gap: 5,
        alignItems: "center",
    },
    forgotPassword: {
        marginTop: 10,
        marginBottom: 5,
        textAlign: "center",
        width: "100%",
    },
    rememberMe: {
        marginTop: 8,
        marginBottom: 8,
    },
});
