import { Stack } from "expo-router";
import React, { FC, ReactNode } from "react";
import DefaultHeader from "./DefaultHeader";

interface ResourceHeaderProps {
    /** The resource's own name, e.g. an automation or operation name. */
    name?: string;
    /** What the resource is ("Operation"); also the title while the name is unknown. */
    kind: string;
    /** Extra context after the kind, such as a type or parent device. Empty parts are skipped. */
    context?: (string | undefined)[];
    trailing?: ReactNode;
}

// Detail screens title the stack header with the resource being edited:
// "<name>" over "<kind> · <context>", matching the device screen.
const ResourceHeader: FC<ResourceHeaderProps> = ({ name, kind, context = [], trailing }) => {
    const title = name?.trim() || kind;
    const subtitle = name?.trim() ? [kind, ...context].filter(Boolean).join(" · ") : undefined;
    return (
        <Stack.Screen
            options={{
                header: () => (
                    <DefaultHeader
                        titlePrefix={title}
                        subtitle={subtitle}
                        trailing={trailing}
                        variant="brand"
                    />
                ),
            }}
        />
    );
};

export default ResourceHeader;
