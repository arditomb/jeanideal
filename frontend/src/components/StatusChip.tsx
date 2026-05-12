import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { Colors, Radius, FontSize, FontWeight } from "../theme";
import { statusLabel } from "../format";

export function StatusChip({ status }: { status: "pago" | "pendente" | "atrasado" }) {
  const c = Colors.status[status];
  return (
    <View
      testID={`expense-status-chip-${status}`}
      style={[
        styles.chip,
        { backgroundColor: c.bg, borderColor: c.border },
      ]}
    >
      <View style={[styles.dot, { backgroundColor: c.text }]} />
      <Text style={[styles.text, { color: c.text }]}>{statusLabel(status)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radius.pill,
    borderWidth: 1,
    alignSelf: "flex-start",
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: 6,
  },
  text: {
    fontSize: FontSize.tiny,
    fontWeight: FontWeight.semibold,
    letterSpacing: 0.3,
  },
});
