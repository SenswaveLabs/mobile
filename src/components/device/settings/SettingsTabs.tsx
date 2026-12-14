import React, { FC } from "react";
import TabBar, { TabBarItem } from "@/components/common/TabBar";

export type DeviceSettingsTab = "overview" | "widgets" | "dashboards";

export const deviceSettingsTabs: TabBarItem<DeviceSettingsTab>[] = [
    { key: "overview", label: "Overview" },
    { key: "widgets", label: "Widgets & operations", grow: 1.6 },
    { key: "dashboards", label: "Dashboards" },
];

export const toDeviceSettingsTab = (value?: string | string[]): DeviceSettingsTab => {
    const first = Array.isArray(value) ? value[0] : value;
    return deviceSettingsTabs.some((tab) => tab.key === first)
        ? (first as DeviceSettingsTab)
        : "overview";
};

interface SettingsTabsProps {
    value: DeviceSettingsTab;
    onChange: (tab: DeviceSettingsTab) => void;
}

const SettingsTabs: FC<SettingsTabsProps> = ({ value, onChange }) => (
    <TabBar
        items={deviceSettingsTabs}
        value={value}
        onChange={onChange}
        accessibilityLabel="Device settings sections"
    />
);

export default SettingsTabs;
