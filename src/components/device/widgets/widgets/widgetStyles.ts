import { StyleSheet } from "react-native";

/** Tile size on the dashboard, known before layout. */
export interface WidgetSize {
    width: number;
    height: number;
}

/** Too short for the stacked label and control; dense dashboards use compact tiles. */
export const isShortTile = (size?: WidgetSize) => !!size && size.height < 88;
/** Wide enough for the label and the control side by side. */
export const isWideTile = (size?: WidgetSize) => !!size && size.width >= 140;

/** A 12/16 dp name above a compact control takes a second line only when the tile has room. */
export const compactNameLines = (tileHeight: number, controlHeight: number, fontScale: number) =>
    tileHeight >= controlHeight + 32 * fontScale + 4 ? 2 : 1;

export const widgetStyles = StyleSheet.create({
    compactInsets: { paddingHorizontal: 0 },
    tile: {
        width: "100%",
        height: "100%",
        minWidth: 48,
        minHeight: 48,
        borderWidth: 1,
        borderRadius: 12,
        padding: 8,
        gap: 8,
        alignItems: "center",
        justifyContent: "center",
    },
    shortTile: { paddingVertical: 0, paddingHorizontal: 4, gap: 2 },
    shortRow: { flexDirection: "row", paddingHorizontal: 12, gap: 8 },
    shortLabel: { fontSize: 12, lineHeight: 16 },
    rowLabel: { flex: 1, minWidth: 0, textAlign: "left" },
    label: { fontSize: 14, lineHeight: 20, fontWeight: "600", textAlign: "center" },
    shortReadout: { fontSize: 16, lineHeight: 22 },
    support: { fontSize: 14, lineHeight: 20, textAlign: "center" },
    readout: {
        fontSize: 24,
        lineHeight: 32,
        fontWeight: "500",
        fontVariant: ["tabular-nums"],
        textAlign: "center",
    },
});
