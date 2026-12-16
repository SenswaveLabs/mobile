import React, { FC, ReactNode, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import WidgetCommandSnackbar from "@/components/device/widgets/WidgetCommandSnackbar";
import {
    TileFailure,
    TileFeedback,
    TileFeedbackContext,
} from "@/contexts/custom/TileFeedbackContext";

interface TileFeedbackProviderProps {
    children: ReactNode;
    onSnackbarHeight?: (height: number) => void;
    /** Height of a bar floating over the list; it already covers the safe area. */
    bottomInset?: number;
    retryLabel?: string;
    dismissLabel?: string;
}

const TileFeedbackProvider: FC<TileFeedbackProviderProps> = ({
    children,
    onSnackbarHeight,
    bottomInset = 0,
    retryLabel = "Retry device command",
    dismissLabel = "Dismiss device error",
}) => {
    const insets = useSafeAreaInsets();
    const [failure, setFailure] = useState<(TileFailure & { token: number }) | null>(null);
    const token = useRef(0);
    const clearToken = useCallback(
        (value: number) => setFailure((current) => (current?.token === value ? null : current)),
        [],
    );
    const feedback = useMemo<TileFeedback>(
        () => ({
            report: (next) => setFailure({ ...next, token: ++token.current }),
            clear: (source) =>
                setFailure((current) => (current?.source === source ? null : current)),
        }),
        [],
    );
    const shown = failure !== null;
    useEffect(() => {
        if (!shown) onSnackbarHeight?.(0);
    }, [shown, onSnackbarHeight]);
    return (
        <TileFeedbackContext.Provider value={feedback}>
            <View style={styles.root}>
                {children}
                {failure && (
                    <View
                        pointerEvents="box-none"
                        style={[styles.snackbar, { bottom: (bottomInset || insets.bottom) + 16 }]}
                        onLayout={({ nativeEvent }) =>
                            onSnackbarHeight?.(Math.ceil(nativeEvent.layout.height) + 16)
                        }>
                        <WidgetCommandSnackbar
                            key={failure.token}
                            widgetName={failure.name}
                            message={failure.message}
                            onRetry={failure.retry}
                            onDismiss={() => clearToken(failure.token)}
                            retryLabel={retryLabel}
                            dismissLabel={dismissLabel}
                        />
                    </View>
                )}
            </View>
        </TileFeedbackContext.Provider>
    );
};

export default TileFeedbackProvider;
const styles = StyleSheet.create({
    root: { flex: 1, width: "100%" },
    snackbar: { position: "absolute", left: 16, right: 16 },
});
