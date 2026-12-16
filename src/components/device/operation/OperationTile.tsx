import { Pressable, View, StyleSheet, Text } from "react-native";
import React, { FC } from "react";
import { useTheme } from "@/contexts/ThemeProvider";
import { useRouter } from "expo-router";
import { OperationType } from "@/contexts/custom/DeviceListProvider";
import ListRow from "@/components/common/ListRow";

interface OperationTileProps {
    id: string;
    deviceId?: string;
    name: string;
    type: OperationType;
    disablePress?: boolean;
    variant?: "list" | "header";
    separator?: boolean;
}

const OperationTile: FC<OperationTileProps> = ({
    id,
    deviceId,
    name,
    type,
    disablePress = false,
    variant = "list",
    separator = false,
}: OperationTileProps) => {
    const router = useRouter();
    const { colors } = useTheme().current;

    const icons = {
        Boolean: "B",
        Number: "N",
        Integer: "I",
        Text: "T",
        HexColor: "HC",
        Options: "O",
    };

    const letter = Object.prototype.hasOwnProperty.call(icons, type) ? icons[type] : "?";

    const onOperationClicked = () => {
        if (disablePress) {
            console.info("[OperationTile] Operation Clicked but disabled.");
            return;
        }

        console.info("[OperationTile] Operation Clicked.");
        router.push({
            pathname: "device/operation/details",
            params: {
                operationId: id,
                ...(deviceId ? { deviceId } : {}),
            },
        });
    };

    if (variant === "header")
        return (
            <Pressable
                cssInterop={false}
                accessibilityRole={disablePress ? "header" : "button"}
                accessibilityLabel={`${name}, operation, ${type}`}
                accessibilityHint={disablePress ? undefined : "Opens operation details"}
                disabled={disablePress}
                onPress={onOperationClicked}
                style={({ pressed }) => [styles.header, pressed && styles.pressed]}>
                <View style={[styles.typeIcon, { backgroundColor: colors.authForeground }]}>
                    <Text style={[styles.letter, { color: colors.authBackground }]}>{letter}</Text>
                </View>
                <View style={styles.headerText}>
                    <Text
                        style={[styles.headerTitle, { color: colors.authForeground }]}
                        numberOfLines={2}>
                        {name}
                    </Text>
                    <Text style={[styles.headerMeta, { color: colors.authMuted }]}>
                        Operation · {type}
                    </Text>
                </View>
            </Pressable>
        );

    return (
        <ListRow
            title={name}
            separator={separator}
            description={type}
            leading={
                <View style={[styles.typeIcon, { backgroundColor: colors.authForeground }]}>
                    <Text style={[styles.letter, { color: colors.authBackground }]}>{letter}</Text>
                </View>
            }
            onPress={onOperationClicked}
            disabled={disablePress}
        />
    );
};

const styles = StyleSheet.create({
    letter: { fontSize: 13, lineHeight: 18, fontWeight: "700" },
    header: { minHeight: 48, flexDirection: "row", alignItems: "center", gap: 12 },
    headerText: { flex: 1, minWidth: 0 },
    headerTitle: { fontSize: 16, lineHeight: 22, fontWeight: "600" },
    headerMeta: { fontSize: 12, lineHeight: 16 },
    pressed: { opacity: 0.72 },
    typeIcon: {
        width: 28,
        height: 28,
        borderRadius: 14,
        justifyContent: "center",
        alignItems: "center",
    },
});

export default OperationTile;
