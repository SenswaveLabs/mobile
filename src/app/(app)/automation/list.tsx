import AutomationList from "@/components/automations/AutomationList";
import { useAutomationLayout } from "@/hooks/useDeviceLayout";
import React, { FC } from "react";

const AutomationListRoute: FC = () => {
    const { layout, setLayout } = useAutomationLayout();
    return <AutomationList layout={layout} onLayoutChange={setLayout} />;
};

export default AutomationListRoute;
