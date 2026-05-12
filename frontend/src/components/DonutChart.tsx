import React from "react";
import Svg, { Circle, G } from "react-native-svg";
import { View, Text, StyleSheet } from "react-native";
import { Colors, FontSize, FontWeight } from "../theme";
import { fmtBRL } from "../format";

type Slice = { label: string; value: number; color: string };

export function DonutChart({
  data,
  size = 180,
  strokeWidth = 26,
  centerLabel,
  centerValue,
}: {
  data: Slice[];
  size?: number;
  strokeWidth?: number;
  centerLabel?: string;
  centerValue?: string;
}) {
  const total = data.reduce((s, d) => s + d.value, 0);
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;

  return (
    <View style={{ alignItems: "center", justifyContent: "center" }}>
      <Svg width={size} height={size}>
        <G rotation={-90} origin={`${size / 2}, ${size / 2}`}>
          <Circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke={Colors.borders}
            strokeWidth={strokeWidth}
            fill="transparent"
          />
          {total > 0 &&
            data.map((slice, i) => {
              const fraction = slice.value / total;
              const dash = fraction * circumference;
              const gap = circumference - dash;
              const el = (
                <Circle
                  key={i}
                  cx={size / 2}
                  cy={size / 2}
                  r={radius}
                  stroke={slice.color}
                  strokeWidth={strokeWidth}
                  fill="transparent"
                  strokeDasharray={`${dash} ${gap}`}
                  strokeDashoffset={-offset}
                  strokeLinecap="butt"
                />
              );
              offset += dash;
              return el;
            })}
        </G>
      </Svg>
      <View style={styles.center} pointerEvents="none">
        {centerLabel ? <Text style={styles.label}>{centerLabel}</Text> : null}
        {centerValue ? (
          <Text style={styles.value}>{centerValue}</Text>
        ) : (
          <Text style={styles.value}>{fmtBRL(total)}</Text>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  center: {
    position: "absolute",
    alignItems: "center",
    justifyContent: "center",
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
});
