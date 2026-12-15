import { StyleSheet } from "react-native";

// One tile anatomy for the Home section lists (Devices, Automations): icon beside the
// name, details under it, and the value with its control at the bottom right.
export const homeTileStyles = StyleSheet.create({
    tile: { width: "100%", flex: 1, minHeight: 112, borderRadius: 12, borderWidth: 1 },
    listTile: { minHeight: 84, borderWidth: 0, borderRadius: 0, paddingVertical: 14, gap: 10 },
    horizontal: { flexDirection: "row", alignItems: "center", gap: 12 },
    main: { flex: 1, minHeight: 48, padding: 12, gap: 10, borderRadius: 12 },
    controlMain: { paddingBottom: 0 },
    listMain: { padding: 0 },
    horizontalMain: { flexDirection: "row", alignItems: "center", gap: 16 },
    top: { flexDirection: "row", alignItems: "flex-start", gap: 9 },
    listTop: { flex: 1, alignItems: "center" },
    identity: { flex: 1, minWidth: 0, gap: 2 },
    name: { fontSize: 14, lineHeight: 20, fontWeight: "600" },
    listName: { fontSize: 15, lineHeight: 21 },
    control: { paddingHorizontal: 12, paddingBottom: 12 },
    listControl: { padding: 0, paddingHorizontal: 0, paddingBottom: 0 },
    horizontalControl: { flexShrink: 1, maxWidth: "46%", minWidth: 120 },
    pressed: { opacity: 0.72 },
});
