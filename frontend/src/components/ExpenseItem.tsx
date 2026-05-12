import React from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import {
  Droplet, Lightbulb, Wifi, Flame, Landmark, Heart,
  GraduationCap, Phone, Building, Tag, CheckCircle2,
} from "lucide-react-native";
import { Colors, Radius, Spacing, FontSize, FontWeight } from "../theme";
import { fmtBRL, fmtDate } from "../format";
import { StatusChip } from "./StatusChip";
import type { Expense, Category } from "../api";

const iconMap: Record<string, any> = {
  Droplet, Lightbulb, Wifi, Flame, Landmark, Heart,
  GraduationCap, Phone, Building, Tag,
};

export function ExpenseItem({
  expense,
  category,
  onPress,
  onPay,
}: {
  expense: Expense;
  category?: Category;
  onPress?: () => void;
  onPay?: () => void;
}) {
  const Icon = iconMap[category?.icon || "Tag"] || Tag;
  const color = category?.color || Colors.secondaryText;
  return (
    <TouchableOpacity
      testID={`expense-item-${expense.id}`}
      onPress={onPress}
      activeOpacity={0.7}
      style={styles.row}
    >
      <View style={[styles.iconWrap, { backgroundColor: color + "1A" }]}>
        <Icon size={20} color={color} strokeWidth={2} />
      </View>
      <View style={styles.middle}>
        <Text style={styles.title} numberOfLines={1}>{expense.title || category?.name}</Text>
        <Text style={styles.sub}>Vence {fmtDate(expense.due_date)}</Text>
      </View>
      <View style={styles.right}>
        <Text style={styles.amount}>{fmtBRL(expense.amount)}</Text>
        <View style={styles.bottomRight}>
          <StatusChip status={expense.status} />
          {expense.status !== "pago" && onPay && (
            <TouchableOpacity
              testID={`pay-button-${expense.id}`}
              onPress={onPay}
              style={styles.payBtn}
              hitSlop={8}
            >
              <CheckCircle2 size={20} color={Colors.brandPrimary} strokeWidth={2} />
            </TouchableOpacity>
          )}
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borders,
    backgroundColor: Colors.surface,
  },
  iconWrap: {
    width: 44,
    height: 44,
    borderRadius: Radius.md,
    alignItems: "center",
    justifyContent: "center",
    marginRight: Spacing.md,
  },
  middle: { flex: 1, paddingRight: Spacing.sm },
  title: {
    fontSize: FontSize.body,
    fontWeight: FontWeight.semibold,
    color: Colors.primaryText,
    marginBottom: 2,
  },
  sub: {
    fontSize: FontSize.small,
    color: Colors.secondaryText,
  },
  right: { alignItems: "flex-end", gap: 6 },
  amount: {
    fontSize: FontSize.body,
    fontWeight: FontWeight.semibold,
    color: Colors.primaryText,
  },
  bottomRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },
  payBtn: { padding: 2 },
});
