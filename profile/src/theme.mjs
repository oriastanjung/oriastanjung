export const BRAND = "#304B8E";
export const BRAND_LIGHT = "#8CAAEB";
export const INK = "#0D0F15";
export const PAPER = "#F5F7FA";

export const THEMES = {
  light: { name: "light", card: "#FBFCFE", stroke: "#DBDEE3", text: INK, muted: "#5F636C", accent: BRAND, mark: BRAND, onMark: PAPER, cat: INK },
  dark: { name: "dark", card: "#13161C", stroke: "#2A2E36", text: "#ECEEF3", muted: "#9A9EA8", accent: BRAND_LIGHT, mark: BRAND_LIGHT, onMark: INK, cat: "#6C727E" },
};

export const SLOT = { full: 900, half: 450, third: 300 };
export const GUTTER = 5;
export const PAD = 32;
export const innerWidth = (slot) => SLOT[slot] - GUTTER * 2;
