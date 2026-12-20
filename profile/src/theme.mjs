export const SIGNAL = "#F25820";
export const INK = "#130E0C";
export const PAPER = "#F9F6F4";

export const THEMES = {
  light: { name: "light", card: "#FDFBFA", stroke: "#E1DDDA", text: INK, muted: "#68625E", accent: "#D24011", mark: SIGNAL, cat: INK },
  dark: { name: "dark", card: "#191513", stroke: "#322C29", text: "#F1EEEB", muted: "#A39D98", accent: SIGNAL, mark: SIGNAL, cat: "#7A726D" },
};

export const SLOT = { full: 900, half: 450, third: 300 };
export const GUTTER = 5;
export const PAD = 32;
export const innerWidth = (slot) => SLOT[slot] - GUTTER * 2;
