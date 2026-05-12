import React, { useCallback, useEffect, useState } from "react";
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput,
  KeyboardAvoidingView, Platform, Alert, Image,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { ArrowLeft, Calendar, Camera, X, Repeat, Trash2 } from "lucide-react-native";
import * as ImagePicker from "expo-image-picker";
import { Colors, Radius, Spacing, FontSize, FontWeight } from "../../src/theme";
import { api, type Property, type Category } from "../../src/api";
import { fmtDate, todayIso } from "../../src/format";

export default function ExpenseForm() {
  const params = useLocalSearchParams<{ id?: string; property_id?: string; type?: string }>();
  const router = useRouter();
  const isEdit = params.id && params.id !== "new";

  const [properties, setProperties] = useState<Property[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [propertyId, setPropertyId] = useState<string>(params.property_id || "");
  const [categoryKey, setCategoryKey] = useState<string>("");
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [dueDate, setDueDate] = useState(todayIso());
  const [status, setStatus] = useState<"pago" | "pendente" | "atrasado">("pendente");
  const [type, setType] = useState<"particular" | "flutuante">((params.type as any) || "particular");
  const [isRecurring, setIsRecurring] = useState(false);
  const [notes, setNotes] = useState("");
  const [attachment, setAttachment] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    (async () => {
      const [props, cats] = await Promise.all([api.properties.list(), api.categories.list()]);
      setProperties(props);
      setCategories(cats);
      if (!propertyId && props[0]) setPropertyId(props[0].id);
      if (!categoryKey && cats[0]) setCategoryKey(cats[0].key);
      if (isEdit) {
        const e: any = await api.expenses.get(params.id!);
        setPropertyId(e.property_id);
        setCategoryKey(e.category_key);
        setTitle(e.title || "");
        setAmount(String(e.amount));
        setDueDate(e.due_date);
        setStatus(e.status);
        setType(e.type);
        setIsRecurring(e.is_recurring);
        setNotes(e.notes || "");
        setAttachment(e.attachment || null);
      }
    })();
  }, []);

  const pickImage = async () => {
    const { status: perm } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (perm !== "granted") {
      Alert.alert("Permissão", "Precisamos do acesso à galeria.");
      return;
    }
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: "images" as any,
      base64: true,
      quality: 0.6,
    });
    if (!res.canceled && res.assets[0]) {
      const a = res.assets[0];
      setAttachment(`data:${a.mimeType || "image/jpeg"};base64,${a.base64}`);
    }
  };

  const takePhoto = async () => {
    const { status: perm } = await ImagePicker.requestCameraPermissionsAsync();
    if (perm !== "granted") {
      Alert.alert("Permissão", "Precisamos do acesso à câmera.");
      return;
    }
    const res = await ImagePicker.launchCameraAsync({
      base64: true,
      quality: 0.6,
    });
    if (!res.canceled && res.assets[0]) {
      const a = res.assets[0];
      setAttachment(`data:${a.mimeType || "image/jpeg"};base64,${a.base64}`);
    }
  };

  const save = async () => {
    if (!propertyId || !categoryKey || !amount || !dueDate) {
      Alert.alert("Atenção", "Preencha imóvel, categoria, valor e vencimento.");
      return;
    }
    const amt = parseFloat(amount.replace(",", "."));
    if (isNaN(amt) || amt <= 0) {
      Alert.alert("Atenção", "Valor inválido.");
      return;
    }
    setSaving(true);
    try {
      const payload = {
        property_id: propertyId,
        category_key: categoryKey,
        title: title || undefined,
        amount: amt,
        due_date: dueDate,
        status,
        type,
        is_recurring: isRecurring,
        notes,
        attachment,
      };
      if (isEdit) {
        await api.expenses.update(params.id!, payload);
      } else {
        await api.expenses.create(payload);
      }
      router.back();
    } catch (e: any) {
      Alert.alert("Erro", e?.message || "Falha ao salvar");
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    Alert.alert("Excluir despesa", "Confirma?", [
      { text: "Cancelar", style: "cancel" },
      {
        text: "Excluir", style: "destructive", onPress: async () => {
          await api.expenses.remove(params.id!);
          router.back();
        },
      },
    ]);
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      style={{ flex: 1, backgroundColor: Colors.background }}
    >
      <SafeAreaView edges={["top"]} style={{ flex: 1 }}>
        <View style={styles.topBar}>
          <TouchableOpacity testID="back-from-expense" onPress={() => router.back()} style={styles.iconBtn}>
            <ArrowLeft size={22} color={Colors.primaryText} />
          </TouchableOpacity>
          <Text style={styles.topTitle}>{isEdit ? "Editar despesa" : "Nova despesa"}</Text>
          <View style={{ width: 40 }} />
        </View>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          {/* Imóvel */}
          <Text style={styles.label}>Imóvel</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingVertical: 4 }}>
            {properties.map((p) => (
              <TouchableOpacity
                key={p.id}
                testID={`select-prop-${p.key}`}
                onPress={() => setPropertyId(p.id)}
                style={[styles.chip, propertyId === p.id && styles.chipActive]}
              >
                <Text style={[styles.chipText, propertyId === p.id && styles.chipTextActive]}>{p.name}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          {/* Categoria */}
          <Text style={styles.label}>Categoria</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingVertical: 4 }}>
            {categories.map((c) => (
              <TouchableOpacity
                key={c.id}
                testID={`select-cat-${c.key}`}
                onPress={() => setCategoryKey(c.key)}
                style={[
                  styles.chip,
                  categoryKey === c.key && { backgroundColor: c.color + "22", borderColor: c.color },
                ]}
              >
                <View style={[styles.catDot, { backgroundColor: c.color }]} />
                <Text style={[styles.chipText, categoryKey === c.key && { color: c.color, fontWeight: "600" }]}>
                  {c.name}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          {/* Título */}
          <Text style={styles.label}>Título (opcional)</Text>
          <TextInput
            testID="input-title"
            value={title}
            onChangeText={setTitle}
            placeholder="Ex.: Conta de luz Janeiro"
            placeholderTextColor={Colors.secondaryText}
            style={styles.input}
          />

          {/* Valor */}
          <Text style={styles.label}>Valor (R$)</Text>
          <TextInput
            testID="input-amount"
            value={amount}
            onChangeText={setAmount}
            placeholder="0,00"
            placeholderTextColor={Colors.secondaryText}
            keyboardType="decimal-pad"
            style={styles.input}
          />

          {/* Vencimento */}
          <Text style={styles.label}>Vencimento</Text>
          <View style={styles.dateRow}>
            <Calendar size={18} color={Colors.secondaryText} />
            <TextInput
              testID="input-due-date"
              value={dueDate}
              onChangeText={setDueDate}
              placeholder="AAAA-MM-DD"
              placeholderTextColor={Colors.secondaryText}
              style={[styles.input, { flex: 1, borderWidth: 0, padding: 0, marginLeft: 8 }]}
            />
            <Text style={{ color: Colors.secondaryText, fontSize: FontSize.small }}>
              {fmtDate(dueDate)}
            </Text>
          </View>

          {/* Tipo */}
          <Text style={styles.label}>Tipo</Text>
          <View style={styles.segment}>
            <TouchableOpacity
              testID="type-particular"
              onPress={() => setType("particular")}
              style={[styles.segItem, type === "particular" && styles.segActive]}
            >
              <Text style={[styles.segText, type === "particular" && styles.segTextActive]}>Particular</Text>
            </TouchableOpacity>
            <TouchableOpacity
              testID="type-flutuante"
              onPress={() => setType("flutuante")}
              style={[styles.segItem, type === "flutuante" && styles.segActive]}
            >
              <Text style={[styles.segText, type === "flutuante" && styles.segTextActive]}>Flutuante</Text>
            </TouchableOpacity>
          </View>

          {/* Recorrente */}
          <TouchableOpacity
            testID="toggle-recurring"
            onPress={() => setIsRecurring(!isRecurring)}
            style={styles.toggleRow}
          >
            <Repeat size={18} color={isRecurring ? Colors.brandPrimary : Colors.secondaryText} />
            <Text style={[styles.toggleLabel, isRecurring && { color: Colors.brandPrimary, fontWeight: "600" }]}>
              Despesa recorrente (mensal)
            </Text>
            <View style={[styles.switch, isRecurring && styles.switchOn]}>
              <View style={[styles.switchDot, isRecurring && styles.switchDotOn]} />
            </View>
          </TouchableOpacity>

          {/* Status */}
          <Text style={styles.label}>Status</Text>
          <View style={styles.segment}>
            {(["pendente", "pago", "atrasado"] as const).map((s) => (
              <TouchableOpacity
                key={s}
                testID={`status-${s}`}
                onPress={() => setStatus(s)}
                style={[styles.segItem, status === s && styles.segActive]}
              >
                <Text style={[styles.segText, status === s && styles.segTextActive]}>
                  {s.charAt(0).toUpperCase() + s.slice(1)}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Observações */}
          <Text style={styles.label}>Observações</Text>
          <TextInput
            testID="input-notes"
            value={notes}
            onChangeText={setNotes}
            placeholder="Anotações"
            placeholderTextColor={Colors.secondaryText}
            style={[styles.input, { height: 80, textAlignVertical: "top" }]}
            multiline
          />

          {/* Comprovante */}
          <Text style={styles.label}>Comprovante</Text>
          {attachment ? (
            <View style={{ marginBottom: Spacing.md }}>
              <Image source={{ uri: attachment }} style={styles.preview} />
              <TouchableOpacity
                testID="remove-attachment"
                onPress={() => setAttachment(null)}
                style={styles.removeAtt}
              >
                <X size={16} color={Colors.surface} />
              </TouchableOpacity>
            </View>
          ) : (
            <View style={styles.attachRow}>
              <TouchableOpacity testID="pick-photo" onPress={pickImage} style={styles.attachBtn}>
                <Camera size={18} color={Colors.brandPrimary} />
                <Text style={styles.attachText}>Galeria</Text>
              </TouchableOpacity>
              <TouchableOpacity testID="take-photo" onPress={takePhoto} style={styles.attachBtn}>
                <Camera size={18} color={Colors.brandPrimary} />
                <Text style={styles.attachText}>Câmera</Text>
              </TouchableOpacity>
            </View>
          )}

          {/* Save */}
          <TouchableOpacity
            testID="save-expense"
            onPress={save}
            disabled={saving}
            style={[styles.saveBtn, saving && { opacity: 0.6 }]}
          >
            <Text style={styles.saveText}>{isEdit ? "Salvar alterações" : "Adicionar despesa"}</Text>
          </TouchableOpacity>

          {isEdit && (
            <TouchableOpacity testID="delete-expense" onPress={remove} style={styles.deleteRow}>
              <Trash2 size={16} color="#C4807F" />
              <Text style={styles.deleteText}>Excluir despesa</Text>
            </TouchableOpacity>
          )}

          <View style={{ height: 40 }} />
        </ScrollView>
      </SafeAreaView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
  },
  iconBtn: {
    width: 40, height: 40, borderRadius: 20,
    alignItems: "center", justifyContent: "center",
    backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.borders,
  },
  topTitle: { fontSize: FontSize.h3, fontWeight: FontWeight.semibold, color: Colors.primaryText },
  scroll: { padding: Spacing.md, paddingBottom: 40 },
  label: {
    fontSize: FontSize.tiny, color: Colors.secondaryText,
    letterSpacing: 1.5, textTransform: "uppercase",
    marginTop: Spacing.md, marginBottom: Spacing.sm,
  },
  chip: {
    flexDirection: "row", alignItems: "center", gap: 6,
    paddingHorizontal: 14, paddingVertical: 8,
    backgroundColor: Colors.surface, borderRadius: Radius.pill,
    borderWidth: 1, borderColor: Colors.borders,
  },
  chipActive: { backgroundColor: Colors.brandPrimarySoft, borderColor: Colors.brandPrimary },
  chipText: { color: Colors.primaryText, fontSize: FontSize.small },
  chipTextActive: { color: Colors.brandPrimary, fontWeight: "600" },
  catDot: { width: 8, height: 8, borderRadius: 4 },
  input: {
    backgroundColor: Colors.surface, borderRadius: Radius.md,
    borderWidth: 1, borderColor: Colors.borders,
    padding: Spacing.md, fontSize: FontSize.body, color: Colors.primaryText,
  },
  dateRow: {
    flexDirection: "row", alignItems: "center",
    backgroundColor: Colors.surface, borderRadius: Radius.md,
    borderWidth: 1, borderColor: Colors.borders,
    paddingHorizontal: Spacing.md, paddingVertical: 12,
  },
  segment: {
    flexDirection: "row", backgroundColor: Colors.borders,
    padding: 4, borderRadius: Radius.pill,
  },
  segItem: {
    flex: 1, paddingVertical: 8, alignItems: "center", borderRadius: Radius.pill,
  },
  segActive: { backgroundColor: Colors.surface },
  segText: { color: Colors.secondaryText, fontSize: FontSize.small },
  segTextActive: { color: Colors.primaryText, fontWeight: "600" },
  toggleRow: {
    flexDirection: "row", alignItems: "center", gap: Spacing.sm,
    paddingVertical: Spacing.md, marginTop: Spacing.sm,
  },
  toggleLabel: { flex: 1, color: Colors.primaryText, fontSize: FontSize.body },
  switch: {
    width: 44, height: 26, borderRadius: 13,
    backgroundColor: Colors.borders, padding: 2, justifyContent: "center",
  },
  switchOn: { backgroundColor: Colors.brandPrimary },
  switchDot: {
    width: 22, height: 22, borderRadius: 11, backgroundColor: Colors.surface,
  },
  switchDotOn: { transform: [{ translateX: 18 }] },
  attachRow: { flexDirection: "row", gap: Spacing.sm },
  attachBtn: {
    flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center",
    gap: 8, paddingVertical: 14, borderRadius: Radius.md,
    backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.borders, borderStyle: "dashed",
  },
  attachText: { color: Colors.brandPrimary, fontWeight: "600" },
  preview: {
    width: "100%", height: 180, borderRadius: Radius.md,
    backgroundColor: Colors.borders,
  },
  removeAtt: {
    position: "absolute", top: 8, right: 8,
    width: 28, height: 28, borderRadius: 14,
    backgroundColor: "rgba(0,0,0,0.6)",
    alignItems: "center", justifyContent: "center",
  },
  saveBtn: {
    marginTop: Spacing.xl, backgroundColor: Colors.brandPrimary,
    paddingVertical: 16, borderRadius: Radius.md, alignItems: "center",
  },
  saveText: { color: Colors.surface, fontSize: FontSize.body, fontWeight: "600" },
  deleteRow: {
    marginTop: Spacing.md, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6,
  },
  deleteText: { color: "#C4807F", fontSize: FontSize.small, fontWeight: "500" },
});
