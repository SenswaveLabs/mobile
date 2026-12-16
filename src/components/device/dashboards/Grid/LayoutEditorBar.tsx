import Button from "@/components/common/Button";
import { Text } from "@/components/ui/text";
import { useTheme } from "@/contexts/ThemeProvider";
import React, { FC } from "react";
import { StyleSheet, View } from "react-native";

interface LayoutEditorBarProps {
    /** Name of the selected widget, if any. */
    widgetName?: string;
    bottomInset: number;
    disabled: boolean;
    onRemove: () => void;
}

// Always present, so selecting a widget does not resize the grid above it.
const LayoutEditorBar: FC<LayoutEditorBarProps> = ({
    widgetName,
    bottomInset,
    disabled,
    onRemove,
}) => {
    const { colors } = useTheme().current;
    const selected = widgetName !== undefined;
    return (
        <View
            style={[
                styles.bar,
                { borderTopColor: colors.deviceTileBorder, paddingBottom: bottomInset + 12 },
            ]}>
            <View style={styles.text} accessibilityLiveRegion="polite">
                {selected && (
                    <Text numberOfLines={1} style={[styles.name, { color: colors.authForeground }]}>
                        {widgetName}
                    </Text>
                )}
                <Text style={[styles.helper, { color: colors.authMuted }]}>
                    {selected
                        ? "To move or resize it, remove it and add it again."
                        : "Tap a free cell to add a widget. Tap a widget to select it. Controls are off here."}
                </Text>
            </View>
            {selected && (
                <Button
                    name="Remove"
                    accessibilityLabel={`Remove ${widgetName} from dashboard`}
                    type="brand-destructive"
                    loading={disabled}
                    disabled={disabled}
                    onPress={onRemove}
                    style={styles.remove}
                />
            )}
        </View>
    );
};

export default LayoutEditorBar;

const styles = StyleSheet.create({
    bar: {
        // Two helper lines, or a name and two lines, plus padding.
        minHeight: 84,
        flexDirection: "row",
        alignItems: "center",
        gap: 16,
        paddingHorizontal: 16,
        paddingTop: 12,
        borderTopWidth: 1,
    },
    text: { flex: 1, minHeight: 62, justifyContent: "center" },
    name: { fontSize: 14, lineHeight: 20, fontWeight: "600" },
    helper: { fontSize: 14, lineHeight: 20 },
    remove: { width: undefined },
});
