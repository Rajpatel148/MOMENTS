import { SPRING_BOUNCE, SPRING_GENTLE, SPRING_PRESS, SPRING_SNAPPY, type SpringConfig } from "./ease";

export type StylePreset =
  | "minimal"
  | "origin"
  | "enterprise"
  | "glow"
  | "ios"
  | "brutalist";

export interface StyleTokens {
  name: string;
  description: string;
  card: string;
  buttonPrimary: string;
  buttonSecondary: string;
  buttonGhost: string;
  input: string;
  badge: string;
  panel: string;
  radius: string;
  spring: SpringConfig;
}

export const STYLE_PRESETS: Record<StylePreset, StyleTokens> = {
  minimal: {
    name: "Minimal",
    description: "Clean monochrome typography, flat card surfaces, crisp 1px borders, and zero-distraction layout.",
    card: "rounded-xl border border-border bg-background text-primary shadow-none",
    buttonPrimary: "rounded-lg bg-oklch(0.145 0 0) text-oklch(1 0 0) font-medium hover:bg-oklch(0.145 0 0)/90 transition-colors shadow-sm dark:bg-oklch(0.985 0 0) dark:text-oklch(0.145 0 0) dark:hover:bg-oklch(0.985 0 0)/90",
    buttonSecondary: "rounded-lg border border-oklch(0.922 0 0) bg-oklch(1 0 0) text-oklch(0.145 0 0) font-medium hover:bg-oklch(0.97 0 0)/60 transition-colors dark:border-oklch(1 0 0 / 10%) dark:bg-oklch(0.145 0 0) dark:text-oklch(0.985 0 0) dark:hover:bg-oklch(0.269 0 0)/60",
    buttonGhost: "rounded-lg text-oklch(0.145 0 0) hover:bg-oklch(0.97 0 0) font-medium transition-colors dark:text-oklch(0.985 0 0) dark:hover:bg-oklch(0.269 0 0)",
    input: "rounded-lg border border-oklch(0.922 0 0) bg-oklch(1 0 0) px-3 py-2 text-sm text-oklch(0.145 0 0) placeholder:text-oklch(0.556 0 0) focus:border-oklch(0.145 0 0) focus:ring-1 focus:ring-oklch(0.145 0 0)/20 dark:border-oklch(1 0 0 / 10%) dark:bg-oklch(0.145 0 0) dark:text-oklch(0.985 0 0) dark:placeholder:text-oklch(0.708 0 0) dark:focus:border-oklch(0.985 0 0) dark:focus:ring-oklch(0.985 0 0)/20",
    badge: "rounded-md border border-oklch(0.922 0 0) bg-oklch(0.97 0 0)/50 px-2 py-0.5 text-xs font-medium text-oklch(0.145 0 0) dark:border-oklch(1 0 0 / 10%) dark:bg-oklch(0.269 0 0)/50 dark:text-oklch(0.985 0 0)",
    panel: "rounded-xl border border-oklch(0.922 0 0) bg-oklch(1 0 0) shadow-lg dark:border-oklch(1 0 0 / 10%) dark:bg-oklch(0.205 0 0)",
    radius: "rounded-lg",
    spring: SPRING_PRESS,
  },
  origin: {
    name: "Origin (High-Craft)",
    description: "Subtle gradients, micro-elevation, fine inner specular borders, refined typography, and precision focus rings.",
    card: "rounded-2xl border border-oklch(0.922 0 0) border-oklch(0.922 0 0)/70 bg-gradient-to-b from-card to-card/90 p-5 shadow-sm ring-1 ring-white/5 backdrop-blur-sm dark:border-oklch(1 0 0 / 10%) dark:border-oklch(1 0 0 / 10%)/70",
    buttonPrimary: "rounded-xl bg-oklch(0.205 0 0) text-oklch(0.985 0 0) font-semibold shadow-[0_1px_2px_rgba(0,0,0,0.1),0_0_0_1px_rgba(255,255,255,0.1)_inset] hover:brightness-105 active:scale-[0.98] transition-all dark:bg-oklch(0.922 0 0) dark:text-oklch(0.205 0 0)",
    buttonSecondary: "rounded-xl border border-oklch(0.922 0 0) border-oklch(0.922 0 0)/80 bg-oklch(1 0 0)/80 text-oklch(0.145 0 0) font-medium shadow-sm hover:bg-oklch(0.97 0 0)/70 active:scale-[0.98] transition-all dark:border-oklch(1 0 0 / 10%) dark:border-oklch(1 0 0 / 10%)/80 dark:bg-oklch(0.205 0 0)/80 dark:text-oklch(0.985 0 0) dark:hover:bg-oklch(0.269 0 0)/70",
    buttonGhost: "rounded-xl text-oklch(0.556 0 0) hover:text-oklch(0.145 0 0) hover:bg-oklch(0.97 0 0)/60 font-medium transition-all dark:text-oklch(0.708 0 0) dark:hover:text-oklch(0.985 0 0) dark:hover:bg-oklch(0.269 0 0)/60",
    input: "rounded-xl border border-oklch(0.922 0 0) border-oklch(0.922 0 0)/80 bg-oklch(1 0 0)/70 px-3.5 py-2 text-sm text-oklch(0.145 0 0) placeholder:text-oklch(0.556 0 0)/80 shadow-inner focus:border-oklch(0.205 0 0) focus:ring-2 focus:ring-oklch(0.205 0 0)/20 transition-all dark:border-oklch(1 0 0 / 10%) dark:border-oklch(1 0 0 / 10%)/80 dark:bg-oklch(0.205 0 0)/70 dark:text-oklch(0.985 0 0) dark:placeholder:text-oklch(0.708 0 0)/80 dark:focus:border-oklch(0.922 0 0) dark:focus:ring-oklch(0.922 0 0)/20",
    badge: "rounded-full border border-oklch(0.922 0 0) border-oklch(0.205 0 0)/20 bg-oklch(0.205 0 0)/10 px-2.5 py-0.5 text-xs font-medium text-oklch(0.205 0 0) shadow-[0_1px_2px_0_rgb(0_0_0_/_0.05)] dark:border-oklch(1 0 0 / 10%) dark:border-oklch(0.922 0 0)/20 dark:bg-oklch(0.922 0 0)/10 dark:text-oklch(0.922 0 0)",
    panel: "rounded-2xl border border-oklch(0.922 0 0) border-oklch(0.922 0 0)/80 bg-oklch(1 0 0)/95 p-4 shadow-xl ring-1 ring-white/10 backdrop-blur-md dark:border-oklch(1 0 0 / 10%) dark:border-oklch(1 0 0 / 10%)/80 dark:bg-oklch(0.205 0 0)/95",
    radius: "rounded-xl",
    spring: SPRING_SNAPPY,
  },
  enterprise: {
    name: "Enterprise (Dense ReUI)",
    description: "High data-density, compact spacing, clear semantic contrast, sharp geometry, and functional clarity.",
    card: "rounded-lg border border-oklch(0.922 0 0) bg-oklch(1 0 0) p-4 shadow-[0_1px_2px_0_rgb(0_0_0_/_0.05)] dark:border-oklch(1 0 0 / 10%) dark:bg-oklch(0.205 0 0)",
    buttonPrimary: "rounded-md bg-oklch(0.205 0 0) text-oklch(0.985 0 0) text-xs font-semibold px-3 py-1.5 hover:bg-oklch(0.205 0 0)/90 transition-colors dark:bg-oklch(0.922 0 0) dark:text-oklch(0.205 0 0) dark:hover:bg-oklch(0.922 0 0)/90",
    buttonSecondary: "rounded-md border border-oklch(0.922 0 0) bg-oklch(0.97 0 0) text-oklch(0.205 0 0) text-xs font-medium px-3 py-1.5 hover:bg-oklch(0.97 0 0) transition-colors dark:border-oklch(1 0 0 / 10%) dark:bg-oklch(0.269 0 0) dark:text-oklch(0.985 0 0) dark:hover:bg-oklch(0.269 0 0)",
    buttonGhost: "rounded-md text-oklch(0.145 0 0) text-xs hover:bg-oklch(0.97 0 0) px-2.5 py-1.5 transition-colors dark:text-oklch(0.985 0 0) dark:hover:bg-oklch(0.269 0 0)",
    input: "rounded-md border border-oklch(0.922 0 0) bg-oklch(1 0 0) px-2.5 py-1.5 text-xs text-oklch(0.145 0 0) placeholder:text-oklch(0.556 0 0) focus:border-oklch(0.205 0 0) focus:ring-1 focus:ring-oklch(0.205 0 0) dark:border-oklch(1 0 0 / 10%) dark:bg-oklch(0.145 0 0) dark:text-oklch(0.985 0 0) dark:placeholder:text-oklch(0.708 0 0) dark:focus:border-oklch(0.922 0 0) dark:focus:ring-oklch(0.922 0 0)",
    badge: "rounded border border-oklch(0.922 0 0) bg-oklch(0.97 0 0) px-1.5 py-0.5 text-[11px] font-semibold text-oklch(0.145 0 0) tracking-tight dark:border-oklch(1 0 0 / 10%) dark:bg-oklch(0.269 0 0) dark:text-oklch(0.985 0 0)",
    panel: "rounded-lg border border-oklch(0.922 0 0) bg-oklch(1 0 0) p-3 shadow-md dark:border-oklch(1 0 0 / 10%) dark:bg-oklch(0.205 0 0)",
    radius: "rounded-md",
    spring: SPRING_PRESS,
  },
  glow: {
    name: "Luminous Glow",
    description: "Deep dark canvases with radial gradient halos, spotlight cursor highlights, and cyan/purple border border-oklch(0.922 0 0) beams. dark:border-oklch(1 0 0 / 10%)",
    card: "relative rounded-2xl border border-oklch(0.922 0 0) border-oklch(0.922 0 0)/60 bg-gradient-to-b from-card/80 to-card/40 p-6 shadow-2xl backdrop-blur-xl overflow-hidden before:absolute before:inset-0 before:bg-[radial-gradient(circle_at_50%_0%,rgba(59,130,246,0.15),transparent_70%)] dark:border-oklch(1 0 0 / 10%) dark:border-oklch(1 0 0 / 10%)/60",
    buttonPrimary: "rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-medium shadow-[0_0_20px_rgba(79,70,229,0.4)] hover:shadow-[0_0_25px_rgba(79,70,229,0.6)] hover:brightness-110 active:scale-[0.98] transition-all",
    buttonSecondary: "rounded-xl border border-oklch(0.922 0 0) border-blue-500/30 bg-oklch(1 0 0)/60 text-oklch(0.145 0 0) font-medium shadow-[0_0_15px_rgba(59,130,246,0.15)] hover:border-blue-500/50 hover:bg-oklch(1 0 0) active:scale-[0.98] transition-all dark:border-oklch(1 0 0 / 10%) dark:bg-oklch(0.205 0 0)/60 dark:text-oklch(0.985 0 0) dark:hover:bg-oklch(0.205 0 0)",
    buttonGhost: "rounded-xl text-oklch(0.145 0 0)/80 hover:text-white hover:bg-white/10 font-medium transition-colors dark:text-oklch(0.985 0 0)/80",
    input: "rounded-xl border border-oklch(0.922 0 0) border-oklch(0.922 0 0)/80 bg-oklch(1 0 0)/60 px-3.5 py-2.5 text-sm text-oklch(0.145 0 0) placeholder:text-oklch(0.556 0 0) focus:border-blue-500 focus:ring-2 focus:ring-blue-500/30 backdrop-blur-md shadow-[0_0_15px_rgba(59,130,246,0.1)] dark:border-oklch(1 0 0 / 10%) dark:border-oklch(1 0 0 / 10%)/80 dark:bg-oklch(0.145 0 0)/60 dark:text-oklch(0.985 0 0) dark:placeholder:text-oklch(0.708 0 0)",
    badge: "rounded-full border border-oklch(0.922 0 0) border-blue-500/40 bg-blue-500/10 px-3 py-0.5 text-xs font-medium text-blue-400 shadow-[0_0_10px_rgba(59,130,246,0.2)] dark:border-oklch(1 0 0 / 10%)",
    panel: "rounded-2xl border border-oklch(0.922 0 0) border-oklch(0.922 0 0)/60 bg-oklch(1 0 0)/90 p-5 shadow-[0_0_40px_rgba(0,0,0,0.5)] backdrop-blur-2xl ring-1 ring-white/10 dark:border-oklch(1 0 0 / 10%) dark:border-oklch(1 0 0 / 10%)/60 dark:bg-oklch(0.205 0 0)/90",
    radius: "rounded-2xl",
    spring: SPRING_GENTLE,
  },
  ios: {
    name: "iOS Liquid",
    description: "Deep rounded squircle corners, translucent blurred glass surfaces, tactile spring bounce, and touch-first layout.",
    card: "rounded-3xl border border-oklch(0.922 0 0) border-white/20 dark:border-white/10 bg-white/70 dark:bg-zinc-900/70 p-5 shadow-xl backdrop-blur-2xl dark:border-oklch(1 0 0 / 10%)",
    buttonPrimary: "rounded-2xl bg-blue-500 text-white font-semibold py-2.5 px-4 shadow-md hover:bg-blue-600 active:scale-95 transition-transform",
    buttonSecondary: "rounded-2xl bg-zinc-200/80 dark:bg-zinc-800/80 text-oklch(0.145 0 0) font-semibold py-2.5 px-4 backdrop-blur-lg hover:bg-zinc-300 dark:hover:bg-zinc-700 active:scale-95 transition-transform dark:text-oklch(0.985 0 0)",
    buttonGhost: "rounded-2xl text-blue-500 font-semibold hover:bg-blue-500/10 px-3 py-2 transition-colors active:scale-95",
    input: "rounded-2xl border border-oklch(0.922 0 0) border-black/5 dark:border-white/10 bg-zinc-100/80 dark:bg-zinc-800/80 px-4 py-3 text-sm text-oklch(0.145 0 0) placeholder:text-oklch(0.556 0 0) backdrop-blur-xl focus:outline-none focus:ring-2 focus:ring-blue-500/40 dark:border-oklch(1 0 0 / 10%) dark:text-oklch(0.985 0 0) dark:placeholder:text-oklch(0.708 0 0)",
    badge: "rounded-full bg-zinc-200 dark:bg-zinc-800 px-3 py-1 text-xs font-semibold text-oklch(0.145 0 0) dark:text-oklch(0.985 0 0)",
    panel: "rounded-3xl border border-oklch(0.922 0 0) border-white/20 dark:border-white/10 bg-white/85 dark:bg-zinc-900/85 p-6 shadow-2xl backdrop-blur-3xl dark:border-oklch(1 0 0 / 10%)",
    radius: "rounded-3xl",
    spring: SPRING_BOUNCE,
  },
  brutalist: {
    name: "Neo-Brutalist",
    description: "Bold 2px black outlines, high-contrast flat fills, hard 4px offset drop-shadows, and assertive tactile press shifts.",
    card: "rounded-none border-2 border-oklch(0.145 0 0) bg-oklch(1 0 0) p-5 shadow-[4px_4px_0px_0px_currentColor] text-oklch(0.145 0 0) dark:border-oklch(0.985 0 0) dark:bg-oklch(0.145 0 0) dark:text-oklch(0.985 0 0)",
    buttonPrimary: "rounded-none border-2 border-oklch(0.145 0 0) bg-oklch(0.205 0 0) text-oklch(0.985 0 0) font-bold px-4 py-2 shadow-[3px_3px_0px_0px_currentColor] hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-[2px_2px_0px_0px_currentColor] active:translate-x-[3px] active:translate-y-[3px] active:shadow-none transition-all dark:border-oklch(0.985 0 0) dark:bg-oklch(0.922 0 0) dark:text-oklch(0.205 0 0)",
    buttonSecondary: "rounded-none border-2 border-oklch(0.145 0 0) bg-oklch(1 0 0) text-oklch(0.145 0 0) font-bold px-4 py-2 shadow-[3px_3px_0px_0px_currentColor] hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-[2px_2px_0px_0px_currentColor] active:translate-x-[3px] active:translate-y-[3px] active:shadow-none transition-all dark:border-oklch(0.985 0 0) dark:bg-oklch(0.145 0 0) dark:text-oklch(0.985 0 0)",
    buttonGhost: "rounded-none text-oklch(0.145 0 0) font-bold hover:bg-oklch(0.145 0 0) hover:text-oklch(1 0 0) px-3 py-2 transition-colors dark:text-oklch(0.985 0 0) dark:hover:bg-oklch(0.985 0 0) dark:hover:text-oklch(0.145 0 0)",
    input: "rounded-none border-2 border-oklch(0.145 0 0) bg-oklch(1 0 0) px-3 py-2 text-sm font-medium text-oklch(0.145 0 0) placeholder:text-oklch(0.556 0 0) shadow-[2px_2px_0px_0px_currentColor] focus:outline-none focus:shadow-[4px_4px_0px_0px_currentColor] dark:border-oklch(0.985 0 0) dark:bg-oklch(0.145 0 0) dark:text-oklch(0.985 0 0) dark:placeholder:text-oklch(0.708 0 0)",
    badge: "rounded-none border-2 border-oklch(0.145 0 0) bg-yellow-300 text-black px-2 py-0.5 text-xs font-black uppercase tracking-wider dark:border-oklch(0.985 0 0)",
    panel: "rounded-none border-[3px] border-oklch(0.145 0 0) bg-oklch(1 0 0) p-5 shadow-[6px_6px_0px_0px_currentColor] dark:border-oklch(0.985 0 0) dark:bg-oklch(0.145 0 0)",
    radius: "rounded-none",
    spring: SPRING_PRESS,
  },
};

/**
 * Returns the StyleTokens object for the specified preset.
 * Defaults to "origin" (high-craft) if unspecified.
 */
export function getStylePreset(preset?: StylePreset): StyleTokens {
  return STYLE_PRESETS[preset || "origin"] || STYLE_PRESETS.origin;
}
