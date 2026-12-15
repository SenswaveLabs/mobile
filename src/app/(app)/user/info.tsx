import { Redirect } from "expo-router";
import React, { FC } from "react";

// Kept for existing links: app information is a My profile tab.
const AppInfo: FC = () => (
    <Redirect href={{ pathname: "/user/profile", params: { tab: "about" } }} />
);

export default AppInfo;
