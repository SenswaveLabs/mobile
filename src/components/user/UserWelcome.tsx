import { useUser } from "@/contexts/domain/UserProvider";
import React from "react";
import { View, StyleSheet } from "react-native";
import Text from "../common/Text";

function UserWelcome() {
    const user = useUser();

    let username = user.data.name;

    if (username.length > 12) {
        username = username.substring(0, 10) + "...";
    }

    return (
        <View style={styles.welcomeContainer}>
            <Text size={"title"} color={"onBackground"} style={{ marginRight: 5 }}>
                Hello
            </Text>
            <Text size={"title"} color={"complementary"} bold={true}>
                {username}!
            </Text>
        </View>
    );
}

export default UserWelcome;

const styles = StyleSheet.create({
    welcomeContainer: {
        alignItems: "flex-end",
        display: "flex",
        flexDirection: "row",
        width: "100%",
        height: "60%",
    },
});
