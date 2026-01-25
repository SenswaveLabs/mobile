import ImageButton from "@/components/common/ImageButton";
import { useHttpClient } from "@/contexts/HttpClientProvider";
import { useTheme } from "@/contexts/ThemeProvider";
import { useToast } from "@/contexts/ToastProvider";
import { shadowStyles } from "@/styles/shadowStyles";
import { HomeRolesToName } from "@/types/HomeTypes";
import { View, StyleSheet, Alert } from "react-native";
import Text from "../common/Text";

interface HomeSharingListItemProps {
    id: string;
    email: string;
    type: string;
    onRemove: () => void;
}

function HomeSharingListItem({ id, email, type, onRemove }: HomeSharingListItemProps) {
    const theme = useTheme();
    const httpClient = useHttpClient();
    const toast = useToast();

    const removeSharing = async () => {
        try {
            const result = await httpClient.delete(`/v1/homes/sharings/${id}`);
            if (result.isSuccess) {
                toast.success("Sharing removed");
                onRemove();
            } else {
                toast.error("Failed to remove sharing");
            }
        } catch (error) {
            console.error("Failed to remove sharing", error);
            toast.error("Failed to remove sharing");
        }
    };

    const removalAlert = () => {
        Alert.alert("Confirm Removal", `Are you sure you want to remove sharing with ${email}?`, [
            { text: "Cancel", style: "cancel" },
            { text: "Remove", style: "destructive", onPress: removeSharing },
        ]);
    };

    return (
        <View style={styles.container}>
            <View
                style={[
                    styles.itemContainer,
                    { backgroundColor: theme.current.colors.primary },
                    shadowStyles.default,
                ]}>
                <Text size={"medium"} color={"onPrimary"} bold>
                    {email}
                </Text>
                <Text size={"small"} color={"onPrimary"}>
                    {HomeRolesToName.get(type) ?? "Role not found"}
                </Text>
            </View>
            <View style={styles.iconContainer}>
                <ImageButton
                    onPress={removalAlert}
                    icon={"person-remove-outline"}
                    size={24}
                    additionalStyles={styles.buttonStyles}
                />
            </View>
        </View>
    );
}

export default HomeSharingListItem;

const styles = StyleSheet.create({
    buttonStyles: {
        height: "100%",
        alignContent: "center",
        justifyContent: "center",
        paddingHorizontal: 10,
    },
    icon: {
        borderRadius: 8,
        alignItems: "center",
        justifyContent: "center",
        padding: 6,
        paddingHorizontal: 12,
    },
    container: {
        width: "100%",
        flexDirection: "row",
        display: "flex",
        flex: 1,
    },
    itemContainer: {
        alignItems: "flex-start",
        borderRadius: 8,
        padding: 8,
        paddingHorizontal: 12,
        flex: 1,
    },
    textAndIconContainer: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        width: "100%",
    },
    iconContainer: {
        marginLeft: 10,
    },
    emailText: {
        fontSize: 18,
        fontWeight: "bold",
    },
    typeText: {
        fontSize: 14,
    },
});
