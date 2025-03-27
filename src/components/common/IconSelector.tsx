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
                <View
                    style={[
                        styles.selectedIconContainer,
                        shadowStyles.default,
                        { backgroundColor: theme.current.colors.primary },
                    ]}>
                    <Icon icon={selectedIcon} size={30} color="onPrimary" />
                </View>

                {/* Scrollable list of all icons */}
                <FlatList
                    data={iconList}
                    renderItem={({ item }) => (
                        <TouchableOpacity
                            style={[
                                styles.iconContainer,
                                item === selectedIcon
                                    ? {
                                          ...styles.selectedBorder,
                                          borderColor: theme.current.colors.secondary,
                                      }
                                    : styles.spaceTakerForSelectedIcon,
                            ]}
                            onPress={() => onSelected(item)}>
                            <Icon icon={item} size={30} color="onBackground" />
                        </TouchableOpacity>
                    )}
                    keyExtractor={(item) => item}
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.iconListContainer}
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
    },
    selectedIconContainer: {
        padding: 10,
        borderRadius: 18,
        marginRight: 10,
    },
    iconListContainer: {
        alignItems: "center",
        paddingBottom: 10,
    },
    iconContainer: {
        padding: 10,
    },
    selectedBorder: {
        borderWidth: 2,
        borderRadius: 10,
    },
    spaceTakerForSelectedIcon: {
        borderWidth: 2,
        borderColor: "transparent",
    },
});
