import React, { FC } from "react";
import { Plus } from "lucide-react-native";
import ContentSection from "@/components/common/ContentSection";
import DataSourceList from "@/components/dataSource/DataSourceList";
import SectionHeaderAction from "@/components/common/SectionHeaderAction";
import { useTheme } from "@/contexts/ThemeProvider";
import { useRouter } from "expo-router";

// Account data sources, shown as a My profile tab.
const DataSourcesPane: FC = () => {
    const router = useRouter();
    const { colors } = useTheme().current;
    const addClicked = () => router.navigate("dataSource/add");

    return (
        <DataSourceList
            emptyMessage="No data sources yet. Add one to connect your devices."
            header={
                <ContentSection
                    title="Data sources"
                    helper="Connections to the MQTT brokers your devices use. Only home owners need one."
                    headerAction={
                        <SectionHeaderAction
                            label="Add data source"
                            accessibilityLabel="Add data source"
                            icon={<Plus size={18} color={colors.authForeground} />}
                            onPress={addClicked}
                        />
                    }
                />
            }
        />
    );
};

export default DataSourcesPane;
