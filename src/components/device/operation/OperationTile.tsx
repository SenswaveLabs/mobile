import { View, Pressable } from "react-native";
import React from "react";
import Text from "@/components/common/Text";
import { useRouter } from "expo-router";

export type OperationType = "BooleanValue" | "NumberValue" | "IntegerValue" | "TextValue";

interface OperationTileProps {
    id: string;
    name: string;
    type: OperationType;
}

function OperationTile({ id, name, type }: OperationTileProps) {
    const router = useRouter();
    const icons = {
        BooleanValue: { letter: "B", colour: "#FFEAA0" },
        NumberValue: { letter: "N", colour: "#6590FF" },
        IntegerValue: { letter: "I", colour: "#6590FF" },
        TextValue: { letter: "T", colour: "#8EB995" },
    };

    const icon =
        type && icons[type as keyof typeof icons]
            ? icons[type]
            : { letter: "?", colour: "#33363F40" };

    return (
        <Pressable
            style={[
                {
                    height: 30,
                    margin: 10,
                    flexDirection: "row",
                    alignItems: "center",
                },
            ]}
            onPress={() =>
                router.push({
                    pathname: "dashboards/widgetSettings",
                    params: {
                        operationId: id,
                    },
                })
            }>
            <View
                style={[
                    {
                        backgroundColor: icon.colour,
                        aspectRatio: 1,
                        height: 40,
                        marginRight: 10,
                        borderRadius: 10,
                        justifyContent: "center",
                        alignItems: "center",
                    },
                ]}>
                <Text
                    style={{ fontSize: 30, alignContent: "center" }}
                    size={"xlarge"}
                    color={"onPrimary"}>
                    {icon.letter}
                </Text>
            </View>
            <View
                style={[
                    {
                        height: 40,
                        flex: 1,
                        borderRadius: 10,
                        justifyContent: "center",
                        paddingLeft: 10,
                    },
                ]}>
                <Text size={"medium"} color={"onPrimary"}>
                    {name}
                </Text>
            </View>
        </Pressable>
    );
}

export default OperationTile;
