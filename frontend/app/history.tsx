import React, { useCallback, useState } from "react";
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, RefreshControl,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect, useRouter } from "expo-router";
import { ChevronLeft, ChevronRight, Filter } from "lucide-react-native";
import { Colors, Radius, Spacing, FontSize, FontWeight } from "../src/theme";
import { ScreenHeader, Card } from "../src/components/UI";
import { ExpenseItem } from "../src/components/ExpenseItem";
import { BottomNav } from "../src/components/BottomNav";
import { api, type Expense, type Property, type Category } from "../src/api";
import { fmtBRL, monthLabel } from "../src/format";

export default function History() {
  const router = useRouter();
  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [properties, setProperties] = useState<Property[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [filterProp, setFilterProp] = useState<string | null>(null);
  const [filterStatus, setFilterStatus] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const [exp, props, cats] = await Promise.all([
        api.expenses.list({ month, year, property_id: filterProp || undefined, status: filterStatus || undefined }),
        api.properties.list(),
        api.categories.list(),
      ]);
      setExpenses(exp);
      setProperties(props);
      setCategories(cats);
    } finally {
      setRefreshing(false);
    }
  }, [month, year, filterProp, filterStatus]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const changeMonth = (delta: number) => {
    let m = month + delta;
    let y = year;
    if (m < 1) { m = 12; y -= 1; }
    if (m > 12) { m = 1; y += 1; }
    setMonth(m); setYear(y);
  };

  const propMap = Object.fromEntries(properties.map((p) => [p.id, p]));
  const catMap = Object.fromEntries(categories.map((c) => [c.key, c]));
  const total = expenses.reduce((s, e) => s + e.amount, 0);

  return (
    <View style={styles.container}>
      <SafeAreaView edges={["top"]} style={{ flex: 1 }}>
        <ScrollView
          contentContainerStyle={styles.scroll}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} />}
        >
          <ScreenHeader subtitle="Histórico" title="Consultar meses" />

          {/* Month selector */}
          <View style={styles.monthRow}>
            <TouchableOpacity testID="hist-prev" onPress={() => changeMonth(-1)} style={styles.monthBtn}>
              <ChevronLeft size={20} color={Colors.primaryText} />
            </TouchableOpacity>
            <Text style={styles.monthText}>{monthLabel(month)} {year}</Text>
            <TouchableOpacity testID="hist-next" onPress={() => changeMonth(1)} style={styles.monthBtn}>
              <ChevronRight size={20} color={Colors.primaryText} />
            </TouchableOpacity>
          </View>

          {/* Filters */}
          <View style={{ paddingHorizontal: Spacing.md }}>
            <View style={styles.filterHead}>
              <Filter size={14} color={Colors.secondaryText} />
              <Text style={styles.filterTitle}>Filtros</Text>
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingVertical: 4 }}>
              <TouchableOpacity
                testID="filter-prop-all"
                onPress={() => setFilterProp(null)}
                style={[styles.chip, !filterProp && styles.chipActive]}
              >
                <Text style={[styles.chipText, !filterProp && styles.chipTextActive]}>Todos imóveis</Text>
              </TouchableOpacity>
              {properties.map((p) => (
                <TouchableOpacity
                  key={p.id}
                  testID={`filter-prop-${p.key}`}
                  onPress={() => setFilterProp(p.id)}
                  style={[styles.chip, filterProp === p.id && styles.chipActive]}
                >
                  <Text style={[styles.chipText, filterProp === p.id && styles.chipTextActive]}>{p.name}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingVertical: 4 }}>
              {[
                { k: null, label: "Todos status" },
                { k: "pago", label: "Pago" },
                { k: "pendente", label: "Pendente" },
                { k: "atrasado", label: "Atrasado" },
              ].map((s) => (
                <TouchableOpacity
                  key={String(s.k)}
                  testID={`filter-status-${s.k || "all"}`}
                  onPress={() => setFilterStatus(s.k)}
                  style={[styles.chip, filterStatus === s.k && styles.chipActive]}
                >
                  <Text style={[styles.chipText, filterStatus === s.k && styles.chipTextActive]}>{s.label}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>

          {/* Total */}
          <Card style={{ marginHorizontal: Spacing.md, marginTop: Spacing.md, flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
            <View>
              <Text style={styles.totalLabel}>{expenses.length} despesa(s)</Text>
              <Text style={styles.totalSubLabel}>Total do período</Text>
            </View>
            <Text testID="history-total" style={styles.totalValue}>{fmtBRL(total)}</Text>
          </Card>

          {/* List */}
          <View style={styles.listCard}>
            {expenses.length === 0 ? (
              <View style={styles.empty}>
                <Text style={styles.emptyText}>Sem despesas neste período</Text>
              </View>
            ) : (
              expenses.map((e) => (
                <View key={e.id}>
                  <View style={styles.propTag}>
                    <Text style={styles.propTagText}>{propMap[e.property_id]?.name || "—"}</Text>
                  </View>
                  <ExpenseItem
                    expense={e}
                    category={catMap[e.category_key]}
                    onPress={() => router.push(`/expense/${e.id}`)}
                  />
                </View>
              ))
            )}
          </View>

          <View style={{ height: 120 }} />
        </ScrollView>
      </SafeAreaView>
      <BottomNav />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  scroll: { paddingBottom: 100 },
  monthRow: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingHorizontal: Spacing.lg, paddingBottom: Spacing.md,
  },
  monthBtn: {
    width: 36, height: 36, borderRadius: 18,
    alignItems: "center", justifyContent: "center",
    backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.borders,
  },
  monthText: {
    fontSize: FontSize.h3, color: Colors.primaryText,
    fontWeight: FontWeight.semibold, textTransform: "capitalize",
  },
  filterHead: { flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 6 },
  filterTitle: {
    fontSize: FontSize.tiny, color: Colors.secondaryText,
    letterSpacing: 1.5, textTransform: "uppercase",
  },
  chip: {
    paddingHorizontal: 14, paddingVertical: 8,
    backgroundColor: Colors.surface, borderRadius: Radius.pill,
    borderWidth: 1, borderColor: Colors.borders,
  },
  chipActive: { backgroundColor: Colors.brandPrimarySoft, borderColor: Colors.brandPrimary },
  chipText: { color: Colors.primaryText, fontSize: FontSize.small },
  chipTextActive: { color: Colors.brandPrimary, fontWeight: "600" },
  totalLabel: { fontSize: FontSize.body, color: Colors.primaryText, fontWeight: FontWeight.semibold },
  totalSubLabel: { fontSize: FontSize.small, color: Colors.secondaryText, marginTop: 2 },
  totalValue: { fontSize: FontSize.h2, color: Colors.primaryText, fontWeight: FontWeight.semibold },
  listCard: {
    marginHorizontal: Spacing.md, marginTop: Spacing.md,
    backgroundColor: Colors.surface, borderRadius: Radius.xxl,
    borderWidth: 1, borderColor: Colors.borders, overflow: "hidden",
  },
  empty: { padding: Spacing.xl, alignItems: "center" },
  emptyText: { color: Colors.secondaryText },
  propTag: {
    paddingHorizontal: Spacing.md, paddingTop: Spacing.sm,
    backgroundColor: Colors.background,
  },
  propTagText: {
    fontSize: FontSize.tiny, color: Colors.secondaryText,
    letterSpacing: 1.5, textTransform: "uppercase", fontWeight: "600",
  },
});
