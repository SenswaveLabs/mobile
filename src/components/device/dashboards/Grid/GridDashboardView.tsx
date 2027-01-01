import { requestFailure } from "@/utils/requestFailure";
import Button from "@/components/common/Button";
import Icon from "@/components/common/Icon";
import Loading from "@/components/common/Loading";
import WidgetView from "@/components/device/widgets/WidgetView";
import WidgetCommandSnackbar from "@/components/device/widgets/WidgetCommandSnackbar";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Text } from "@/components/ui/text";
import { useDevice } from "@/contexts/custom/DeviceProvider";
import { useHomes } from "@/contexts/domain/HomeProvider";
import { useHttpClient } from "@/contexts/HttpClientProvider";
import { useTheme } from "@/contexts/ThemeProvider";
import {
    fitGridRows,
    GRID_GAP as GAP,
    isPlacementAvailable,
    MIN_GRID_CELL as MIN_CELL_WIDTH,
    readGridConfiguration,
    unlinkDashboardWidget,
} from "@/utils/dashboardGrid";
import { blocksCommands, dataSourceStatus } from "@/utils/dataSourceStatus";
import { PortalHost } from "@rn-primitives/portal";
import { useFocusEffect, useRouter } from "expo-router";
import { CircleAlert } from "lucide-react-native";
import React, { FC, ReactNode, useCallback, useEffect, useId, useRef, useState } from "react";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { WidgetActionFailure } from "@/hooks/useWidgetAction";
import {
    Modal as NativeModal,
    Pressable,
    RefreshControl,
    ScrollView,
    StyleSheet,
    View,
    useWindowDimensions,
} from "react-native";
import type { CalculatedWidget, PositionedWidget } from "../DashboardView";
import DashboardSourceNotice from "../DashboardSourceNotice";
import LayoutEditorBar from "./LayoutEditorBar";
import { useDevicePermissions } from "@/hooks/useDevicePermissions";
import ViewOnlyNotice from "../ViewOnlyNotice";

const invalidWidget = (id: string): CalculatedWidget => ({
    id,
    name: "Unknown",
    type: "Invalid",
    configuration: {},
    updatedAtUtc: "",
    createdAtUtc: "",
});
const widgetPositionKey = (dashboardId: string, position: PositionedWidget) =>
    `${dashboardId}:${position.widgetId}:${position.row}:${position.column}`;

export interface GridDashboardViewProps {
    deviceId: string;
    dashboardId: string;
    canManage: boolean;
    header?: ReactNode;
}

interface UnlinkTarget {
    deviceId: string;
    dashboardId: string;
    homeId?: string;
    widgetId: string;
    widgetName: string;
}

interface CommandFailure extends WidgetActionFailure {
    token: number;
    widgetId: string;
    widgetName: string;
    scope: string;
    generation: number;
}

const GridDashboardView: FC<GridDashboardViewProps> = ({
    deviceId,
    dashboardId,
    canManage,
    header,
}) => {
    const { colors } = useTheme().current;
    const insets = useSafeAreaInsets();
    const { width: windowWidth, fontScale } = useWindowDimensions();
    const device = useDevice();
    const home = useHomes();
    const httpClient = useHttpClient();
    const router = useRouter();
    const identity = `${deviceId}:${dashboardId}`;
    const scope = `${home.current?.id ?? ""}:${identity}:${device.deviceId ?? ""}:${device.currentDashboardId ?? ""}`;
    const identityRef = useRef(identity);
    const canManageRef = useRef(canManage);
    const deviceRef = useRef(device);
    identityRef.current = identity;
    canManageRef.current = canManage;
    deviceRef.current = device;

    const [measuredLayout, setMeasuredLayout] = useState<
        { windowWidth: number; width: number } | undefined
    >();
    const layoutWidth =
        measuredLayout?.windowWidth === windowWidth
            ? measuredLayout.width
            : Math.max(0, windowWidth - 32);
    const [sectionHeight, setSectionHeight] = useState(0);
    const [refreshing, setRefreshing] = useState(false);
    const [selectedWidgetId, setSelectedWidgetId] = useState<string>();
    const [unlinkTarget, setUnlinkTarget] = useState<UnlinkTarget>();
    const [failedUnlink, setFailedUnlink] = useState<UnlinkTarget & { message: string }>();
    const [unlinking, setUnlinking] = useState(false);
    const [positionOverride, setPositionOverride] = useState<{
        grid: NonNullable<ReturnType<typeof readGridConfiguration>>;
        positions: PositionedWidget[];
    }>();
    const [commandFailure, setCommandFailure] = useState<CommandFailure>();
    const [snackbarHeight, setSnackbarHeight] = useState(0);
    const [, setFocusRevision] = useState(0);
    const scopeRef = useRef(scope);
    const generation = useRef(0);
    const active = useRef(false);
    const failureRef = useRef<CommandFailure | undefined>(undefined);
    const failureSequence = useRef(0);
    const retryOwners = useRef(new Map<string, number>());
    const placementGenerations = useRef<Record<string, number>>({});
    const homeRef = useRef(home.current?.id);
    homeRef.current = home.current?.id;
    if (scopeRef.current !== scope) {
        scopeRef.current = scope;
        generation.current++;
    }
    const unlinkPendingRef = useRef(false);
    const dialogHost = useId();

    const selectedDashboard =
        device.deviceId === deviceId && device.currentDashboardId === dashboardId
            ? device.currentDashboard
            : undefined;
    const grid = selectedDashboard
        ? readGridConfiguration(selectedDashboard.configuration)
        : undefined;
    const positions =
        positionOverride?.grid === grid
            ? (positionOverride?.positions ?? [])
            : (grid?.positionedWidgets ?? []);
    const positionsRef = useRef(positions);
    positionsRef.current = positions;

    useFocusEffect(
        useCallback(() => {
            active.current = true;
            generation.current++;
            setFocusRevision(generation.current);
            return () => {
                active.current = false;
                generation.current++;
                failureRef.current = undefined;
                retryOwners.current.clear();
                setCommandFailure(undefined);
            };
        }, []),
    );

    const { acts } = useDevicePermissions(deviceId);
    const controlsOff =
        !canManage && (!acts || (!!home.current && blocksCommands(dataSourceStatus(home.current))));

    useEffect(() => {
        setSelectedWidgetId(undefined);
        setUnlinkTarget(undefined);
        setFailedUnlink(undefined);
        setUnlinking(false);
        setPositionOverride(undefined);
    }, [identity]);

    useEffect(() => {
        failureRef.current = undefined;
        retryOwners.current.clear();
        setCommandFailure(undefined);
        setSnackbarHeight(0);
        // A retry cannot succeed while the data source is down; the notice explains why.
    }, [scope, controlsOff]);

    useEffect(() => {
        if (!canManage) {
            setSelectedWidgetId(undefined);
            setUnlinkTarget(undefined);
            setFailedUnlink(undefined);
        }
    }, [canManage]);

    if (!selectedDashboard) return <Loading />;

    const refresh = async () => {
        setRefreshing(true);
        try {
            await Promise.all([
                device.refresh(false),
                // A missed live update must not keep the controls off.
                home.refreshCurrent({ background: true }),
            ]);
        } finally {
            setRefreshing(false);
        }
    };

    const columns = grid?.columns ?? 1;
    const rows = grid?.rows ?? 1;
    const cellWidth = layoutWidth
        ? Math.max(MIN_CELL_WIDTH, (layoutWidth - GAP * (columns - 1)) / columns)
        : MIN_CELL_WIDTH;
    const gridWidth = columns * cellWidth + GAP * (columns - 1);
    const { rowHeight, gridHeight, minHeight } = fitGridRows(rows, sectionHeight, fontScale);
    const placedWidgets = positions.map((position) => ({
        position,
        widget:
            grid?.calculatedWidgets.find((candidate) => candidate.id === position.widgetId) ??
            invalidWidget(position.widgetId),
    }));

    const selectedWidget = canManage
        ? placedWidgets.find(({ widget }) => widget.id === selectedWidgetId)?.widget
        : undefined;

    const isCurrentWidget = (
        widgetId: string,
        capturedGeneration: number,
        placementGeneration: number,
    ) =>
        active.current &&
        !!homeRef.current &&
        scopeRef.current === scope &&
        generation.current === capturedGeneration &&
        deviceRef.current.deviceId === deviceId &&
        deviceRef.current.currentDashboardId === dashboardId &&
        (placementGenerations.current[widgetId] ?? 0) === placementGeneration &&
        positionsRef.current.some((position) => position.widgetId === widgetId);

    const publishFailure = (
        widget: CalculatedWidget,
        capturedGeneration: number,
        placementGeneration: number,
        failure: WidgetActionFailure,
    ) => {
        if (!isCurrentWidget(widget.id, capturedGeneration, placementGeneration)) return;
        const retryOwner = retryOwners.current.get(widget.id);
        if (retryOwner !== undefined && failureRef.current?.token !== retryOwner) return;
        const token = ++failureSequence.current;
        const next: CommandFailure = {
            token,
            widgetId: widget.id,
            widgetName: widget.name,
            message: failure.message,
            scope,
            generation: capturedGeneration,
            retry: async () => {
                if (
                    failureRef.current?.token !== token ||
                    retryOwners.current.has(widget.id) ||
                    !isCurrentWidget(widget.id, capturedGeneration, placementGeneration)
                )
                    return false;
                retryOwners.current.set(widget.id, token);
                try {
                    return await failure.retry();
                } finally {
                    if (retryOwners.current.get(widget.id) === token)
                        retryOwners.current.delete(widget.id);
                }
            },
        };
        failureRef.current = next;
        setCommandFailure(next);
    };

    const clearFailure = (token: number) => {
        if (failureRef.current?.token !== token) return;
        failureRef.current = undefined;
        setCommandFailure(undefined);
        setSnackbarHeight(0);
    };

    const visibleFailure =
        commandFailure &&
        commandFailure.scope === scope &&
        commandFailure.generation === generation.current &&
        active.current &&
        !!homeRef.current &&
        positions.some((position) => position.widgetId === commandFailure.widgetId)
            ? commandFailure
            : undefined;

    const chooseCell = (row: number, column: number) => {
        if (
            !canManageRef.current ||
            unlinkPendingRef.current ||
            identityRef.current !== identity ||
            deviceRef.current.deviceId !== deviceId ||
            deviceRef.current.currentDashboardId !== dashboardId ||
            !grid
        )
            return;
        const placement = { row, column, rowSpan: 1, columnSpan: 1 };
        if (!isPlacementAvailable({ ...grid, positionedWidgets: positions }, placement)) return;
        router.push({
            pathname: "device/dashboard/placeWidget",
            params: {
                deviceId,
                dashboardId,
                row: String(row),
                column: String(column),
                rowSpan: "1",
                columnSpan: "1",
            },
        });
    };

    const isCurrentUnlink = (target: UnlinkTarget) =>
        identityRef.current === `${target.deviceId}:${target.dashboardId}` &&
        !!homeRef.current &&
        homeRef.current === target.homeId &&
        canManageRef.current &&
        deviceRef.current.deviceId === target.deviceId &&
        deviceRef.current.currentDashboardId === target.dashboardId;

    const attemptUnlink = async (target: UnlinkTarget) => {
        if (unlinkPendingRef.current || !isCurrentUnlink(target)) return;
        unlinkPendingRef.current = true;
        setUnlinking(true);
        setFailedUnlink(undefined);
        setUnlinkTarget(undefined);

        let message = "Couldn't remove this widget. Try again.";
        const accepted = await unlinkDashboardWidget({
            dashboardId: target.dashboardId,
            widgetId: target.widgetId,
            deleteWidget: async (path) => {
                const response = await httpClient.delete(path);
                message = requestFailure(response, message);
                return response;
            },
            onRemoved: () => {
                if (grid && isCurrentUnlink(target)) {
                    placementGenerations.current[target.widgetId] =
                        (placementGenerations.current[target.widgetId] ?? 0) + 1;
                    positionsRef.current = positionsRef.current.filter(
                        (position) => position.widgetId !== target.widgetId,
                    );
                    if (failureRef.current?.widgetId === target.widgetId)
                        clearFailure(failureRef.current.token);
                    setPositionOverride({
                        grid,
                        positions: positions.filter(
                            (position) => position.widgetId !== target.widgetId,
                        ),
                    });
                }
            },
        });

        if (!accepted) {
            if (isCurrentUnlink(target)) setFailedUnlink({ ...target, message });
        } else if (isCurrentUnlink(target)) {
            try {
                await deviceRef.current.refresh(false);
            } catch {
                // The accepted unlink is already reflected locally. Provider retry recovers reads.
            }
        }

        unlinkPendingRef.current = false;
        if (identityRef.current === `${target.deviceId}:${target.dashboardId}`) setUnlinking(false);
    };

    const openUnlinkConfirmation = (widget: CalculatedWidget) => {
        if (!canManageRef.current || unlinkPendingRef.current) return;
        setFailedUnlink(undefined);
        setUnlinkTarget({
            deviceId,
            dashboardId,
            homeId: homeRef.current,
            widgetId: widget.id,
            widgetName: widget.name,
        });
    };

    const horizontalOverflow = gridWidth > layoutWidth;
    if (!grid)
        return (
            <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent}>
                {header}
                <View style={styles.recovery}>
                    <Alert
                        icon={CircleAlert}
                        variant="destructive"
                        accessibilityRole="alert"
                        accessibilityLiveRegion="polite">
                        <AlertDescription>
                            Grid unavailable. Refresh this dashboard and try again.
                        </AlertDescription>
                    </Alert>
                    <Button
                        name="Retry"
                        type="brand-outline"
                        loading={device.loading}
                        disabled={device.loading}
                        onPress={() => void refresh()}
                    />
                </View>
            </ScrollView>
        );

    return (
        <AlertDialog
            open={Boolean(unlinkTarget && isCurrentUnlink(unlinkTarget))}
            onOpenChange={(open) => {
                if (!open && !unlinkPendingRef.current) setUnlinkTarget(undefined);
            }}
            asChild>
            <View style={[styles.root, { backgroundColor: colors.background }]}>
                <NativeModal
                    visible={Boolean(unlinkTarget && isCurrentUnlink(unlinkTarget))}
                    transparent
                    statusBarTranslucent
                    navigationBarTranslucent
                    accessibilityViewIsModal
                    onRequestClose={() => setUnlinkTarget(undefined)}>
                    <PortalHost name={dialogHost} />
                </NativeModal>
                <AlertDialogContent
                    portalHost={dialogHost}
                    accessibilityViewIsModal
                    className="max-w-md"
                    style={styles.dialogContent}>
                    <ScrollView style={styles.dialogBody}>
                        <AlertDialogHeader>
                            <AlertDialogTitle>Remove widget from dashboard?</AlertDialogTitle>
                            <AlertDialogDescription>
                                {unlinkTarget?.widgetName ? `${unlinkTarget.widgetName}. ` : ""}
                                The widget definition stays available.
                            </AlertDialogDescription>
                        </AlertDialogHeader>
                    </ScrollView>
                    <AlertDialogFooter className="flex-col">
                        <AlertDialogCancel asChild>
                            <Button
                                name="Cancel"
                                type="brand-outline"
                                loading={false}
                                onPress={() => setUnlinkTarget(undefined)}
                            />
                        </AlertDialogCancel>
                        <AlertDialogAction asChild>
                            <Button
                                name="Remove widget"
                                type="brand-destructive"
                                loading={false}
                                disabled={!unlinkTarget || unlinkPendingRef.current}
                                onPress={() => {
                                    if (unlinkTarget) void attemptUnlink(unlinkTarget);
                                }}
                            />
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>

                <ScrollView
                    style={styles.scroll}
                    contentContainerStyle={[
                        styles.scrollContent,
                        visibleFailure && {
                            paddingBottom: Math.max(16, snackbarHeight + insets.bottom + 32),
                        },
                    ]}
                    refreshControl={
                        <RefreshControl
                            refreshing={refreshing}
                            onRefresh={() => void refresh()}
                            tintColor={colors.authForeground}
                        />
                    }>
                    {header}
                    {!canManage && !acts && <ViewOnlyNotice />}
                    {!canManage && home.current && <DashboardSourceNotice home={home.current} />}
                    {!canManage && positions.length === 0 && (
                        <Text style={[styles.helper, { color: colors.authMuted }]}>
                            No widgets on this dashboard yet.
                        </Text>
                    )}
                    {!!failedUnlink && isCurrentUnlink(failedUnlink) && (
                        <View style={styles.unlinkError}>
                            <Alert
                                icon={CircleAlert}
                                compact
                                variant="destructive"
                                accessibilityRole="alert"
                                accessibilityLiveRegion="polite">
                                <AlertDescription compact>{failedUnlink.message}</AlertDescription>
                            </Alert>
                            <Button
                                name="Retry"
                                type="brand-outline"
                                loading={unlinking}
                                disabled={unlinking}
                                onPress={() => void attemptUnlink(failedUnlink)}
                            />
                        </View>
                    )}
                    <View
                        style={[
                            styles.gridSection,
                            // The snackbar's extra padding must scroll, not squeeze the rows.
                            { minHeight: visibleFailure ? gridHeight : minHeight },
                            sectionHeight === 0 && styles.unmeasured,
                        ]}
                        onLayout={({ nativeEvent }) => {
                            if (nativeEvent.layout.height > 0)
                                setSectionHeight(nativeEvent.layout.height);
                            if (nativeEvent.layout.width > 0) {
                                setMeasuredLayout((current) =>
                                    current?.windowWidth === windowWidth &&
                                    current.width === nativeEvent.layout.width
                                        ? current
                                        : { windowWidth, width: nativeEvent.layout.width },
                                );
                            }
                        }}>
                        <ScrollView
                            horizontal
                            style={styles.horizontalViewport}
                            scrollEnabled={horizontalOverflow}
                            showsHorizontalScrollIndicator={horizontalOverflow}
                            contentContainerStyle={styles.horizontalGrid}>
                            <View style={[styles.grid, { width: gridWidth, height: gridHeight }]}>
                                {Array.from({ length: rows }, (_, row) =>
                                    Array.from({ length: columns }, (_, column) => {
                                        const available = isPlacementAvailable(
                                            { ...grid, positionedWidgets: positions },
                                            { row, column, rowSpan: 1, columnSpan: 1 },
                                        );
                                        // Read-only dashboards hide free cells; only the editor shows them.
                                        return available && canManage ? (
                                            <Pressable
                                                key={`${row}:${column}`}
                                                cssInterop={false}
                                                accessibilityRole={canManage ? "button" : "text"}
                                                accessibilityLabel={`Row ${row + 1}, column ${column + 1}, empty`}
                                                accessibilityHint={
                                                    canManage
                                                        ? "Choose a widget for this cell"
                                                        : undefined
                                                }
                                                disabled={!canManage || unlinking}
                                                android_ripple={{ color: colors.deviceTileSubtle }}
                                                onPress={() => chooseCell(row, column)}
                                                style={[
                                                    styles.emptyCell,
                                                    {
                                                        left: column * (cellWidth + GAP),
                                                        top: row * (rowHeight + GAP),
                                                        width: cellWidth,
                                                        height: rowHeight,
                                                        borderColor: colors.deviceTileBorder,
                                                    },
                                                ]}>
                                                {canManage && (
                                                    <Icon
                                                        icon="add-outline"
                                                        size={20}
                                                        color="brand"
                                                    />
                                                )}
                                            </Pressable>
                                        ) : null;
                                    }),
                                )}
                                {placedWidgets.map(({ position, widget }) => {
                                    const capturedGeneration = generation.current;
                                    const placementGeneration =
                                        placementGenerations.current[widget.id] ?? 0;
                                    return (
                                        <WidgetView
                                            key={`${scope}:${widgetPositionKey(dashboardId, position)}`}
                                            calculatedWidget={widget}
                                            positionedWidget={position}
                                            itemHeight={rowHeight}
                                            itemWidth={cellWidth}
                                            gap={GAP}
                                            disabled={unlinking || controlsOff}
                                            selected={widget.id === selectedWidget?.id}
                                            onSelect={
                                                canManage
                                                    ? () =>
                                                          setSelectedWidgetId((current) =>
                                                              current === widget.id
                                                                  ? undefined
                                                                  : widget.id,
                                                          )
                                                    : undefined
                                            }
                                            onRemove={
                                                canManage
                                                    ? () => openUnlinkConfirmation(widget)
                                                    : undefined
                                            }
                                            onFailure={(failure) =>
                                                publishFailure(
                                                    widget,
                                                    capturedGeneration,
                                                    placementGeneration,
                                                    failure,
                                                )
                                            }
                                            onSuccess={() => {
                                                if (
                                                    isCurrentWidget(
                                                        widget.id,
                                                        capturedGeneration,
                                                        placementGeneration,
                                                    ) &&
                                                    failureRef.current?.widgetId === widget.id
                                                )
                                                    clearFailure(failureRef.current.token);
                                            }}
                                        />
                                    );
                                })}
                            </View>
                        </ScrollView>
                    </View>
                </ScrollView>
                {canManage && (
                    <LayoutEditorBar
                        widgetName={selectedWidget?.name}
                        bottomInset={insets.bottom}
                        disabled={unlinking}
                        onRemove={() => {
                            if (selectedWidget) openUnlinkConfirmation(selectedWidget);
                        }}
                    />
                )}
                {visibleFailure && (
                    <View
                        pointerEvents="box-none"
                        style={[styles.snackbar, { bottom: insets.bottom + 16 }]}
                        onLayout={({ nativeEvent }) => {
                            const next = Math.ceil(nativeEvent.layout.height);
                            setSnackbarHeight((current) => (current === next ? current : next));
                        }}>
                        <WidgetCommandSnackbar
                            key={visibleFailure.token}
                            widgetName={visibleFailure.widgetName}
                            message={visibleFailure.message}
                            onRetry={visibleFailure.retry}
                            onDismiss={() => clearFailure(visibleFailure.token)}
                        />
                    </View>
                )}
            </View>
        </AlertDialog>
    );
};

export default GridDashboardView;

const styles = StyleSheet.create({
    root: { flex: 1 },
    snackbar: { position: "absolute", left: 16, right: 16 },
    scroll: { flex: 1 },
    helper: { fontSize: 14, lineHeight: 20 },
    scrollContent: {
        flexGrow: 1,
        paddingHorizontal: 16,
        paddingTop: 16,
        paddingBottom: 16,
        gap: 16,
    },
    recovery: { flexGrow: 1, justifyContent: "center", gap: 16 },
    unlinkError: { gap: 8 },
    // Takes the height left by the header and messages; the grid inside never sets it.
    gridSection: { width: "100%", flexGrow: 1, flexShrink: 0, flexBasis: 0 },
    unmeasured: { opacity: 0 },
    horizontalGrid: { flexGrow: 1 },
    grid: { position: "relative", alignSelf: "flex-start", gap: GAP },
    horizontalViewport: { width: "100%" },
    emptyCell: {
        position: "absolute",
        borderWidth: 1,
        borderStyle: "dashed",
        borderRadius: 12,
        alignItems: "center",
        justifyContent: "center",
    },
    dialogContent: { width: "100%", maxHeight: "90%" },
    dialogBody: { flexShrink: 1 },
});
