import React, { useCallback, useState } from "react";
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, RefreshControl,
  Alert, TextInput, Modal, KeyboardAvoidingView, Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect } from "expo-router";
import { Plus, X } from "lucide-react-native";
import { Colors, Radius, Spacing, FontSize, FontWeight } from "../../src/theme";
import { ScreenHeader } from "../../src/components/UI";
import { PropertyCard } from "../../src/components/PropertyCard";
import { BottomNav } from "../../src/components/BottomNav";
import { api, type Property, type Expense } from "../../src/api";

export default function PropertiesList() {
  const [properties, setProperties] = useState<Property[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [showAdd, setShowAdd] = useState(false);
  const [newName, setNewName] = useState("");

  const now = new Date();
  const m = now.getMonth() + 1;
  const y = now.getFullYear();

  const load = useCallback(async () => {
    try {
      const [props, allExp] = await Promise.all([
        api.properties.list(),
        api.expenses.list({ month: m, year: y }),
      ]);
      setProperties(props);
      setExpenses(allExp);
    } catch (e: any) {
      console.warn(e?.message);
    } finally {
      setRefreshing(false);
    }
  }, [m, y]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const submitAdd = async () => {
    if (!newName.trim()) return;
    try {
      await api.properties.create({ name: newName.trim() });
      setNewName("");
      setShowAdd(false);
      load();
    } catch (e: any) {
      Alert.alert("Erro", e?.message || "Falha ao adicionar");
    }
  };

  const getStats = (id: string) => {
    const ex = expenses.filter((e) => e.property_id === id);
    const total = ex.reduce((s, e) => s + e.amount, 0);
    const paid = ex.filter((e) => e.status === "pago").length;
    return { total, paid, count: ex.length };
  };

  return (
    <View style={styles.container}>
      <SafeAreaView edges={["top"]} style={{ flex: 1 }}>
        <ScrollView
          contentContainerStyle={styles.scroll}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} />}
        >
          <ScreenHeader subtitle="Lista de imóveis" title="Imóveis" />

          <View style={{ paddingHorizontal: Spacing.md }}>
            {properties.map((p) => {
              const s = getStats(p.id);
              return (
                <PropertyCard
                  key={p.id}
                  property={p}
                  monthTotal={s.total}
                  paidCount={s.paid}
                  totalCount={s.count}
                />
              );
            })}

            <TouchableOpacity
              testID="add-property-btn"
              onPress={() => setShowAdd(true)}
              activeOpacity={0.8}
              style={styles.addCard}
            >
              <View style={styles.addIcon}>
                <Plus size={28} color={Colors.brandPrimary} strokeWidth={2.2} />
              </View>
              <Text style={styles.addText}>Adicionar imóvel</Text>
            </TouchableOpacity>
          </View>

          <View style={{ height: 120 }} />
        </ScrollView>
      </SafeAreaView>

      <Modal visible={showAdd} transparent animationType="fade" onRequestClose={() => setShowAdd(false)}>
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={styles.modalBackdrop}
        >
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Novo imóvel</Text>
              <TouchableOpacity onPress={() => setShowAdd(false)} testID="close-add-property">
                <X size={22} color={Colors.primaryText} />
              </TouchableOpacity>
            </View>
            <Text style={styles.modalLabel}>Nome do imóvel</Text>
            <TextInput
              testID="new-property-name"
              value={newName}
              onChangeText={setNewName}
              placeholder="Ex.: Casa de Campo"
              style={styles.input}
              placeholderTextColor={Colors.secondaryText}
              autoFocus
            />
            <TouchableOpacity
              testID="submit-new-property"
              onPress={submitAdd}
              style={[styles.submitBtn, !newName.trim() && { opacity: 0.5 }]}
              disabled={!newName.trim()}
            >
              <Text style={styles.submitText}>Adicionar</Text>
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      <BottomNav />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  scroll: { paddingBottom: 100 },
  addCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.xxl,
    borderWidth: 1.5,
    borderColor: Colors.borders,
    borderStyle: "dashed",
    paddingVertical: Spacing.xl,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: Spacing.md,
  },
  addIcon: {
    width: 52, height: 52, borderRadius: 26,
    backgroundColor: Colors.brandPrimarySoft,
    alignItems: "center", justifyContent: "center",
    marginBottom: Spacing.sm,
  },
  addText: { color: Colors.primaryText, fontSize: FontSize.body, fontWeight: FontWeight.semibold },
  modalBackdrop: {
    flex: 1, backgroundColor: "rgba(0,0,0,0.4)",
    justifyContent: "center", alignItems: "center", padding: Spacing.lg,
  },
  modalCard: {
    backgroundColor: Colors.surface, borderRadius: Radius.xxl,
    padding: Spacing.lg, width: "100%", maxWidth: 420,
  },
  modalHeader: {
    flexDirection: "row", justifyContent: "space-between", alignItems: "center",
    marginBottom: Spacing.lg,
  },
  modalTitle: {
    fontSize: FontSize.h2, fontWeight: FontWeight.semibold, color: Colors.primaryText,
  },
  modalLabel: {
    fontSize: FontSize.tiny, color: Colors.secondaryText,
    letterSpacing: 1.5, textTransform: "uppercase", marginBottom: Spacing.sm,
  },
  input: {
    borderWidth: 1, borderColor: Colors.borders, borderRadius: Radius.md,
    padding: Spacing.md, fontSize: FontSize.body, color: Colors.primaryText,
    backgroundColor: Colors.background,
  },
  submitBtn: {
    marginTop: Spacing.lg, backgroundColor: Colors.brandPrimary,
    paddingVertical: 14, borderRadius: Radius.md, alignItems: "center",
  },
  submitText: {
    color: Colors.surface, fontSize: FontSize.body, fontWeight: FontWeight.semibold,
  },
});
