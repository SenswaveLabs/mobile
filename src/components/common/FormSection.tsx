import React, { FC, ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { Text } from "@/components/ui/text";
import { useTheme } from "@/contexts/ThemeProvider";

interface FormSectionProps {
    /** Omit when the screen header already names the resource. */
    title?: string;
    /** Omit unless it adds information beyond the title. */
    helper?: string;
    actions?: ReactNode;
    separated?: boolean;
    /**
     * "page" (default) is a 24/32 page title. "section" matches `ContentSection`
     * (20/28 in a 48 dp row) for forms that sit beside Home list sections.
     */
    variant?: "page" | "section";
    children: ReactNode;
}

const FormSection: FC<FormSectionProps> = ({
    title,
    helper,
    actions,
    separated = false,
    variant = "page",
    children,
}) => {
    const section = variant === "section";
    const { colors } = useTheme().current;

    return (
        <View style={separated && styles.separated}>
            <View style={styles.fields}>
                {(!!title || !!helper) && (
                    <View style={[styles.intro, section && styles.sectionIntro]}>
                        {!!title && (
                            <View style={section && styles.sectionTitleRow}>
                                <Text
                                    accessibilityRole="header"
                                    style={[
                                        styles.title,
                                        section && styles.sectionTitle,
                                        { color: colors.authForeground },
                                    ]}>
                                    {title}
                                </Text>
                            </View>
                        )}
                        {!!helper && (
                            <Text style={[styles.helper, { color: colors.authMuted }]}>
                                {helper}
                            </Text>
                        )}
                    </View>
                )}
                {children}
            </View>
            {!!actions && <View style={styles.actions}>{actions}</View>}
        </View>
    );
};

export default FormSection;

const styles = StyleSheet.create({
    separated: { marginTop: 40 },
    fields: { gap: 24 },
    intro: { gap: 8 },
    title: { fontSize: 24, lineHeight: 32, fontWeight: "600" },
    sectionIntro: { gap: 2 },
    sectionTitleRow: { minHeight: 48, justifyContent: "center" },
    sectionTitle: { fontSize: 20, lineHeight: 28 },
    helper: { fontSize: 14, lineHeight: 20 },
    actions: { paddingTop: 24, gap: 12 },
});
