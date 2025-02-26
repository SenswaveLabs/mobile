import React from "react";
import { View, StyleSheet } from "react-native";
import Text from "../common/Text";
import UserProfileImage from "../user/UserProfileImage";
import UserWelcome from "../user/UserWelcome";

const ProfileHeader = () => {
    return (
        <View style={styles.header}>
            <View style={styles.textContainer}>
                <Text size={"medium"} color={"onPrimary"}>
                    My App
                </Text>
                <UserWelcome />
            </View>
            <View style={styles.imageContainer}>
                <UserProfileImage size={64} enableNavigation={true} />
            </View>
        </View>
    );
};

export default ProfileHeader;

const styles = StyleSheet.create({
    header: {
        margin: 0,
        height: 84,
        paddingHorizontal: 15,
        display: "flex",
        flexDirection: "row",
        justifyContent: "center",
        alignItems: "center",
        backgroundColor: "transparent",
    },
    textContainer: {
        display: "flex",
        justifyContent: "center",
        paddingBottom: 7,
        height: "100%",
        width: "75%",
    },
    imageContainer: {
        display: "flex",
        paddingBottom: 7,
        width: "25%",
        alignItems: "center",
        justifyContent: "center",
    },
});
