import React, { FC } from "react";
import TabBar, { TabBarItem } from "@/components/common/TabBar";

export type DeviceSettingsTab = "overview" | "widgets" | "dashboards" | "sharing";

export const deviceSettingsTabs: TabBarItem<DeviceSettingsTab>[] = [
    { key: "overview", label: "Overview" },
    { key: "widgets", label: "Widgets" },
    { key: "dashboards", label: "Dashboards", grow: 1.2 },
];
// Only the owner of the home shares a device.
const ownerTabs: TabBarItem<DeviceSettingsTab>[] = [
    ...deviceSettingsTabs,
    { key: "sharing", label: "Sharing" },
];

export const toDeviceSettingsTab = (value?: string | string[]): DeviceSettingsTab => {
    const first = Array.isArray(value) ? value[0] : value;
    return ownerTabs.some((tab) => tab.key === first) ? (first as DeviceSettingsTab) : "overview";
};

interface SettingsTabsProps {
    value: DeviceSettingsTab;
    onChange: (tab: DeviceSettingsTab) => void;
    owns: boolean;
}

const SettingsTabs: FC<SettingsTabsProps> = ({ value, onChange, owns }) => (
    <TabBar
        items={owns ? ownerTabs : deviceSettingsTabs}
        value={value}
        onChange={onChange}
        accessibilityLabel="Device settings sections"
    />
);

export default SettingsTabs;
