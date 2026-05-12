import React, { useCallback, useState } from "react";
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, RefreshControl,
  ActivityIndicator, Alert, Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Image } from "expo-image";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import {
  ChevronLeft, ChevronRight, ArrowLeft, FileText, Trash2, Download,
} from "lucide-react-native";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import { Colors, Radius, Spacing, FontSize, FontWeight } from "../../src/theme";
import { ExpenseItem } from "../../src/components/ExpenseItem";
import { BottomNav } from "../../src/components/BottomNav";
import { api, type Property, type Expense, type Category } from "../../src/api";
import { fmtBRL, fmtDate, monthLabel } from "../../src/format";

export default function PropertyDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [property, setProperty] = useState<Property | null>(null);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [tab, setTab] = useState<"particular" | "flutuante">("particular");
  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const [props, cats, exp] = await Promise.all([
        api.properties.list(),
        api.categories.list(),
        api.expenses.list({ property_id: id, month, year }),
      ]);
      setProperty(props.find((p: Property) => p.id === id) || null);
      setCategories(cats);
      setExpenses(exp);
    } catch (e: any) {
      console.warn(e?.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [id, month, year]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const changeMonth = (delta: number) => {
    let m = month + delta;
    let y = year;
    if (m < 1) { m = 12; y -= 1; }
    if (m > 12) { m = 1; y += 1; }
    setMonth(m); setYear(y);
  };

  const filtered = expenses.filter((e) => e.type === tab);
  const total = filtered.reduce((s, e) => s + e.amount, 0);
  const catMap = Object.fromEntries(categories.map((c) => [c.key, c]));

  const onPay = async (expId: string) => {
    try {
      await api.expenses.pay(expId);
      load();
    } catch (e: any) {
      Alert.alert("Erro", e?.message || "Falha ao marcar como pago");
    }
  };

  const exportCsv = async () => {
    try {
      const r = await api.expenses.exportCsv({ property_id: id, month, year });
      if (!r.csv) {
        Alert.alert("Sem dados", "Não há despesas neste período.");
        return;
      }
      if (Platform.OS === "web") {
        const blob = new Blob([r.csv], { type: "text/csv;charset=utf-8" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `${property?.name}_${month}_${year}.csv`;
        a.click();
        URL.revokeObjectURL(url);
      } else {
        const FileSystem = await import("expo-file-system");
        const fileUri = (FileSystem as any).documentDirectory + `${property?.name}_${month}_${year}.csv`;
        await (FileSystem as any).writeAsStringAsync(fileUri, r.csv, { encoding: "utf8" });
        await Sharing.shareAsync(fileUri, { mimeType: "text/csv" });
      }
    } catch (e: any) {
      Alert.alert("Erro ao exportar", e?.message || "");
    }
  };

  const exportPdf = async () => {
    if (filtered.length === 0) {
      Alert.alert("Sem dados", "Não há despesas neste período.");
      return;
    }
    const rows = filtered.map((e) => `
      <tr>
        <td>${catMap[e.category_key]?.name || e.category_key}</td>
        <td>${e.title || ""}</td>
        <td>${fmtDate(e.due_date)}</td>
        <td style="text-align:right">${fmtBRL(e.amount)}</td>
        <td>${e.status}</td>
      </tr>`).join("");
    const html = `
      <html><head><meta charset="utf-8"/><style>
        body { font-family: -apple-system, sans-serif; padding: 24px; color: #1F2933; }
        h1 { font-size: 20px; margin: 0 0 6px; }
        h2 { font-size: 13px; color: #6B7785; margin: 0 0 20px; font-weight: 500; }
        table { width: 100%; border-collapse: collapse; }
        th, td { padding: 10px; border-bottom: 1px solid #E6EAEF; font-size: 12px; text-align: left; }
        th { background: #F7F9FB; text-transform: uppercase; font-size: 10px; letter-spacing: 1px; color: #6B7785; }
        .total { margin-top: 20px; font-size: 16px; font-weight: 600; text-align: right; }
      </style></head><body>
        <h1>${property?.name || ""} — ${monthLabel(month)} ${year}</h1>
        <h2>Tipo: ${tab === "particular" ? "Particulares" : "Flutuantes (Recorrentes)"}</h2>
        <table>
          <thead><tr>
            <th>Categoria</th><th>Título</th><th>Vencimento</th>
            <th style="text-align:right">Valor</th><th>Status</th>
          </tr></thead>
          <tbody>${rows}</tbody>
        </table>
        <div class="total">Total: ${fmtBRL(total)}</div>
      </body></html>`;
    try {
      const { uri } = await Print.printToFileAsync({ html });
      await Sharing.shareAsync(uri, { mimeType: "application/pdf" });
    } catch (e: any) {
      Alert.alert("Erro PDF", e?.message || "");
    }
  };

  if (loading) {
    return (
      <View style={[styles.container, { justifyContent: "center" }]}>
        <ActivityIndicator color={Colors.brandPrimary} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <SafeAreaView edges={["top"]} style={{ flex: 1 }}>
        <ScrollView
          contentContainerStyle={styles.scroll}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} />}
        >
          {/* Header with image */}
          <View style={styles.heroWrap}>
            {property?.image_url ? (
              <Image source={{ uri: property.image_url }} style={styles.hero} contentFit="cover" />
            ) : <View style={[styles.hero, { backgroundColor: Colors.brandPrimarySoft }]} />}
            <View style={styles.heroOverlay} />
            <SafeAreaView edges={["top"]} style={styles.heroTop}>
              <TouchableOpacity
                testID="back-btn"
                onPress={() => router.back()}
                style={styles.backBtn}
              >
                <ArrowLeft size={22} color={Colors.surface} />
              </TouchableOpacity>
            </SafeAreaView>
            <View style={styles.heroContent}>
              <Text style={styles.heroLabel}>Imóvel</Text>
              <Text style={styles.heroTitle}>{property?.name}</Text>
            </View>
          </View>

          {/* Month selector */}
          <View style={styles.monthRow}>
            <TouchableOpacity testID="prev-month-detail" onPress={() => changeMonth(-1)} style={styles.monthBtn}>
              <ChevronLeft size={20} color={Colors.primaryText} />
            </TouchableOpacity>
            <Text style={styles.monthText}>{monthLabel(month)} {year}</Text>
            <TouchableOpacity testID="next-month-detail" onPress={() => changeMonth(1)} style={styles.monthBtn}>
              <ChevronRight size={20} color={Colors.primaryText} />
            </TouchableOpacity>
          </View>

          {/* Tabs */}
          <View style={styles.tabsBar}>
            <TouchableOpacity
              testID="tab-particulares"
              onPress={() => setTab("particular")}
              style={[styles.tabItem, tab === "particular" && styles.tabActive]}
            >
              <Text style={[styles.tabText, tab === "particular" && styles.tabTextActive]}>Particulares</Text>
            </TouchableOpacity>
            <TouchableOpacity
              testID="tab-flutuantes"
              onPress={() => setTab("flutuante")}
              style={[styles.tabItem, tab === "flutuante" && styles.tabActive]}
            >
              <Text style={[styles.tabText, tab === "flutuante" && styles.tabTextActive]}>Flutuantes</Text>
            </TouchableOpacity>
          </View>

          {/* Total */}
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Total</Text>
            <Text testID="property-total" style={styles.totalValue}>{fmtBRL(total)}</Text>
          </View>

          {/* List */}
          <View style={styles.listCard}>
            {filtered.length === 0 ? (
              <View style={styles.empty}>
                <Text style={styles.emptyText}>Nenhuma despesa neste mês</Text>
                <TouchableOpacity
                  testID="empty-add-btn"
                  onPress={() => router.push({ pathname: "/expense/new", params: { property_id: id, type: tab } } as any)}
                  style={styles.emptyBtn}
                >
                  <Text style={styles.emptyBtnText}>Adicionar despesa</Text>
                </TouchableOpacity>
              </View>
            ) : (
              filtered.map((e) => (
                <ExpenseItem
                  key={e.id}
                  expense={e}
                  category={catMap[e.category_key]}
                  onPress={() => router.push(`/expense/${e.id}`)}
                  onPay={() => onPay(e.id)}
                />
              ))
            )}
          </View>

          {/* Export */}
          <View style={styles.exportRow}>
            <TouchableOpacity testID="export-pdf-button" onPress={exportPdf} style={styles.exportBtn}>
              <FileText size={18} color={Colors.brandPrimary} />
              <Text style={styles.exportText}>Exportar PDF</Text>
            </TouchableOpacity>
            <TouchableOpacity testID="export-csv-button" onPress={exportCsv} style={styles.exportBtn}>
              <Download size={18} color={Colors.brandPrimary} />
              <Text style={styles.exportText}>Exportar CSV</Text>
            </TouchableOpacity>
          </View>

          {!property?.image_url || true ? (
            <TouchableOpacity
              testID="delete-property-btn"
              onPress={() => {
                Alert.alert("Excluir imóvel", "Esta ação remove o imóvel e todas as despesas vinculadas. Continuar?", [
                  { text: "Cancelar", style: "cancel" },
                  {
                    text: "Excluir", style: "destructive", onPress: async () => {
                      await api.properties.remove(id);
                      router.back();
                    },
                  },
                ]);
              }}
              style={styles.deleteBtn}
            >
              <Trash2 size={16} color="#C4807F" />
              <Text style={styles.deleteText}>Excluir imóvel</Text>
            </TouchableOpacity>
          ) : null}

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
  heroWrap: { height: 200, position: "relative" },
  hero: { width: "100%", height: "100%" },
  heroOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: "rgba(0,0,0,0.3)" },
  heroTop: {
    position: "absolute", top: 0, left: 0, right: 0,
    paddingHorizontal: Spacing.md, paddingTop: Spacing.sm,
  },
  backBtn: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.2)",
    borderWidth: 1, borderColor: "rgba(255,255,255,0.3)",
    alignItems: "center", justifyContent: "center",
  },
  heroContent: { position: "absolute", left: Spacing.lg, bottom: Spacing.lg, right: Spacing.lg },
  heroLabel: {
    fontSize: FontSize.tiny, color: "rgba(255,255,255,0.8)",
    letterSpacing: 2, textTransform: "uppercase", marginBottom: 4,
  },
  heroTitle: {
    fontSize: FontSize.h1, color: Colors.surface, fontWeight: FontWeight.semibold,
    letterSpacing: -0.5,
  },
  monthRow: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingHorizontal: Spacing.lg, paddingVertical: Spacing.md,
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
  tabsBar: {
    flexDirection: "row", marginHorizontal: Spacing.md,
    backgroundColor: Colors.borders, borderRadius: Radius.pill, padding: 4,
  },
  tabItem: {
    flex: 1, paddingVertical: 8, alignItems: "center", borderRadius: Radius.pill,
  },
  tabActive: { backgroundColor: Colors.surface },
  tabText: { fontSize: FontSize.small, color: Colors.secondaryText, fontWeight: FontWeight.medium },
  tabTextActive: { color: Colors.primaryText, fontWeight: FontWeight.semibold },
  totalRow: {
    flexDirection: "row", justifyContent: "space-between", alignItems: "center",
    paddingHorizontal: Spacing.lg, paddingVertical: Spacing.md,
  },
  totalLabel: {
    fontSize: FontSize.tiny, color: Colors.secondaryText,
    letterSpacing: 1.5, textTransform: "uppercase",
  },
  totalValue: { fontSize: FontSize.h2, color: Colors.primaryText, fontWeight: FontWeight.semibold },
  listCard: {
    marginHorizontal: Spacing.md,
    backgroundColor: Colors.surface,
    borderRadius: Radius.xxl,
    borderWidth: 1, borderColor: Colors.borders,
    overflow: "hidden",
  },
  empty: { padding: Spacing.xl, alignItems: "center" },
  emptyText: { color: Colors.secondaryText, marginBottom: Spacing.md },
  emptyBtn: {
    paddingHorizontal: Spacing.lg, paddingVertical: 10,
    backgroundColor: Colors.brandPrimarySoft, borderRadius: Radius.pill,
  },
  emptyBtnText: { color: Colors.brandPrimary, fontWeight: FontWeight.semibold },
  exportRow: {
    flexDirection: "row", gap: Spacing.sm, marginTop: Spacing.md,
    paddingHorizontal: Spacing.md,
  },
  exportBtn: {
    flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center",
    gap: Spacing.sm, paddingVertical: 12, borderRadius: Radius.md,
    borderWidth: 1, borderColor: Colors.borders, backgroundColor: Colors.surface,
  },
  exportText: { color: Colors.brandPrimary, fontWeight: FontWeight.semibold },
  deleteBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center",
    gap: 6, marginTop: Spacing.lg, paddingVertical: 10,
  },
  deleteText: { color: "#C4807F", fontSize: FontSize.small, fontWeight: FontWeight.medium },
});
