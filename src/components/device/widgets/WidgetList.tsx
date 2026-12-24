import Button from "@/components/common/Button";
import Icon from "@/components/common/Icon";
import Loading from "@/components/common/Loading";
import Text from "@/components/common/Text";
import OperationTile from "@/components/device/operation/OperationTile";
import WidgetListTile from "@/components/device/widgets/WidgetListTile";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useDevice } from "@/contexts/custom/DeviceProvider";
import { useHomes } from "@/contexts/domain/HomeProvider";
import { useHttpClient } from "@/contexts/HttpClientProvider";
import { useTheme } from "@/contexts/ThemeProvider";
import type { OperationGroup, OperationGroupListDto, WidgetListDto } from "@/types/DeviceTypes";
import { useFocusEffect, useRouter } from "expo-router";
import { CircleAlert } from "lucide-react-native";
import React, { FC, useCallback, useRef, useState } from "react";
import { Pressable, RefreshControl, SectionList, StyleSheet, View } from "react-native";

const EmptyWidget: WidgetListDto = {
    id: "",
    name: "",
    type: "Invalid",
    enabled: false,
    empty: true,
};

interface WidgetPage {
    items: ListedWidget[];
    operations: OperationGroupListDto[];
    totalCount: number;
}

const isWidgetPage = (value: unknown): value is WidgetPage => {
    if (!value || typeof value !== "object") return false;
    const page = value as Partial<WidgetPage>;
    return (
        isWidgetList(page.items) &&
        isOperationList(page.operations) &&
        typeof page.totalCount === "number"
    );
};

interface WidgetListProps {
    overrideOnClick?: (widgetId: string, widget?: WidgetListDto) => Promise<void>;
    hideAddButtons?: boolean;
    deviceId?: string;
    selectedWidgetId?: string;
    disabled?: boolean;
    excludedWidgetIds?: string[];
}

// The API rejects a larger page of widgets.
const WidgetPageSize = 100;

type ListedWidget = WidgetListDto & { operationId: string };

const isOperationList = (value: unknown): value is OperationGroupListDto[] =>
    Array.isArray(value) &&
    value.every(
        (operation) =>
            operation &&
            typeof operation.id === "string" &&
            typeof operation.name === "string" &&
            typeof operation.type === "string",
    );

const isWidgetList = (value: unknown): value is ListedWidget[] =>
    Array.isArray(value) &&
    value.every(
        (widget) =>
            widget &&
            typeof widget.id === "string" &&
            typeof widget.operationId === "string" &&
            typeof widget.name === "string" &&
            typeof widget.type === "string" &&
            typeof widget.enabled === "boolean",
    );

const WidgetList: FC<WidgetListProps> = ({
    overrideOnClick,
    hideAddButtons = false,
    deviceId: explicitDeviceId,
    selectedWidgetId,
    disabled = false,
    excludedWidgetIds = [],
}) => {
    const httpClient = useHttpClient();
    const device = useDevice();
    const home = useHomes();
    const router = useRouter();
    const { colors } = useTheme().current;
    const canManage = home.current?.isOwner === true || home.current?.canManage === true;
    const canManageRef = useRef(canManage);
    canManageRef.current = canManage;
    const disabledRef = useRef(disabled);
    disabledRef.current = disabled;
    const deviceId = explicitDeviceId || device.deviceId;
    const deviceIdRef = useRef(deviceId);
    deviceIdRef.current = deviceId;
    const requestRef = useRef(0);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [groupsDeviceId, setGroupsDeviceId] = useState("");
    const [groups, setGroups] = useState<OperationGroup[]>([]);
    const [loadError, setLoadError] = useState("");

    const readGroups = useCallback(
        async (targetDeviceId: string): Promise<OperationGroup[]> => {
            const widgets: ListedWidget[] = [];
            for (let page = 1; ; page++) {
                const result = await httpClient.get(
                    `v2/devices/widgets/display?deviceId=${targetDeviceId}&page=${page}&pageSize=${WidgetPageSize}`,
                );
                if (!result.isSuccess || !result.response)
                    throw new Error("Widget list read failed");
                const content: unknown = await result.response.json();
                if (!isWidgetPage(content)) throw new Error("Widget list is invalid");
                widgets.push(...content.items);
                if (content.items.length > 0 && widgets.length < content.totalCount) continue;

                return content.operations.map((operation) => ({
                    operation,
                    widgets: widgets.filter((widget) => widget.operationId === operation.id),
                }));
            }
        },
        [httpClient],
    );

    const loadGroups = useCallback(
        async (showLoading = true) => {
            const targetDeviceId = deviceId;
            const request = ++requestRef.current;
            const isCurrent = () =>
                request === requestRef.current && targetDeviceId === deviceIdRef.current;

            if (!targetDeviceId) {
                if (isCurrent()) {
                    setGroups([]);
                    setGroupsDeviceId("");
                    setLoadError("Choose a device to load its widgets.");
                    setLoading(false);
                }
                return;
            }

            if (showLoading) setLoading(true);
            setLoadError("");
            try {
                const loadedGroups = await readGroups(targetDeviceId);
                if (isCurrent()) {
                    setGroups(loadedGroups);
                    setGroupsDeviceId(targetDeviceId);
                }
            } catch {
                if (isCurrent()) setLoadError("Couldn't load widgets. Try again.");
            } finally {
                if (isCurrent()) setLoading(false);
            }
        },
        [deviceId, readGroups],
    );

    useFocusEffect(
        useCallback(() => {
            void loadGroups();
            return () => {
                ++requestRef.current;
            };
        }, [loadGroups]),
    );

    const onRefresh = async () => {
        setRefreshing(true);
        try {
            await loadGroups(false);
        } finally {
            setRefreshing(false);
        }
    };

    const addWidgetClicked = (operationId: string) => {
        if (
            !canManageRef.current ||
            disabledRef.current ||
            !deviceId ||
            deviceIdRef.current !== deviceId
        )
            return;
        router.push({
            pathname: "device/widget/add",
            params: { operationId, deviceId },
        });
    };

    const dataMatchesDevice = groupsDeviceId === deviceId;
    if (loading || (!dataMatchesDevice && !loadError))
        return (
            <View style={styles.state}>
                <Loading />
            </View>
        );

    if (loadError)
        return (
            <View style={styles.state}>
                <Alert
                    icon={CircleAlert}
                    variant="destructive"
                    accessibilityRole="alert"
                    accessibilityLiveRegion="polite">
                    <AlertDescription>{loadError}</AlertDescription>
                </Alert>
                <Button
                    name="Retry"
                    type="brand-outline"
                    loading={refreshing}
                    disabled={refreshing || disabled}
                    onPress={() => void onRefresh()}
                />
            </View>
        );

    if (groups.length === 0)
        return (
            <View style={styles.state}>
                <Text size="medium" color="onBackground" bold>
                    No widgets available.
                </Text>
                <Text size="small" color="onBackground">
                    {canManage
                        ? "Add an operation and widget to this device, then return here."
                        : "Ask a home manager to add widgets to this device."}
                </Text>
            </View>
        );

    const displayWidget = (item: WidgetListDto, separator: boolean) => {
        if (item.empty) {
            return (
                <View style={styles.emptyOperation}>
                    <Text size="small" color="onBackground">
                        {excludedWidgetIds.length > 0
                            ? "No unplaced widgets for this operation."
                            : "Operation has no widgets yet."}
                    </Text>
                </View>
            );
        }

        return (
            <WidgetListTile
                id={item.id}
                name={item.name}
                type={item.type}
                enabled={item.enabled}
                deviceId={deviceId}
                canManage={canManage}
                overrideOnClick={overrideOnClick ? (id) => overrideOnClick(id, item) : undefined}
                selected={item.id === selectedWidgetId}
                disablePress={disabled}
                separator={separator}
            />
        );
    };

    return (
        <SectionList
            style={styles.list}
            stickySectionHeadersEnabled={false}
            sections={groups.map((group, index) => {
                const available = group.widgets.filter(
                    (widget) => !excludedWidgetIds.includes(widget.id),
                );
                return {
                    index,
                    operation: group.operation,
                    data: available.length > 0 ? available : [EmptyWidget],
                };
            })}
            keyExtractor={(item, index) => `${item.id}-${index}`}
            renderItem={({ item, index, section }) => (
                <View style={styles.widgetRow}>
                    {displayWidget(item, index < section.data.length - 1)}
                </View>
            )}
            renderSectionHeader={({ section }) => (
                <View
                    style={[
                        styles.sectionHeader,
                        section.index > 0 && styles.sectionDivider,
                        { borderTopColor: colors.deviceTileBorder },
                    ]}>
                    <View style={styles.operation}>
                        <OperationTile
                            id={section.operation.id}
                            deviceId={deviceId}
                            name={section.operation.name}
                            type={section.operation.type}
                            variant="header"
                            disablePress={Boolean(overrideOnClick) || disabled || !canManage}
                            separator={false}
                        />
                    </View>
                    {canManage && !hideAddButtons && (
                        <Pressable
                            cssInterop={false}
                            accessibilityRole="button"
                            accessibilityLabel={`Add widget to ${section.operation.name}`}
                            accessibilityState={{ disabled }}
                            disabled={disabled}
                            android_ripple={{ color: colors.deviceTileSubtle }}
                            style={[styles.addWidgetButton, disabled && styles.pressed]}
                            onPress={() => addWidgetClicked(section.operation.id)}>
                            <Icon icon="add-outline" size={18} color="brand" />
                            <Text style={[styles.addWidgetLabel, { color: colors.authForeground }]}>
                                Widget
                            </Text>
                        </Pressable>
                    )}
                </View>
            )}
            contentContainerStyle={styles.listContent}
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
            showsVerticalScrollIndicator={false}
        />
    );
};

export default WidgetList;

const styles = StyleSheet.create({
    list: { flex: 1, minHeight: 0 },
    listContent: { paddingHorizontal: 16, paddingBottom: 16 },
    state: { flex: 1, justifyContent: "center", gap: 12, padding: 16 },
    sectionHeader: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 10,
        marginTop: 16,
        marginBottom: 4,
    },
    sectionDivider: { borderTopWidth: StyleSheet.hairlineWidth, paddingTop: 16, marginTop: 20 },
    addWidgetLabel: { fontSize: 14, lineHeight: 20, fontWeight: "600" },
    operation: { flex: 1, minWidth: 0 },
    widgetRow: { paddingLeft: 16 },
    addWidgetButton: {
        minHeight: 48,
        paddingHorizontal: 8,
        flexDirection: "row",
        gap: 4,
        alignItems: "center",
        justifyContent: "center",
    },
    pressed: { opacity: 0.72 },
    emptyOperation: { minHeight: 56, justifyContent: "center", paddingHorizontal: 12 },
});
