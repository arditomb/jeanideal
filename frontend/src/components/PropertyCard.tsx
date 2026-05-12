import React from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { Image } from "expo-image";
import { useRouter } from "expo-router";
import { Building2, Waves, Home, Warehouse, Building } from "lucide-react-native";
import { Colors, Radius, Spacing, FontSize, FontWeight } from "../theme";
import { fmtBRL } from "../format";
import type { Property } from "../api";

const iconMap: Record<string, any> = {
  Building2,
  Waves,
  Home,
  Warehouse,
  Building,
};

export function PropertyCard({
  property,
  monthTotal = 0,
  paidCount = 0,
  totalCount = 0,
}: {
  property: Property;
  monthTotal?: number;
  paidCount?: number;
  totalCount?: number;
}) {
  const router = useRouter();
  const Icon = iconMap[property.icon] || Building;
  const pct = totalCount > 0 ? (paidCount / totalCount) * 100 : 0;

  return (
    <TouchableOpacity
      testID={`property-card-${property.key}`}
      activeOpacity={0.85}
      onPress={() => router.push(`/property/${property.id}`)}
      style={styles.card}
    >
      <View style={styles.imageWrap}>
        {property.image_url ? (
          <Image
            source={{ uri: property.image_url }}
            style={styles.image}
            contentFit="cover"
            transition={300}
          />
        ) : (
          <View style={[styles.image, { backgroundColor: Colors.sage }]} />
        )}
        <View style={styles.imageOverlay} />
        <View style={styles.imageContent}>
          <View style={styles.iconBadge}>
            <Icon size={16} color={Colors.surface} strokeWidth={2} />
          </View>
          <Text style={styles.imageTitle} numberOfLines={1}>{property.name}</Text>
        </View>
      </View>
      <View style={styles.body}>
        <View>
          <Text style={styles.label}>Total do mês</Text>
          <Text style={styles.value}>{fmtBRL(monthTotal)}</Text>
        </View>
        <View style={{ marginTop: Spacing.sm }}>
          <View style={styles.barBg}>
            <View style={[styles.barFill, { width: `${pct}%` }]} />
          </View>
          <Text style={styles.barLabel}>
            {paidCount} de {totalCount} pagas
          </Text>
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.xxl,
    borderWidth: 1,
    borderColor: Colors.borders,
    overflow: "hidden",
    marginBottom: Spacing.md,
  },
  imageWrap: {
    height: 140,
    width: "100%",
    position: "relative",
  },
  image: {
    width: "100%",
    height: "100%",
  },
  imageOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.25)",
  },
  imageContent: {
    position: "absolute",
    left: Spacing.md,
    bottom: Spacing.md,
    right: Spacing.md,
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },
  iconBadge: {
    width: 32,
    height: 32,
    borderRadius: Radius.md,
    backgroundColor: "rgba(255,255,255,0.2)",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.35)",
  },
  imageTitle: {
    color: Colors.surface,
    fontSize: FontSize.h3,
    fontWeight: FontWeight.semibold,
    flex: 1,
  },
  body: {
    padding: Spacing.md,
  },
  label: {
    fontSize: FontSize.tiny,
    color: Colors.secondaryText,
    letterSpacing: 1.5,
    textTransform: "uppercase",
    marginBottom: 4,
  },
  value: {
    fontSize: FontSize.h2,
    color: Colors.primaryText,
    fontWeight: FontWeight.semibold,
  },
  barBg: {
    height: 6,
    width: "100%",
    backgroundColor: Colors.borders,
    borderRadius: Radius.pill,
    overflow: "hidden",
  },
  barFill: {
    height: "100%",
    backgroundColor: Colors.brandPrimary,
    borderRadius: Radius.pill,
  },
  barLabel: {
    marginTop: 6,
    fontSize: FontSize.tiny,
    color: Colors.secondaryText,
  },
});
