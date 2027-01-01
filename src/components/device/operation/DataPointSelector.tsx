import BottomSheetSelect from "@/components/common/BottomSheetSelect";
import Button from "@/components/common/Button";
import Input from "@/components/common/Input";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useDeviceList } from "@/contexts/custom/DeviceListProvider";
import { useHomes } from "@/contexts/domain/HomeProvider";
import { useHttpClient } from "@/contexts/HttpClientProvider";
import { useTheme } from "@/contexts/ThemeProvider";
import { useDataPoints } from "@/hooks/useDataPoints";
import {
    DataPoint,
    DataPointUse,
    dataPointUse,
    MAX_TOPIC_LENGTH,
    newTopicError,
    searchDataPoints,
} from "@/utils/dataPoints";
import { requestFailure } from "@/utils/requestFailure";
import { Check, CircleAlert, Plus, Search, X } from "lucide-react-native";
import React, { FC, useRef, useState } from "react";
import {
    FlatList,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    View,
    type TextInputInstance,
    type ViewInstance,
} from "react-native";
import { useReanimatedKeyboardAnimation } from "react-native-keyboard-controller";
import Animated, { useAnimatedStyle } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

interface DataPointSelectorProps {
    deviceId: string;
    /** Topic of the chosen data point, or an empty string. */
    topic: string;
    onSelected: (dataPoint: DataPoint) => void;
    error?: string;
    disabled?: boolean;
    triggerRef?: React.RefObject<ViewInstance | null>;
}

type ListItem = { key: string; title: string } | { key: string; dataPoint: DataPoint };

/** The topics of this device come first: they are few, and one topic often carries several values. */
const SECTIONS: { use: DataPointUse; title: string }[] = [
    { use: "device", title: "Used by this device" },
    { use: "free", title: "Not used yet" },
    { use: "otherDevice", title: "Used by other devices" },
];
/** Space that the sheet keeps below its content. The keyboard covers it. */
const SHEET_BOTTOM_PADDING = 24;

const createFailure = (result: { statusCode: number }) => {
    if (result.statusCode === 404)
        return "This home has no data source. Connect one in the home settings.";
    if (result.statusCode === 409)
        return "The data source has reached its topic limit. Choose an existing topic.";
    return requestFailure(
        result,
        "Couldn't create the topic. Check your connection and try again.",
    );
};

const DataPointSelector: FC<DataPointSelectorProps> = ({
    deviceId,
    topic,
    onSelected,
    error,
    disabled = false,
    triggerRef,
}) => {
    const { colors } = useTheme().current;
    const insets = useSafeAreaInsets();
    const httpClient = useHttpClient();
    const home = useHomes().current;
    const { devices } = useDeviceList();
    const { items, loaded, loading, error: loadError, load } = useDataPoints(home?.id);
    const keyboard = useReanimatedKeyboardAnimation();
    const keyboardSpace = useAnimatedStyle(() => ({
        height: Math.max(0, -keyboard.height.value - insets.bottom - SHEET_BOTTOM_PADDING + 8),
    }));
    const [query, setQuery] = useState("");
    const [view, setView] = useState<"list" | "create">("list");
    const [draft, setDraft] = useState("");
    const [draftError, setDraftError] = useState("");
    const [createError, setCreateError] = useState("");
    const [creating, setCreating] = useState(false);
    const createLock = useRef(false);
    const draftInput = useRef<TextInputInstance>(null);

    const search = query.trim();
    const hasDataSource = !!home?.dataSource?.id;
    const found = searchDataPoints(items, search);
    const listItems: ListItem[] = [];
    for (const { use, title } of SECTIONS) {
        const rows = found.filter((dataPoint) => dataPointUse(dataPoint, deviceId) === use);
        if (rows.length) listItems.push({ key: use, title });
        rows.forEach((dataPoint) => listItems.push({ key: dataPoint.id, dataPoint }));
    }
    // A search that finds topics is a search. One that finds nothing may be the new topic itself.
    const searchedTopic = loaded && !found.length && !newTopicError(search) ? search : "";

    const open = () => {
        setQuery("");
        setView("list");
        void load();
    };
    const startCreate = () => {
        setDraft(searchedTopic || (search.includes("/") ? search : ""));
        setDraftError("");
        setCreateError("");
        setView("create");
    };
    const backToList = () => {
        if (view === "list") return false;
        if (!createLock.current) setView("list");
        return true;
    };
    const choose = (dataPoint: DataPoint, close: () => boolean) => {
        if (close()) onSelected(dataPoint);
    };
    const create = async (close: () => boolean) => {
        if (createLock.current) return;
        const newTopic = draft.trim();
        const known = items.find((item) => item.topic === newTopic);
        const invalid =
            newTopicError(newTopic) ||
            (known && dataPointUse(known, deviceId) === "otherDevice"
                ? "Another device uses this topic. Enter a different one."
                : "");
        setDraftError(invalid);
        setCreateError("");
        if (invalid) {
            draftInput.current?.focus();
            return;
        }
        if (known) {
            choose(known, close);
            return;
        }
        createLock.current = true;
        setCreating(true);
        let created: DataPoint | undefined;
        try {
            const result = await httpClient.post("v1/devices/datapoints", {
                homeId: home?.id,
                topic: newTopic,
            });
            if (!result.isSuccess || !result.response) {
                setCreateError(createFailure(result));
                return;
            }
            const { id } = (await result.response.json()) as { id: string };
            created = { id, topic: newTopic, deviceId: null };
        } catch {
            setCreateError(createFailure({ statusCode: 500 }));
        } finally {
            createLock.current = false;
            setCreating(false);
        }
        if (created) choose(created, close);
    };

    const renderRow = (dataPoint: DataPoint, close: () => boolean) => {
        const unavailable = dataPointUse(dataPoint, deviceId) === "otherDevice";
        const selected = !unavailable && dataPoint.topic === topic;
        const owner = unavailable
            ? devices.find((device) => device.id === dataPoint.deviceId)?.name
            : undefined;
        return (
            <Pressable
                cssInterop={false}
                disabled={unavailable}
                onPress={() => choose(dataPoint, close)}
                accessibilityRole="radio"
                accessibilityLabel={
                    unavailable
                        ? `${dataPoint.topic}, used by ${owner ?? "another device"}`
                        : dataPoint.topic
                }
                accessibilityState={{ selected, checked: selected, disabled: unavailable }}
                style={({ pressed }) => [
                    styles.row,
                    selected && { backgroundColor: colors.authPrimary },
                    pressed && styles.pressed,
                ]}>
                <View style={styles.rowText}>
                    <Text
                        style={[
                            styles.topic,
                            {
                                color: selected
                                    ? colors.authOnPrimary
                                    : unavailable
                                      ? colors.authMuted
                                      : colors.authForeground,
                            },
                        ]}>
                        {dataPoint.topic}
                    </Text>
                    {!!owner && (
                        <Text style={[styles.helper, { color: colors.authMuted }]}>{owner}</Text>
                    )}
                </View>
                {selected && <Check size={20} color={colors.authOnPrimary} accessible={false} />}
            </Pressable>
        );
    };

    const emptyText = !hasDataSource
        ? "This home has no data source. Connect one in the home settings to use topics."
        : search
          ? "No topics match your search."
          : "No topics yet. Create the first one.";

    const renderList = (close: () => boolean) => (
        <>
            <View style={[styles.controls, { borderColor: colors.authBorder }]}>
                <Input
                    variant="auth"
                    accessibilityLabel="Search topics"
                    placeholder="Search topics"
                    value={query}
                    setValue={setQuery}
                    error=""
                    autoCapitalize="none"
                    autoCorrect={false}
                    returnKeyType="search"
                    endAdornment={
                        query ? (
                            <Pressable
                                cssInterop={false}
                                onPress={() => setQuery("")}
                                accessibilityRole="button"
                                accessibilityLabel="Clear search"
                                style={styles.adornment}>
                                <X size={20} color={colors.authForeground} accessible={false} />
                            </Pressable>
                        ) : (
                            <View style={styles.adornment} pointerEvents="none">
                                <Search size={20} color={colors.authMuted} accessible={false} />
                            </View>
                        )
                    }
                />
                {hasDataSource && (
                    <Pressable
                        cssInterop={false}
                        onPress={startCreate}
                        accessibilityRole="button"
                        accessibilityLabel={
                            searchedTopic ? `Create topic ${searchedTopic}` : "New topic"
                        }
                        style={({ pressed }) => [styles.create, pressed && styles.pressed]}>
                        <Plus size={20} color={colors.authForeground} accessible={false} />
                        <Text
                            numberOfLines={2}
                            style={[styles.createLabel, { color: colors.authForeground }]}>
                            {searchedTopic ? `Create “${searchedTopic}”` : "New topic"}
                        </Text>
                    </Pressable>
                )}
            </View>
            <FlatList
                style={styles.list}
                data={listItems}
                keyExtractor={(item) => item.key}
                renderItem={({ item }) =>
                    "title" in item ? (
                        <Text
                            accessibilityRole="header"
                            style={[styles.section, { color: colors.authMuted }]}>
                            {item.title}
                        </Text>
                    ) : (
                        renderRow(item.dataPoint, close)
                    )
                }
                initialNumToRender={16}
                keyboardShouldPersistTaps="handled"
                extraData={{ topic, colors }}
                ListHeaderComponent={
                    loadError ? (
                        <View style={styles.feedback}>
                            <Alert
                                icon={CircleAlert}
                                variant="destructive"
                                accessibilityLiveRegion="polite">
                                <AlertDescription>{loadError}</AlertDescription>
                            </Alert>
                            <Button
                                name="Retry"
                                type="brand-outline"
                                loading={loading}
                                onPress={() => void load()}
                            />
                        </View>
                    ) : undefined
                }
                ListEmptyComponent={
                    loading && !loaded ? (
                        <View
                            accessible
                            accessibilityLabel="Loading topics"
                            accessibilityState={{ busy: true }}
                            style={styles.skeleton}>
                            {[200, 248, 168, 224].map((width) => (
                                <View
                                    key={width}
                                    style={[
                                        styles.skeletonRow,
                                        { width, backgroundColor: colors.deviceTileSubtle },
                                    ]}
                                />
                            ))}
                        </View>
                    ) : loaded || !hasDataSource ? (
                        <Text
                            accessibilityLiveRegion="polite"
                            style={[styles.empty, { color: colors.authMuted }]}>
                            {emptyText}
                        </Text>
                    ) : undefined
                }
            />
        </>
    );

    const renderCreate = (close: () => boolean) => (
        <ScrollView style={styles.createView} keyboardShouldPersistTaps="handled">
            <View style={styles.field}>
                <Input
                    variant="auth"
                    title="Topic"
                    placeholder="home/sensor/temperature"
                    value={draft}
                    setValue={(value) => {
                        if (createLock.current) return;
                        setDraft(value);
                        setDraftError("");
                        setCreateError("");
                    }}
                    error={draftError}
                    inputRef={draftInput}
                    autoFocus
                    autoCapitalize="none"
                    autoCorrect={false}
                    maxLength={MAX_TOPIC_LENGTH}
                    returnKeyType="done"
                    submitBehavior="submit"
                    accessibilityState={{ busy: creating }}
                    onSubmitEditing={() => void create(close)}
                />
                <Text style={[styles.helper, { color: colors.authMuted }]}>
                    Enter it exactly as in your device configuration. Capital letters matter.
                </Text>
            </View>
            <View style={styles.actions}>
                {!!createError && (
                    <Alert
                        icon={CircleAlert}
                        variant="destructive"
                        accessibilityLiveRegion="polite">
                        <AlertDescription>{createError}</AlertDescription>
                    </Alert>
                )}
                <Button
                    name="Create topic"
                    type="auth"
                    loading={creating}
                    onPress={() => void create(close)}
                />
                <Button
                    name="Back to topics"
                    type="brand-ghost"
                    loading={false}
                    disabled={creating}
                    onPress={backToList}
                />
            </View>
        </ScrollView>
    );

    return (
        <BottomSheetSelect
            title="Topic"
            sheetTitle={view === "create" ? "New topic" : "Choose topic"}
            value={topic}
            placeholder="Choose a topic"
            multiline
            options={[]}
            error={error}
            disabled={disabled}
            triggerRef={triggerRef}
            fullHeight
            onOpen={open}
            onBack={backToList}
            dismissDisabled={() => createLock.current}
            renderOptions={(close) => (
                <View style={styles.content}>
                    {view === "create" ? renderCreate(close) : renderList(close)}
                    <Animated.View style={keyboardSpace} />
                </View>
            )}
        />
    );
};

export default DataPointSelector;

const styles = StyleSheet.create({
    content: { flex: 1 },
    controls: { gap: 4, paddingBottom: 4, borderBottomWidth: StyleSheet.hairlineWidth },
    adornment: { width: 48, height: 48, alignItems: "center", justifyContent: "center" },
    create: {
        minHeight: 48,
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 8,
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
    },
    createLabel: { flex: 1, fontSize: 16, lineHeight: 24, fontWeight: "500" },
    list: { flex: 1 },
    section: {
        fontSize: 14,
        lineHeight: 20,
        fontWeight: "500",
        paddingHorizontal: 12,
        paddingTop: 16,
        paddingBottom: 4,
    },
    row: {
        minHeight: 48,
        paddingHorizontal: 12,
        paddingVertical: 12,
        borderRadius: 8,
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
    },
    rowText: { flex: 1 },
    topic: { fontSize: 16, lineHeight: 24 },
    helper: { fontSize: 14, lineHeight: 20 },
    feedback: { gap: 8, paddingTop: 16 },
    empty: { fontSize: 16, lineHeight: 24, paddingHorizontal: 12, paddingTop: 16 },
    skeleton: { gap: 28, paddingHorizontal: 12, paddingTop: 28 },
    skeletonRow: { height: 20, maxWidth: "100%", borderRadius: 4 },
    createView: { flex: 1 },
    field: { gap: 6 },
    actions: { paddingTop: 24, gap: 8 },
    pressed: { opacity: 0.72 },
});
