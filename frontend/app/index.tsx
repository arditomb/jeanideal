import React, { useCallback, useEffect, useState } from "react";
// eslint-disable-next-line
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, RefreshControl,
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect, useRouter } from "expo-router";
import { ChevronLeft, ChevronRight, AlertCircle, Clock, CheckCircle2 } from "lucide-react-native";
import { Colors, Radius, Spacing, FontSize, FontWeight, SoftPalette } from "../src/theme";
import { ScreenHeader, Card } from "../src/components/UI";
import { DonutChart } from "../src/components/DonutChart";
import { StatusChip } from "../src/components/StatusChip";
import { BottomNav } from "../src/components/BottomNav";
import { api } from "../src/api";
import { fmtBRL, fmtDate, monthLabel } from "../src/format";
import { requestNotifPermission, scheduleExpenseNotifications } from "../src/notifications";

export default function Dashboard() {
  const router = useRouter();
  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const d = await api.stats.summary(month, year);
      setData(d);
    } catch (e: any) {
      console.warn("Stats error", e?.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [month, year]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  useEffect(() => {
    (async () => {
      const ok = await requestNotifPermission();
      if (!ok) return;
      try {
        const all = await api.expenses.list({});
        await scheduleExpenseNotifications(all);
      } catch {}
    })();
  }, []);

  const changeMonth = (delta: number) => {
    let m = month + delta;
    let y = year;
    if (m < 1) { m = 12; y -= 1; }
    if (m > 12) { m = 1; y += 1; }
    setMonth(m); setYear(y);
  };

  const donutSlices = (data?.by_property || []).map((p: any, i: number) => ({
    label: p.name,
    value: p.amount,
    color: SoftPalette[i % SoftPalette.length],
  }));

  return (
    <View style={styles.container}>
      <SafeAreaView edges={["top"]} style={{ flex: 1 }}>
        <ScrollView
          contentContainerStyle={styles.scroll}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} />}
        >
          <ScreenHeader subtitle="Visão geral" title="Meus Imóveis" />

          {/* Month selector */}
          <View style={styles.monthRow}>
            <TouchableOpacity testID="prev-month" onPress={() => changeMonth(-1)} style={styles.monthBtn}>
              <ChevronLeft size={20} color={Colors.primaryText} />
            </TouchableOpacity>
            <Text style={styles.monthText}>{monthLabel(month)} {year}</Text>
            <TouchableOpacity testID="next-month" onPress={() => changeMonth(1)} style={styles.monthBtn}>
              <ChevronRight size={20} color={Colors.primaryText} />
            </TouchableOpacity>
          </View>

          {loading ? (
            <ActivityIndicator color={Colors.brandPrimary} style={{ marginTop: 40 }} />
          ) : (
            <>
              {/* Total card */}
              <Card style={styles.totalCard}>
                <Text style={styles.totalLabel}>Total do mês</Text>
                <Text testID="total-amount" style={styles.totalValue}>{fmtBRL(data?.total || 0)}</Text>
                <Text style={styles.totalSub}>{data?.count || 0} despesa(s)</Text>
              </Card>

              {/* Status summary */}
              <View style={styles.statusRow}>
                <StatusBox
                  icon={CheckCircle2}
                  label="Pago"
                  value={data?.pago || 0}
                  bg={Colors.brandGreenSoft}
                  color="#5C8B73"
                  testID="stat-pago"
                />
                <StatusBox
                  icon={Clock}
                  label="Pendente"
                  value={data?.pendente || 0}
                  bg={Colors.brandPrimarySoft}
                  color={Colors.brandPrimary}
                  testID="stat-pendente"
                />
                <StatusBox
                  icon={AlertCircle}
                  label="Atrasado"
                  value={data?.atrasado || 0}
                  bg={Colors.brandRedSoft}
                  color="#C4807F"
                  testID="stat-atrasado"
                />
              </View>

              {/* Donut chart by property */}
              <Card style={{ marginTop: Spacing.md }}>
                <Text style={styles.cardTitle}>Gastos por imóvel</Text>
                {donutSlices.length === 0 ? (
                  <View style={styles.emptyDonut}>
                    <Text style={styles.emptyText}>Sem despesas neste mês</Text>
                  </View>
                ) : (
                  <View style={{ alignItems: "center", marginTop: Spacing.md }}>
                    <DonutChart data={donutSlices} centerLabel="Total" />
                    <View style={{ width: "100%", marginTop: Spacing.lg, gap: 10 }}>
                      {donutSlices.map((s: any, i: number) => (
                        <View key={i} style={styles.legendRow}>
                          <View style={[styles.legendDot, { backgroundColor: s.color }]} />
                          <Text style={styles.legendLabel}>{s.label}</Text>
                          <Text style={styles.legendValue}>{fmtBRL(s.value)}</Text>
                        </View>
                      ))}
                    </View>
                  </View>
                )}
              </Card>

              {/* Upcoming */}
              <Card style={{ marginTop: Spacing.md }}>
                <Text style={styles.cardTitle}>Próximos vencimentos</Text>
                {(data?.upcoming || []).length === 0 ? (
                  <Text style={[styles.emptyText, { marginTop: 12 }]}>Nenhum vencimento próximo</Text>
                ) : (
                  <View style={{ marginTop: Spacing.sm }}>
                    {(data.upcoming || []).slice(0, 8).map((u: any) => (
                      <TouchableOpacity
                        key={u.id}
                        testID={`upcoming-${u.id}`}
                        onPress={() => router.push(`/expense/${u.id}`)}
                        style={styles.upcomingRow}
                      >
                        <View style={{ flex: 1 }}>
                          <Text style={styles.upcomingTitle}>{u.title || u.category_name}</Text>
                          <Text style={styles.upcomingSub}>
                            {u.property_name} • {fmtDate(u.due_date)}
                            {u.days_until_due !== undefined && u.days_until_due >= 0 && u.status !== "pago"
                              ? ` • em ${u.days_until_due}d`
                              : u.days_until_due < 0 && u.status !== "pago"
                              ? ` • ${Math.abs(u.days_until_due)}d atrasado`
                              : ""}
                          </Text>
                        </View>
                        <View style={{ alignItems: "flex-end", gap: 4 }}>
                          <Text style={styles.upcomingAmount}>{fmtBRL(u.amount)}</Text>
                          <StatusChip status={u.status} />
                        </View>
                      </TouchableOpacity>
                    ))}
                  </View>
                )}
              </Card>

              <View style={{ height: 120 }} />
            </>
          )}
        </ScrollView>
      </SafeAreaView>
      <BottomNav />
    </View>
  );
}

function StatusBox({
  icon: Icon, label, value, bg, color, testID,
}: any) {
  return (
    <View testID={testID} style={[styles.statBox, { backgroundColor: bg }]}>
      <Icon size={16} color={color} strokeWidth={2.2} />
      <Text style={[styles.statLabel, { color }]}>{label}</Text>
      <Text style={[styles.statValue, { color }]}>{fmtBRL(value)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  scroll: { paddingBottom: 100, paddingHorizontal: Spacing.md },
  monthRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: Spacing.md,
    paddingHorizontal: Spacing.sm,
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
  totalCard: { alignItems: "flex-start" },
  totalLabel: {
    fontSize: FontSize.tiny, color: Colors.secondaryText,
    letterSpacing: 2, textTransform: "uppercase", marginBottom: 4,
  },
  totalValue: {
    fontSize: FontSize.display, color: Colors.primaryText,
    fontWeight: FontWeight.semibold, letterSpacing: -1,
  },
  totalSub: {
    fontSize: FontSize.small, color: Colors.secondaryText, marginTop: 4,
  },
  statusRow: {
    flexDirection: "row",
    gap: Spacing.sm,
    marginTop: Spacing.md,
  },
  statBox: {
    flex: 1,
    padding: Spacing.md,
    borderRadius: Radius.lg,
    gap: 4,
  },
  statLabel: {
    fontSize: FontSize.tiny, fontWeight: FontWeight.semibold,
    letterSpacing: 0.5, textTransform: "uppercase",
  },
  statValue: {
    fontSize: FontSize.body, fontWeight: FontWeight.semibold,
  },
  cardTitle: {
    fontSize: FontSize.h3, color: Colors.primaryText,
    fontWeight: FontWeight.semibold,
  },
  emptyDonut: { alignItems: "center", paddingVertical: 40 },
  emptyText: {
    color: Colors.secondaryText, fontSize: FontSize.small, textAlign: "center",
  },
  legendRow: { flexDirection: "row", alignItems: "center" },
  legendDot: { width: 10, height: 10, borderRadius: 5, marginRight: 10 },
  legendLabel: { flex: 1, color: Colors.primaryText, fontSize: FontSize.body },
  legendValue: { color: Colors.primaryText, fontSize: FontSize.body, fontWeight: FontWeight.semibold },
  upcomingRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borders,
    gap: Spacing.md,
  },
  upcomingTitle: {
    fontSize: FontSize.body, color: Colors.primaryText, fontWeight: FontWeight.semibold,
  },
  upcomingSub: { fontSize: FontSize.small, color: Colors.secondaryText, marginTop: 2 },
  upcomingAmount: {
    fontSize: FontSize.body, color: Colors.primaryText, fontWeight: FontWeight.semibold,
  },
});
