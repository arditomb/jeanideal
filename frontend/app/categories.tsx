import React, { useCallback, useState } from "react";
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, RefreshControl,
  Modal, TextInput, KeyboardAvoidingView, Platform, Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect } from "expo-router";
import {
  Droplet, Lightbulb, Wifi, Flame, Landmark, Heart, GraduationCap,
  Phone, Building, Tag, Plus, X, Trash2,
} from "lucide-react-native";
import { Colors, Radius, Spacing, FontSize, FontWeight, SoftPalette } from "../src/theme";
import { ScreenHeader } from "../src/components/UI";
import { BottomNav } from "../src/components/BottomNav";
import { api, type Category } from "../src/api";

const iconMap: Record<string, any> = {
  Droplet, Lightbulb, Wifi, Flame, Landmark, Heart, GraduationCap, Phone, Building, Tag,
};

export default function Categories() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [showAdd, setShowAdd] = useState(false);
  const [newName, setNewName] = useState("");
  const [newColor, setNewColor] = useState(SoftPalette[0]);

  const load = useCallback(async () => {
    try {
      const cats = await api.categories.list();
      setCategories(cats);
    } finally {
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const submitAdd = async () => {
    if (!newName.trim()) return;
    try {
      await api.categories.create({ name: newName.trim(), color: newColor, icon: "Tag" });
      setNewName("");
      setNewColor(SoftPalette[0]);
      setShowAdd(false);
      load();
    } catch (e: any) {
      Alert.alert("Erro", e?.message || "Falha ao criar");
    }
  };

  const remove = (c: Category) => {
    if (c.is_default) {
      Alert.alert("Categoria padrão", "Não é possível excluir categorias padrão.");
      return;
    }
    Alert.alert("Excluir categoria", `Excluir "${c.name}"?`, [
      { text: "Cancelar", style: "cancel" },
      {
        text: "Excluir", style: "destructive", onPress: async () => {
          await api.categories.remove(c.id);
          load();
        },
      },
    ]);
  };

  return (
    <View style={styles.container}>
      <SafeAreaView edges={["top"]} style={{ flex: 1 }}>
        <ScrollView
          contentContainerStyle={styles.scroll}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} />}
        >
          <ScreenHeader
            subtitle="Personalize"
            title="Categorias"
            right={
              <TouchableOpacity
                testID="add-category-btn"
                onPress={() => setShowAdd(true)}
                style={styles.addBtn}
              >
                <Plus size={18} color={Colors.surface} />
              </TouchableOpacity>
            }
          />

          <View style={{ paddingHorizontal: Spacing.md }}>
            {categories.map((c) => {
              const Icon = iconMap[c.icon] || Tag;
              return (
                <View key={c.id} testID={`category-row-${c.key}`} style={styles.row}>
                  <View style={[styles.iconWrap, { backgroundColor: c.color + "1A" }]}>
                    <Icon size={20} color={c.color} strokeWidth={2} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.rowTitle}>{c.name}</Text>
                    <Text style={styles.rowSub}>{c.is_default ? "Padrão" : "Personalizada"}</Text>
                  </View>
                  {!c.is_default && (
                    <TouchableOpacity
                      testID={`delete-cat-${c.key}`}
                      onPress={() => remove(c)}
                      hitSlop={10}
                    >
                      <Trash2 size={18} color="#C4807F" />
                    </TouchableOpacity>
                  )}
                </View>
              );
            })}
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
              <Text style={styles.modalTitle}>Nova categoria</Text>
              <TouchableOpacity testID="close-add-cat" onPress={() => setShowAdd(false)}>
                <X size={22} color={Colors.primaryText} />
              </TouchableOpacity>
            </View>
            <Text style={styles.label}>Nome</Text>
            <TextInput
              testID="new-cat-name"
              value={newName}
              onChangeText={setNewName}
              placeholder="Ex.: Jardinagem"
              placeholderTextColor={Colors.secondaryText}
              style={styles.input}
              autoFocus
            />
            <Text style={styles.label}>Cor</Text>
            <View style={styles.colorRow}>
              {SoftPalette.map((c) => (
                <TouchableOpacity
                  key={c}
                  testID={`color-${c}`}
                  onPress={() => setNewColor(c)}
                  style={[
                    styles.colorSwatch,
                    { backgroundColor: c },
                    newColor === c && styles.colorSwatchActive,
                  ]}
                />
              ))}
            </View>
            <TouchableOpacity
              testID="submit-new-cat"
              onPress={submitAdd}
              style={[styles.submitBtn, !newName.trim() && { opacity: 0.5 }]}
              disabled={!newName.trim()}
            >
              <Text style={styles.submitText}>Criar categoria</Text>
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
  addBtn: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: Colors.brandPrimary,
    alignItems: "center", justifyContent: "center",
  },
  row: {
    flexDirection: "row", alignItems: "center", gap: Spacing.md,
    backgroundColor: Colors.surface, padding: Spacing.md,
    borderRadius: Radius.lg, borderWidth: 1, borderColor: Colors.borders,
    marginBottom: 8,
  },
  iconWrap: {
    width: 44, height: 44, borderRadius: Radius.md,
    alignItems: "center", justifyContent: "center",
  },
  rowTitle: { fontSize: FontSize.body, color: Colors.primaryText, fontWeight: FontWeight.semibold },
  rowSub: { fontSize: FontSize.small, color: Colors.secondaryText, marginTop: 2 },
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
  modalTitle: { fontSize: FontSize.h2, fontWeight: FontWeight.semibold, color: Colors.primaryText },
  label: {
    fontSize: FontSize.tiny, color: Colors.secondaryText,
    letterSpacing: 1.5, textTransform: "uppercase",
    marginBottom: Spacing.sm, marginTop: Spacing.sm,
  },
  input: {
    backgroundColor: Colors.background, borderRadius: Radius.md,
    borderWidth: 1, borderColor: Colors.borders,
    padding: Spacing.md, fontSize: FontSize.body, color: Colors.primaryText,
  },
  colorRow: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  colorSwatch: { width: 36, height: 36, borderRadius: 18 },
  colorSwatchActive: { borderWidth: 3, borderColor: Colors.primaryText },
  submitBtn: {
    marginTop: Spacing.lg, backgroundColor: Colors.brandPrimary,
    paddingVertical: 14, borderRadius: Radius.md, alignItems: "center",
  },
  submitText: { color: Colors.surface, fontSize: FontSize.body, fontWeight: FontWeight.semibold },
});
