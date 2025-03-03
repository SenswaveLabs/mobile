import React, { FC } from "react";
import { TouchableOpacity, View } from "react-native";
import { DataSource } from "../DataSourceList";
import { useTheme } from "@/contexts/ThemeProvider";
import { shadowStyles } from "@/styles/shadowStyles";
import { useRouter } from "expo-router";
import Text from "@/components/common/Text";
import DataSourceStateGet from "../state/DataSourceStateGet";

export interface DataSourceTileProps {
    dataSource: DataSource;
}

const DataSourceTile: FC<DataSourceTileProps> = ({ dataSource }: DataSourceTileProps) => {
    const theme = useTheme();
    const router = useRouter();

    const dataSourceClicked = () => {
        router.push({ pathname: "dataSource/details", params: { id: dataSource.id } });
    };

    return (
        <View
            style={{
                backgroundColor: theme.current.colors.primary,
                borderRadius: 12,
                marginTop: 5,
                paddingHorizontal: 10,
                paddingVertical: 6,
                ...shadowStyles.default,
            }}>
            <TouchableOpacity onPress={dataSourceClicked}>
                <View
                    style={{
                        flexDirection: "row",
                        justifyContent: "space-between",
                        alignItems: "center",
                        padding: 5,
                    }}>
                    <View style={{ width: "70%", padding: 5 }}>
                        <Text size={"large"} bold={true} color={"onPrimary"}>
                            {dataSource.name}
                        </Text>

                        <Text size={"small"} color={"onPrimary"}>
                            Server: {dataSource.server ? dataSource.server : "?"}
                        </Text>
                    </View>
                    <View style={{ width: "30%" }}>
                        <DataSourceStateGet id={dataSource.id} />
                    </View>
                </View>
            </TouchableOpacity>
        </View>
    );
};

export default DataSourceTile;
