import { Redirect } from "expo-router";
import React, { FC } from "react";

// Kept for existing links and recovery: account data sources are a My profile tab.
const DataSources: FC = () => (
    <Redirect href={{ pathname: "/user/profile", params: { tab: "sources" } }} />
);

export default DataSources;
