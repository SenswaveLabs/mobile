import { Pressable } from "react-native";
import React, { PropsWithChildren } from "react";
import { shadowStyles } from "@/styles/shadowStyles";
import { useTheme } from "@/contexts/ThemeProvider";

interface ConditionResultTile {
  onPress?: () => void;
}

export default function ConditionResultTile({
  children,
  onPress = () => {},
}: PropsWithChildren & ConditionResultTile) {
  const theme = useTheme();

  return (
    <Pressable
      onPress={onPress}
      style={[
        shadowStyles.default,
        {
          height: 50,
          alignItems: "center",
          justifyContent: "center",
          borderRadius: 12,
          paddingHorizontal: 15,
          flexDirection: "row",
          marginRight: 10,
          backgroundColor: theme.current.colors.primary,
        },
      ]}
    >
      {children}
    </Pressable>
  );
}