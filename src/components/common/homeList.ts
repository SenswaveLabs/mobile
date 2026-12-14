import { StyleSheet } from "react-native";
import type { ListLayout } from "@/hooks/useDeviceLayout";

// Shared geometry for the Home section lists (Devices, Automations) so switching
// sections in the bottom tabs never shifts the heading or the first item.
export const HOME_LIST_MAX_WIDTH = 960;
const GUTTER = 16;
export const HOME_LIST_GAP = 8;

export const homeListColumns = (layout: ListLayout, width: number, fontScale: number) =>
    layout === "list" || width < 360 || fontScale >= 1.25 ? 1 : width >= 840 ? 3 : 2;

export const homeListItemWidth = (columns: number, width: number) =>
    (Math.min(width, HOME_LIST_MAX_WIDTH) - GUTTER * 2 - HOME_LIST_GAP * (columns - 1)) / columns;

export const homeListStyles = StyleSheet.create({
    list: { flex: 1, width: "100%", maxWidth: HOME_LIST_MAX_WIDTH, alignSelf: "center" },
    content: { paddingHorizontal: GUTTER, paddingTop: 8, paddingBottom: 24, flexGrow: 1 },
    /** Everything above the first item: alerts, status, the section heading. */
    header: { gap: 16, marginBottom: 20 },
    /** The section heading with its actions and optional helper line. */
    heading: { marginTop: 8, gap: 2 },
    helper: { fontSize: 14, lineHeight: 20 },
    headingActions: {
        flexDirection: "row",
        flexWrap: "wrap",
        alignItems: "center",
        justifyContent: "flex-end",
        gap: 4,
        maxWidth: "65%",
    },
});
