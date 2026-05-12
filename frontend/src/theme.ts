// Design tokens - Soft palette: blue, red, green, white (muted/pastel)
export const Colors = {
  background: "#F7F9FB",       // off-white com leve tom azulado
  surface: "#FFFFFF",
  primaryText: "#1F2933",
  secondaryText: "#6B7785",
  brandPrimary: "#5B8DB8",     // azul suave
  brandPrimarySoft: "#E5EEF6",
  brandGreen: "#7AAE8C",       // verde suave
  brandGreenSoft: "#E8F1EB",
  brandRed: "#D08B8B",         // vermelho suave
  brandRedSoft: "#F8EAEA",
  borders: "#E6EAEF",
  status: {
    pago: { text: "#5C8B73", bg: "#E8F1EB", border: "#CFE0D5" },
    pendente: { text: "#5B8DB8", bg: "#E5EEF6", border: "#C8DAE8" },
    atrasado: { text: "#C4807F", bg: "#F8EAEA", border: "#EBCFCE" },
  },
};

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
};

export const Radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  pill: 999,
};

export const FontSize = {
  display: 36,
  h1: 28,
  h2: 22,
  h3: 18,
  body: 15,
  small: 13,
  tiny: 11,
};

export const FontWeight = {
  regular: "400" as const,
  medium: "500" as const,
  semibold: "600" as const,
  bold: "700" as const,
};

// Soft palette pool for property and category accent colors
export const SoftPalette = [
  "#5B8DB8", // soft blue
  "#7AAE8C", // soft green
  "#D08B8B", // soft red
  "#8FA8C9", // light blue
  "#A0BFA9", // sage
  "#C9A2A2", // dusty rose
  "#6F9BC3", // mid blue
  "#88B898", // muted green
];
