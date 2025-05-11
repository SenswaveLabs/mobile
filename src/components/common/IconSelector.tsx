import React, { useState } from "react";
import { View, StyleSheet, FlatList, TouchableOpacity } from "react-native";
import Icon from "./Icon";
import { useTheme } from "@/contexts/ThemeProvider";
import { shadowStyles } from "@/styles/shadowStyles";
import Text from "./Text";

const DefaultIcons = [
    "home-outline",
    "home",
    "home-sharp",
    "planet-outline",
    "planet",
    "globe",
    "globe-outline",
    "globe-sharp",
    "business",
    "business-sharp",
    "business-outline",
    "bag-sharp",
    "bag",
    "bag-outline",
    "briefcase-sharp",
    "briefcase-outline",
    "briefcase",
] as string[];

const InitialIcon: string = DefaultIcons[0];

interface IconProps {
    defaultIcon?: string;
    iconList?: string[];
    onIconSelected?: (icon: string) => void;
}

const IconSelector: React.FC<IconProps> = ({
    defaultIcon = InitialIcon,
    iconList = DefaultIcons,
    onIconSelected = () => {},
}) => {
    const theme = useTheme();
    const [selectedIcon, setSelectedIcon] = useState<string>(defaultIcon);

    const onSelected = (icon: string) => {
        setSelectedIcon(icon);
        onIconSelected?.(icon);
    };

    return (
        <View style={styles.mainContainer}>
            <Text style={{ marginBottom: 5 }} bold size="medium" color="onBackground">
                Select icon
            </Text>

            <View style={styles.iconRow}>
                {/* Selected icon (non-scrollable) */}
                <View style={styles.selectedWrapper}>
                    <View
                        style={[
                            styles.iconContainer,
                            shadowStyles.default,
                            {
                                backgroundColor: theme.current.colors.primary,
                                borderColor: theme.current.colors.secondary,
                            },
                        ]}>
                        <Icon icon={selectedIcon} size={30} color="onPrimary" />
                    </View>
                </View>

                {/* Separator */}
                <View
                    style={[
                        styles.separator,
                        { backgroundColor: theme.current.colors.textOnBackground },
                    ]}
                />

                {/* Scrollable list of all icons */}
                <FlatList
                    removeClippedSubviews={false}
                    data={iconList}
                    renderItem={({ item }) => (
                        <TouchableOpacity
                            style={[
                                styles.iconContainer,
                                item === selectedIcon && {
                                    ...shadowStyles.default,
                                    backgroundColor: theme.current.colors.primary,
                                },
                            ]}
                            onPress={() => onSelected(item)}>
                            <Icon
                                icon={item}
                                size={30}
                                color={item === selectedIcon ? "onPrimary" : "onBackground"}
                            />
                        </TouchableOpacity>
                    )}
                    keyExtractor={(item) => item}
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.iconListContainer}
                    style={styles.iconList}
                />
            </View>
        </View>
    );
};

export default IconSelector;

const styles = StyleSheet.create({
    mainContainer: {
        marginTop: 6,
    },
    iconRow: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
    },
    selectedWrapper: {
        padding: 5,
        justifyContent: "center",
        alignItems: "center",
    },
    separator: {
        width: 2,
        height: 40,
        marginHorizontal: 10,
    },
    iconListContainer: {
        alignItems: "center",
        justifyContent: "center",
        padding: 8,
    },
    iconList: {
        alignSelf: "center",
    },
    iconContainer: {
        padding: 10,
        borderColor: "transparent",
        justifyContent: "center",
        alignItems: "center",
        borderRadius: 10,
    },
});
