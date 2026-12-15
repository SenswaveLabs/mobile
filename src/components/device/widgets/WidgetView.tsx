import { useWidgetAction } from "@/hooks/useWidgetAction";
import type { WidgetActionFailure } from "@/hooks/useWidgetAction";
import React, { FC } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { useTheme } from "@/contexts/ThemeProvider";
import type { CalculatedWidget, PositionedWidget } from "../dashboards/DashboardView";
import DisplayWidget from "./widgets/DisplayWidgets";
import ButtonWidget from "./widgets/ButtonWidget";
import InvalidWidget from "./widgets/InvalidWidget";
import SwitchWidget from "./widgets/SwitchWidget";
import SliderWidget from "./widgets/SliderWidget";
import ColorWidget from "./widgets/ColorWidget";
import RadioWidget from "./widgets/RadioWidget";
import { widgetRemovalAccessibility } from "./widgetAccessibility";
import type { WidgetSize } from "./widgets/widgetStyles";

interface WidgetViewProps {
    calculatedWidget: CalculatedWidget;
    positionedWidget: PositionedWidget;
    itemWidth: number;
    itemHeight: number;
    gap: number;
    disabled?: boolean;
    /** Set only in the layout editor, where a tap selects the widget instead of using it. */
    onSelect?: () => void;
    selected?: boolean;
    onRemove?: () => void;
    onFailure?: (failure: WidgetActionFailure) => void;
    onSuccess?: () => void;
}

type WidgetActionValue = string | number | boolean;

const RenderInternalWidget: FC<{
    positionedWidget: PositionedWidget;
    widget: CalculatedWidget;
    onAction: (value: WidgetActionValue) => Promise<boolean>;
    pending: boolean;
    disabled: boolean;
    error?: string;
    size: WidgetSize;
}> = ({ positionedWidget, widget, onAction, pending, disabled, error, size }) => {
    if (widget.type === "Button") {
        return (
            <ButtonWidget
                size={size}
                widget={widget}
                disabled={disabled}
                pending={pending}
                onAction={onAction}
            />
        );
    }

    if (widget.type === "Display") {
        return <DisplayWidget size={size} widget={widget} disabled={disabled} />;
    }

    if (widget.type === "Switch") {
        return (
            <SwitchWidget
                size={size}
                widget={widget}
                disabled={disabled}
                pending={pending}
                onAction={onAction}
            />
        );
    }

    if (widget.type === "Slider") {
        return (
            <SliderWidget
                size={size}
                widget={widget}
                disabled={disabled}
                pending={pending}
                onAction={onAction}
            />
        );
    }

    if (widget.type === "Color") {
        return (
            <ColorWidget
                size={size}
                widget={widget}
                disabled={disabled}
                pending={pending}
                onAction={onAction}
                error={error}
            />
        );
    }

    if (widget.type === "Radio") {
        return (
            <RadioWidget
                positionedWidget={positionedWidget}
                widget={widget}
                disabled={disabled}
                pending={pending}
                onAction={onAction}
            />
        );
    }

    return <InvalidWidget size={size} widget={widget} />;
};

const WidgetView: FC<WidgetViewProps> = ({
    calculatedWidget,
    positionedWidget,
    itemHeight,
    itemWidth,
    gap,
    disabled = false,
    onSelect,
    selected = false,
    onRemove,
    onFailure,
    onSuccess,
}) => {
    const { colors } = useTheme().current;
    const editing = onSelect !== undefined;
    const action = useWidgetAction({
        widgetId: calculatedWidget.id,
        disabled: disabled || editing,
        onFailure: calculatedWidget.type === "Color" ? undefined : onFailure,
        onSuccess: calculatedWidget.type === "Color" ? undefined : onSuccess,
    });
    const width = itemWidth * positionedWidget.columnSpan + gap * (positionedWidget.columnSpan - 1);
    const height = itemHeight * positionedWidget.rowSpan + gap * (positionedWidget.rowSpan - 1);
    return (
        <View
            style={{
                position: "absolute",
                width,
                height,
                left: positionedWidget.column * (itemWidth + gap),
                top: positionedWidget.row * (itemHeight + gap),
            }}>
            <View
                style={styles.content}
                pointerEvents={editing ? "none" : "auto"}
                accessibilityElementsHidden={editing}
                importantForAccessibility={editing ? "no-hide-descendants" : "auto"}>
                <RenderInternalWidget
                    size={{ width, height }}
                    widget={calculatedWidget}
                    positionedWidget={positionedWidget}
                    onAction={action.send}
                    pending={action.pending}
                    disabled={disabled}
                    error={action.error}
                />
            </View>
            {editing && (
                <Pressable
                    cssInterop={false}
                    accessibilityRole="button"
                    accessibilityLabel={`${calculatedWidget.name}, row ${positionedWidget.row + 1}, column ${positionedWidget.column + 1}`}
                    accessibilityHint="Selects this widget"
                    accessibilityState={{ selected, disabled }}
                    {...widgetRemovalAccessibility(onRemove)}
                    disabled={disabled}
                    onPress={onSelect}
                    onLongPress={onRemove}
                    style={[
                        StyleSheet.absoluteFill,
                        styles.target,
                        { borderColor: selected ? colors.authFocus : "transparent" },
                    ]}
                />
            )}
        </View>
    );
};

export default WidgetView;

const styles = StyleSheet.create({
    content: { flex: 1 },
    target: { borderWidth: 2, borderRadius: 12 },
});
