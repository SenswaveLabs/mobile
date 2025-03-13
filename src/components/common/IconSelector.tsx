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

    const renderIcon = ({ item }: { item: string }) => {
        if (item === selectedIcon) {
            return (
                <TouchableOpacity
                    style={[
                        styles.selectedIconContainer,
                        shadowStyles.default,
                        { backgroundColor: theme.current.colors.primary },
                    ]}
                    onPress={() => {
                        onSelected(item);
                    }}>
                    <Icon icon={item} size={30} color="onPrimary" />
                </TouchableOpacity>
            );
        }

        return (
            <TouchableOpacity
                style={[styles.iconContainer]}
                onPress={() => {
                    onSelected(item);
                }}>
                <Icon icon={item} size={30} color="onBackground" />
            </TouchableOpacity>
        );
    };

    return (
        <View style={styles.mainContainer}>
            <Text style={{ marginBottom: 5 }} bold={true} size={"medium"} color={"onBackground"}>
                Select icon
            </Text>

            <FlatList
                data={iconList}
                renderItem={renderIcon}
                keyExtractor={(item) => item}
                horizontal={true}
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.iconListContainer}
            />
        </View>
    );
};

export default IconSelector;

const styles = StyleSheet.create({
    mainContainer: {
        marginTop: 6,
    },
    iconListContainer: {
        alignItems: "center",
        paddingBottom: 10,
        paddingLeft: 1,
        paddingRight: 10,
        paddingTop: 0,
    },
    iconContainer: {
        padding: 10,
    },
    selectedIconContainer: {
        padding: 10,
        borderRadius: 18,
    },
});
