import React, { FC, useRef } from "react";
import { StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import ContentSection from "@/components/common/ContentSection";
import Icon from "@/components/common/Icon";
import SectionHeaderAction from "@/components/common/SectionHeaderAction";
import WidgetList from "@/components/device/widgets/WidgetList";

interface DeviceWidgetsPaneProps {
    deviceId: string;
    canManage: boolean;
    loading: boolean;
}

const DeviceWidgetsPane: FC<DeviceWidgetsPaneProps> = ({ deviceId, canManage, loading }) => {
    const router = useRouter();
    const current = useRef({ canManage, deviceId, loading });
    current.current = { canManage, deviceId, loading };

    return (
        <View style={styles.pane}>
            <View style={styles.header}>
                <ContentSection
                    title="Widgets & operations"
                    helper="Add a widget to an operation, or open a widget to view its configuration."
                    headerAction={
                        <SectionHeaderAction
                            label="Add operation"
                            accessibilityLabel="Add operation"
                            icon={<Icon icon="add-outline" size={20} color="brand" />}
                            onPress={() => {
                                if (
                                    !current.current.canManage ||
                                    current.current.loading ||
                                    current.current.deviceId !== deviceId
                                )
                                    return;
                                router.push({
                                    pathname: "device/operation/add",
                                    params: { deviceId },
                                });
                            }}
                        />
                    }
                />
            </View>
            <WidgetList deviceId={deviceId} />
        </View>
    );
};

export default DeviceWidgetsPane;

const styles = StyleSheet.create({
    pane: { flex: 1 },
    header: { padding: 16, paddingBottom: 8 },
});
