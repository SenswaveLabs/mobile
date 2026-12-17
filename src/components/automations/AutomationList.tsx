import { Alert, AlertDescription } from "@/components/ui/alert";
import ContentSection from "@/components/common/ContentSection";
import Icon from "@/components/common/Icon";
import SectionHeaderAction from "@/components/common/SectionHeaderAction";
import {
    HOME_LIST_GAP,
    homeListColumns,
    homeListItemWidth,
    homeListStyles,
} from "@/components/common/homeList";
import DeviceLayoutToggle from "@/components/device/DeviceLayoutToggle";
import TileFeedbackProvider from "@/components/device/tile/TileFeedbackProvider";
import { useAutomationList } from "@/contexts/custom/AutomationListProvider";
import { useTileFeedback } from "@/contexts/custom/TileFeedbackContext";
import { useHomes } from "@/contexts/domain/HomeProvider";
import { useHttpClient } from "@/contexts/HttpClientProvider";
import { useTheme } from "@/contexts/ThemeProvider";
import type { ListLayout } from "@/hooks/useDeviceLayout";
import type { AutomationDto } from "@/types/AutomationsTypes";
import {
    ApiErrorCodes,
    automationMissingOperationsMessage,
    isConflictWithCode,
} from "@/utils/apiErrors";
import { requiresReview } from "@/utils/automationReview";
import { useRouter } from "expo-router";
import { Info } from "lucide-react-native";
import React, { FC, ReactNode, useCallback, useEffect, useRef, useState } from "react";
import {
    ActivityIndicator,
    FlatList,
    RefreshControl,
    StyleSheet,
    Text,
    useWindowDimensions,
    View,
} from "react-native";
import AutomationTile from "./AutomationTile";

const without = (record: Record<string, boolean>, id: string) => {
    const next = { ...record };
    delete next[id];
    return next;
};

interface AutomationListProps {
    /** Owned by Home: this list remounts on every visit and would flash the default layout. */
    layout: ListLayout;
    onLayoutChange: (layout: ListLayout) => void;
    /** Home and data-source problems shown above the heading. */
    notice?: ReactNode;
    /** Height of a bar floating over the end of the list. */
    bottomInset?: number;
}

export const AutomationListContent: FC<AutomationListProps & { snackbarHeight: number }> = ({
    snackbarHeight,
    layout,
    onLayoutChange,
    notice,
    bottomInset = 0,
}) => {
    const {
        homeId,
        automations: automationItems,
        loading,
        error,
        refresh: refreshAutomations,
        reviewNotice,
        dismissReviewNotice,
    } = useAutomationList();
    const homes = useHomes();
    const router = useRouter();
    const httpClient = useHttpClient();
    const feedback = useTileFeedback();
    const { colors } = useTheme().current;
    const { width, fontScale } = useWindowDimensions();
    const home = homes.current;
    const canManage = home?.isOwner === true || home?.canManage === true;
    const columns = homeListColumns(layout, width, fontScale);
    const itemWidth = homeListItemWidth(columns, width);

    // Accepted or in-flight states shown before the next list read confirms them.
    const [overrides, setOverrides] = useState<Record<string, boolean>>({});
    const [pending, setPending] = useState<Record<string, boolean>>({});
    const pendingIds = useRef(new Set<string>());
    const homeRef = useRef(homeId);
    homeRef.current = homeId;

    useEffect(() => {
        // A fresh read (or another home) is the new truth; keep only in-flight values.
        setOverrides((current) => {
            const kept: Record<string, boolean> = {};
            for (const id of pendingIds.current) if (id in current) kept[id] = current[id];
            return kept;
        });
    }, [automationItems, homeId]);

    const refresh = useCallback(() => {
        void refreshAutomations(homeId);
    }, [homeId, refreshAutomations]);

    const toggle = async (item: AutomationDto, next: boolean): Promise<boolean> => {
        if (!canManage || pendingIds.current.has(item.id)) return false;
        const requestHome = homeId;
        pendingIds.current.add(item.id);
        setPending((current) => ({ ...current, [item.id]: true }));
        setOverrides((current) => ({ ...current, [item.id]: next }));
        feedback?.clear(item.id);
        let accepted = false;
        let missingOperations = false;
        try {
            const response = await httpClient.put(`v1/automations/${item.id}/state`, {
                isEnabled: next,
            });
            accepted = response.isSuccess;
            missingOperations =
                !accepted &&
                next &&
                (await isConflictWithCode(response, ApiErrorCodes.AutomationHasMissingOperations));
        } catch {
            accepted = false;
        }
        pendingIds.current.delete(item.id);
        setPending((current) => without(current, item.id));
        if (homeRef.current !== requestHome) return accepted;
        if (!accepted) {
            setOverrides((current) => without(current, item.id));
            feedback?.report({
                source: item.id,
                name: item.name,
                message: missingOperations
                    ? automationMissingOperationsMessage
                    : "Couldn't update automation state.",
                retry: () => toggle(item, next),
            });
        }
        return accepted;
    };

    const header = (
        <View style={homeListStyles.header}>
            {notice}
            <View style={homeListStyles.heading}>
                <ContentSection
                    title="Automations"
                    helper={
                        automationItems.length === 0
                            ? undefined
                            : canManage
                              ? "Tap to edit. Use the switch to enable or disable it."
                              : "Tap to see its conditions and results."
                    }
                    headerAction={
                        <View style={homeListStyles.headingActions}>
                            {canManage && homeId ? (
                                <SectionHeaderAction
                                    label="Add automation"
                                    accessibilityLabel="Add automation"
                                    icon={<Icon icon="add-outline" size={18} color="brand" />}
                                    onPress={() => router.navigate("automation/add")}
                                />
                            ) : null}
                            <DeviceLayoutToggle
                                layout={layout}
                                onChange={onLayoutChange}
                                accessibilityLabel="Automation view"
                            />
                        </View>
                    }
                />
            </View>
            {reviewNotice ? (
                <View style={styles.notice}>
                    <Alert icon={Info} accessibilityRole="alert" accessibilityLiveRegion="polite">
                        <AlertDescription>
                            An operation was deleted. Automations that used it were disabled and are
                            marked for review.
                        </AlertDescription>
                    </Alert>
                    <SectionHeaderAction
                        label="Dismiss"
                        accessibilityLabel="Dismiss automation review notice"
                        icon={<Icon icon="close-outline" size={18} color="brand" />}
                        onPress={dismissReviewNotice}
                    />
                </View>
            ) : null}
            {error ? (
                <View style={styles.error} accessibilityRole="alert">
                    <Text style={[styles.errorText, { color: colors.error }]}>{error}</Text>
                    <SectionHeaderAction
                        label="Retry"
                        accessibilityLabel="Retry loading automations"
                        icon={<Icon icon="refresh-outline" size={18} color="brand" />}
                        onPress={refresh}
                    />
                </View>
            ) : null}
        </View>
    );

    const empty = (
        <View style={styles.empty}>
            {loading ? (
                <ActivityIndicator accessible={false} color={colors.authPrimary} />
            ) : !error ? (
                homeId ? (
                    <Text style={[styles.emptyText, { color: colors.authMuted }]}>
                        {canManage
                            ? "No automations yet. Add one to get started."
                            : "No automations are configured for this home yet."}
                    </Text>
                ) : (
                    <View style={styles.noHome}>
                        <Text style={[styles.emptyText, { color: colors.authMuted }]}>
                            Select a home to view automations.
                        </Text>
                        <SectionHeaderAction
                            label="Select home"
                            accessibilityLabel="Select home"
                            icon={<Icon icon="home-outline" size={18} color="brand" />}
                            onPress={() => router.navigate("home/list")}
                        />
                    </View>
                )
            ) : null}
        </View>
    );

    return (
        <FlatList
            key={`${layout}:${columns}`}
            style={homeListStyles.list}
            data={automationItems}
            numColumns={columns}
            columnWrapperStyle={columns > 1 ? styles.gridRow : undefined}
            renderItem={({ item, index }) => (
                <View style={columns > 1 ? { width: itemWidth, alignSelf: "stretch" } : undefined}>
                    <AutomationTile
                        automationId={item.id}
                        automationName={item.name}
                        automationIcon={item.icon}
                        automationIsEnabled={overrides[item.id] ?? item.isEnabled}
                        automationRequiresReview={requiresReview(item)}
                        isPressDisabled={false}
                        variant={layout}
                        separator={layout === "list" && index < automationItems.length - 1}
                        onToggle={canManage ? (next) => void toggle(item, next) : undefined}
                        togglePending={pending[item.id] === true}
                    />
                </View>
            )}
            keyExtractor={(item) => item.id}
            ListHeaderComponent={header}
            ListEmptyComponent={empty}
            refreshControl={<RefreshControl refreshing={loading} onRefresh={refresh} />}
            showsVerticalScrollIndicator={false}
            removeClippedSubviews={false}
            contentContainerStyle={[
                homeListStyles.content,
                { paddingBottom: 24 + bottomInset + snackbarHeight },
            ]}
        />
    );
};

const AutomationList: FC<AutomationListProps> = (props) => {
    const [snackbarHeight, setSnackbarHeight] = useState(0);
    return (
        <TileFeedbackProvider
            onSnackbarHeight={setSnackbarHeight}
            bottomInset={props.bottomInset}
            retryLabel="Retry automation state change"
            dismissLabel="Dismiss automation error">
            <AutomationListContent {...props} snackbarHeight={snackbarHeight} />
        </TileFeedbackProvider>
    );
};

export default AutomationList;

const styles = StyleSheet.create({
    gridRow: { gap: HOME_LIST_GAP, marginBottom: HOME_LIST_GAP },
    notice: { gap: 4, alignItems: "flex-end" },
    error: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
    errorText: { flex: 1, fontSize: 14, lineHeight: 20 },
    empty: { minHeight: 96, alignItems: "center", justifyContent: "center" },
    noHome: { alignItems: "center", gap: 8 },
    emptyText: { fontSize: 14, lineHeight: 20, textAlign: "center" },
});
