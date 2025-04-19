import React, { FC } from "react";
import { Pressable, View } from "react-native";
import { useRouter } from "expo-router";
import { useTheme } from "@/contexts/ThemeProvider";
import Text from "../../common/Text";
import { shadowStyles } from "@/styles/shadowStyles";

interface WidgetListTileProps {
    id: string;
    name: string;
    type: string;
    enabled: boolean; // Property is from WidgetListDto

    overrideOnClick?: (operationId: string) => Promise<void>;
    disablePress?: boolean;
}

const WidgetListTile: FC<WidgetListTileProps> = ({
    id,
    name,
    type,
    overrideOnClick,
    disablePress = false,
}) => {
    const router = useRouter();
    const theme = useTheme();

    const handleTileClick = async () => {
        if (disablePress) {
            console.info("[WidgetListTile] Tile press is disabled.");
            return;
        }

        if (overrideOnClick) {
            console.info("[WidgetListTile] Tile press is overridden.");
            await overrideOnClick(id);
            return;
        }

        router.push({ pathname: "device/widget/details", params: { widgetId: id } });
    };

    return (
        <Pressable onPress={handleTileClick}>
            <View
                style={{
                    padding: 10,
                    flexDirection: "column",
                    borderRadius: 16,
                    backgroundColor: theme.current.colors.primary,
                    ...shadowStyles.default,
                    marginVertical: 6,
                }}>
                <Text size="medium" color="onPrimary">
                    {name}
                </Text>
                <Text size="small" color="onPrimary">
                    Type: {type}
                </Text>
            </View>
        </Pressable>
    );
};

export default WidgetListTile;
