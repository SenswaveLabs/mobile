import React, { useState } from "react";
import { View, TextInput, StyleSheet, FlatList, TouchableOpacity } from "react-native";
import ImageButton from "@/components/common/ImageButton";
import { useTheme } from "@/contexts/ThemeProvider";
import { shadowStyles } from "@/styles/shadowStyles";
import Text from "@/components/common/Text";
import Icon from "./Icon";

interface JsonPathSelectorProps {
    jsonNames: string[];
    setJsonNames: (names: string[]) => void;
    editable?: boolean;
}

const JsonPathSelector: React.FC<JsonPathSelectorProps> = ({
    jsonNames,
    setJsonNames,
    editable = true,
}) => {
    const [newPath, setNewPath] = useState<string>("");
    const theme = useTheme();

    const addPath = () => {
        if (newPath.trim() !== "") {
            setJsonNames([...jsonNames, newPath.trim()]);
            setNewPath("");
        }
    };

    const removePath = () => {
        if (jsonNames.length > 0) {
            setJsonNames(jsonNames.slice(0, -1));
        }
    };

    return (
        <View style={styles.container}>
            <Text bold={true} size={"medium"} color={"onBackground"}>
                Json Fields Path
            </Text>

            {editable && (
                <View style={styles.inputContainer}>
                    <View
                        style={{
                            flex: 1,
                            backgroundColor: theme.current.colors.primary,
                            ...shadowStyles.default,
                            borderRadius: 10,
                            margin: 0,
                        }}>
                        <TextInput
                            style={{
                                flex: 1,
                                padding: 10,
                                color: theme.current.colors.textOnPrimary,
                            }}
                            placeholderTextColor={theme.current.colors.textOnBackground}
                            multiline={false}
                            numberOfLines={1}
                            value={newPath}
                            onChangeText={setNewPath}
                            placeholder="Nested json field name"
                        />
                    </View>
                    <ImageButton size={30} icon="add-outline" onPress={addPath} />
                </View>
            )}  

            <FlatList
                removeClippedSubviews={false}
                data={jsonNames}
                keyExtractor={(item, index) => index.toString()}
                horizontal
                renderItem={({ item, index }) => (
                    <View
                        style={{
                            ...styles.itemContainer,
                            backgroundColor: theme.current.colors.primary,
                            borderColor: theme.current.colors.secondary,
                            borderWidth: 1,
                        }}>
                        <Text style={styles.itemText} size={"small"} color="onPrimary">
                            {item}
                        </Text>
                        {editable && index === jsonNames.length - 1 && (
                            <TouchableOpacity onPress={removePath}>
                                <Icon icon="trash-outline" size={20} color="error" />
                            </TouchableOpacity>
                        )}
                    </View>
                )}
                ListEmptyComponent={
                    <View
                        style={{
                            ...styles.itemContainer,
                            backgroundColor: theme.current.colors.primary,
                            borderColor: theme.current.colors.secondary,
                            borderWidth: 1,
                        }}>
                        <Text size={"small"} color={"onPrimary"}>
                            Missing json mappings
                        </Text>
                    </View>
                }
                showsHorizontalScrollIndicator={false}
                style={{ padding: 5, paddingLeft: 0 }}
            />
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        marginBottom: 15,
    },
    itemContainer: {
        flexDirection: "row",
        alignItems: "center",
        padding: 10,
        marginRight: 5,
        borderRadius: 10,
    },
    itemText: {
        marginRight: 5,
    },
    inputContainer: {
        flexDirection: "row",
        alignItems: "center",
        gap: 10,
        paddingTop: 10,
        paddingBottom: 5
    },
});

export default JsonPathSelector;
