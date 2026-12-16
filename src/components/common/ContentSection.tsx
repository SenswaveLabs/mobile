import React, { FC, ReactNode } from "react";
import { StyleSheet, Text as NativeText, View } from "react-native";
import { useTheme } from "@/contexts/ThemeProvider";

interface ContentSectionProps {
    title: string;
    helper?: ReactNode;
    headerAction?: ReactNode;
    actions?: ReactNode;
    separated?: boolean;
    children?: ReactNode;
}

const ContentSection: FC<ContentSectionProps> = ({
    title,
    helper,
    headerAction,
    actions,
    separated = false,
    children,
}) => {
    const { colors } = useTheme().current;
    const hasContent = React.Children.toArray(children).length > 0;
    const hasHeaderAction =
        headerAction !== undefined && headerAction !== null && headerAction !== false;
    const hasHelper = helper !== undefined && helper !== null && helper !== false;
    return (
        <View
            style={[
                styles.section,
                separated && {
                    marginTop: 20,
                    paddingTop: 20,
                },
            ]}>
            <View style={[styles.header, !hasHelper && styles.headerAlone]}>
                <View style={styles.heading}>
                    <NativeText
                        accessibilityRole="header"
                        style={[styles.title, { color: colors.authForeground }]}>
                        {title}
                    </NativeText>
                </View>
                {hasHeaderAction && (
                    <View style={[styles.action, hasHelper && styles.actionAboveHelper]}>
                        {headerAction}
                    </View>
                )}
            </View>
            {hasHelper && (
                <View style={styles.headerHelper}>
                    {typeof helper === "string" ? (
                        <NativeText style={[styles.helper, { color: colors.authMuted }]}>
                            {helper}
                        </NativeText>
                    ) : (
                        helper
                    )}
                </View>
            )}
            {hasContent && <View style={styles.content}>{children}</View>}
            {actions !== undefined && actions !== null && actions !== false && (
                <View style={styles.actions}>{actions}</View>
            )}
        </View>
    );
};

export default ContentSection;

const styles = StyleSheet.create({
    section: { width: "100%" },
    // The title sits at the same height with or without a 48 dp action beside it, and
    // the helper always follows it directly. zIndex keeps the whole action tappable
    // where its target reaches over the helper row.
    header: {
        flexDirection: "row",
        flexWrap: "wrap",
        alignItems: "flex-start",
        justifyContent: "flex-end",
        columnGap: 8,
        zIndex: 1,
    },
    headerAlone: { minHeight: 48 },
    heading: { flexGrow: 1, maxWidth: "100%", minWidth: 0, paddingTop: 10 },
    action: { maxWidth: "100%", flexShrink: 1, alignItems: "flex-end" },
    actionAboveHelper: { marginBottom: -10 },
    headerHelper: { width: "100%", marginTop: 8 },
    title: { fontSize: 20, lineHeight: 28, fontWeight: "600" },
    helper: { fontSize: 14, lineHeight: 20 },
    content: { marginTop: 8 },
    actions: { marginTop: 8, gap: 12 },
});
