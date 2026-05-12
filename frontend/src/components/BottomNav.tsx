import React from "react";
import { View, StyleSheet, Platform } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter, usePathname } from "expo-router";
import { TouchableOpacity, Text } from "react-native";
import { LayoutDashboard, Building2, Clock, Tag, Plus } from "lucide-react-native";
import { Colors, Radius } from "../theme";

const tabs = [
  { path: "/", label: "Início", icon: LayoutDashboard },
  { path: "/properties", label: "Imóveis", icon: Building2 },
  { path: "/history", label: "Histórico", icon: Clock },
  { path: "/categories", label: "Categorias", icon: Tag },
];

export function BottomNav() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const pathname = usePathname();

  return (
    <View
      testID="bottom-nav"
      style={[
        styles.wrap,
        { paddingBottom: Math.max(insets.bottom, 12) },
      ]}
    >
      <View style={styles.bar}>
        {tabs.slice(0, 2).map((t) => {
          const active = pathname === t.path || (t.path !== "/" && pathname.startsWith(t.path));
          const Icon = t.icon;
          return (
            <TouchableOpacity
              key={t.path}
              testID={`tab-${t.label.toLowerCase()}`}
              style={styles.tab}
              onPress={() => router.push(t.path as any)}
              activeOpacity={0.7}
            >
              <Icon
                size={22}
                color={active ? Colors.brandPrimary : Colors.secondaryText}
                strokeWidth={active ? 2.4 : 2}
              />
              <Text style={[styles.label, active && styles.labelActive]}>{t.label}</Text>
            </TouchableOpacity>
          );
        })}
        <View style={{ width: 64 }} />
        {tabs.slice(2).map((t) => {
          const active = pathname === t.path || (t.path !== "/" && pathname.startsWith(t.path));
          const Icon = t.icon;
          return (
            <TouchableOpacity
              key={t.path}
              testID={`tab-${t.label.toLowerCase()}`}
              style={styles.tab}
              onPress={() => router.push(t.path as any)}
              activeOpacity={0.7}
            >
              <Icon
                size={22}
                color={active ? Colors.brandPrimary : Colors.secondaryText}
                strokeWidth={active ? 2.4 : 2}
              />
              <Text style={[styles.label, active && styles.labelActive]}>{t.label}</Text>
            </TouchableOpacity>
          );
        })}
      </View>
      <TouchableOpacity
        testID="fab-add-expense"
        style={[styles.fab, { bottom: Math.max(insets.bottom, 12) + 20 }]}
        onPress={() => router.push("/expense/new")}
        activeOpacity={0.85}
      >
        <Plus size={28} color={Colors.surface} strokeWidth={2.4} />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: Colors.surface,
    borderTopWidth: 1,
    borderTopColor: Colors.borders,
    paddingTop: 8,
  },
  bar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-around",
  },
  tab: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 6,
    gap: 2,
  },
  label: {
    fontSize: 10,
    color: Colors.secondaryText,
    letterSpacing: 0.3,
  },
  labelActive: {
    color: Colors.brandPrimary,
    fontWeight: "600",
  },
  fab: {
    position: "absolute",
    alignSelf: "center",
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: Colors.brandPrimary,
    alignItems: "center",
    justifyContent: "center",
    ...Platform.select({
      ios: {
        shadowColor: Colors.brandPrimary,
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.25,
        shadowRadius: 12,
      },
      android: { elevation: 8 },
      web: { boxShadow: "0 8px 20px rgba(91, 141, 184, 0.35)" } as any,
    }),
  },
});
