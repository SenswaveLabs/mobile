import ImageButton from "@/components/common/ImageButton";
import Text from "@/components/common/Text";
import { useSession } from "@/contexts/SessionProvider";
import { useTheme } from "@/contexts/ThemeProvider";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import { View, StyleSheet, SafeAreaView, TouchableOpacity, Button } from "react-native";

export default function Login() {
    const theme = useTheme();
    const session = useSession();
    const router = useRouter();

    const [loading, setLoading] = useState(false);

    const rememberMeClicked = async () => {
        await session.toogleRememberMe();
    };

    const handleLogin = async (values: any) => {
        try {
            setLoading(true);
        } finally {
            setLoading(false);
        }
    };

    const submitClicked = (values: any) => {
        console.debug("[Login Page] Login clicked");
        handleLogin(values);
    };

    const backClicked = () => {
        if (loading) {
            return;
        }

        console.debug("[Login Page] Back clicked");
        router.back();
    };

    const forgotPasswordClicked = () => {
        console.debug("[Login Page] Open forgot password page");
        router.push({ pathname: "forgotPassword" });
    };

    const registerClicked = () => {
        console.debug("[Login Page] Open register page");
        router.push({ pathname: "register" });
    };

    return (
        <SafeAreaView
            style={[styles.container, { backgroundColor: theme.current.colors.background }]}>
            <View style={styles.header}>
                <ImageButton
                    onPress={backClicked}
                    loading={loading}
                    marginStyles={{ marginLeft: 15 }}
                />
            </View>
            <View style={styles.content}>
                <Text style={styles.contentTitle} size={"title"} color={"onBackground"} bold={true}>
                    Welcome Back!
                </Text>

                <View style={styles.contentContainer}>
                    <Button title="Login" onPress={submitClicked} />
                    <Button title="Remember Me" onPress={rememberMeClicked} />
                    <Button title="Forgot Password" onPress={forgotPasswordClicked} />
                </View>
            </View>
            <View style={styles.footer}>
                <View style={styles.footerRegisterContainer}>
                    <Text
                        style={styles.footerRegisterQuestion}
                        color={"onBackground"}
                        size={"medium"}>
                        Don't have an account?
                    </Text>
                    <TouchableOpacity onPress={registerClicked}>
                        <Text color={"complementary"} size={"medium"} style={styles.footerRegister}>
                            Register here!
                        </Text>
                    </TouchableOpacity>
                </View>
            </View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        alignItems: "center",
    },
    header: {
        height: "15%",
        width: "100%",
        justifyContent: "center",
        paddingTop: 30,
    },
    content: {
        height: "70%",
        width: "100%",
    },
    contentTitle: {
        paddingHorizontal: 15,
        marginBottom: 15,
    },
    contentContainer: {
        alignItems: "center",
        width: "100%",
    },
    footer: {
        height: "15%",
        justifyContent: "center",
        padding: 25,
    },
    footerRegisterContainer: {
        margin: 0,
        padding: 0,
        paddingTop: 5,
        flexDirection: "row",
        justifyContent: "center",
    },
    footerRegisterQuestion: {
        fontSize: 16,
    },
    footerRegister: {
        marginLeft: 5,
        fontSize: 16,
    },
});
