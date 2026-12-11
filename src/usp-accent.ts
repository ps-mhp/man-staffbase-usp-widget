/*!
 * Copyright 2026, MHP Management und IT-Beratung GmbH and contributors.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *     http://www.apache.org/licenses/LICENSE-2.0
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

/**
 * Die Akzentfarbe der USP-Box und die Töne, die daraus folgen.
 *
 * Gespeichert wird entweder einer der drei alten Namen (`red`, `grey`,
 * `blue` — so bleiben alte Boxen Zeichen für Zeichen gleich) oder ein
 * Hex-Wert aus der Farbwahl (`@man/config-ui` `ColorTool`). Für die alten
 * Namen kennt das Stylesheet die Töne; für Hex-Werte setzt die Box sie als
 * `--usp-*`-Variablen am Element (Layout-Regeln verlören gegen die
 * Wirtsseite, Variablen nicht).
 *
 * Frei von DOM und React.
 */

import type { CSSProperties } from "react";
import { TRANSPARENT, normalizeHexColor } from "@man/config-ui/toolbar/colors";

/** Einer der alten Namen, `transparent` oder ein Hex-Wert `#rrggbb` in Kleinbuchstaben. */
export type UspAccent = "red" | "grey" | "blue" | "transparent" | `#${string}`;

/** Die alten Namen in der Reihenfolge der Builder-Leiste. */
export const LEGACY_ACCENTS = ["red", "grey", "blue"] as const;
export type LegacyAccent = (typeof LEGACY_ACCENTS)[number];

/** Vorgabe und „Standard“ der Farbwahl: MAN Rot. */
export const DEFAULT_ACCENT: UspAccent = "red";

/** Farbe, kräftige Betonung und helle Fläche der alten Namen — wie im Stylesheet. */
const LEGACY_TONES: Record<LegacyAccent, { accent: string; strong: string; soft: string }> = {
  red: { accent: "#e40045", strong: "#ad0040", soft: "#fde2e8" },
  grey: { accent: "#303c49", strong: "#1e2832", soft: "#eaedf3" },
  blue: { accent: "#3875b2", strong: "#244b84", soft: "#e3eef8" },
};

const WHITE = "#ffffff";
/** Text auf hellen Akzentflächen (MAN Text / Anthrazit dunkel). */
const DARK_TEXT = "#1e2832";
/** Ab hier gilt ein Akzent als so dunkel, dass die Zeile darüber gedämpft statt in Akzent steht. */
const DARK_ACCENT_LUMINANCE = 0.06;
/** WCAG AA für Text. */
const MIN_CONTRAST = 4.5;

export const isLegacyAccent = (value: unknown): value is LegacyAccent =>
  typeof value === "string" && (LEGACY_ACCENTS as readonly string[]).includes(value);

/** Der gespeicherte Wert, wenn er gültig ist (alter Name oder Hex), sonst `null`. */
export function normalizeAccent(value: unknown): UspAccent | null {
  if (isLegacyAccent(value) || value === TRANSPARENT) return value;
  // Nur mit `#`: „bad“ wäre sonst ein gültiger Farbwert.
  if (typeof value !== "string" || !value.trim().startsWith("#")) return null;
  return normalizeHexColor(value) as UspAccent | null;
}

/** `#rrggbb` zur Akzentfarbe — für die Farbwahl und Farbpunkte. */
export const accentHex = (accent: UspAccent): string => (isLegacyAccent(accent) ? LEGACY_TONES[accent].accent : accent);

/** Aus der Farbwahl: die Markenfarben zurück auf ihren Namen, damit das Attribut gleich bleibt. */
export function accentFromHex(hex: string): UspAccent {
  const value = normalizeHexColor(hex);
  if (hex === TRANSPARENT) return TRANSPARENT;
  if (value === null) return DEFAULT_ACCENT;
  return LEGACY_ACCENTS.find((name) => LEGACY_TONES[name].accent === value) ?? (value as UspAccent);
}

type Rgb = readonly [number, number, number];

const toRgb = (hex: string): Rgb => [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16)) as unknown as Rgb;
const toHex = (rgb: Rgb): string => `#${rgb.map((c) => Math.round(c).toString(16).padStart(2, "0")).join("")}`;

/** `amount` (0–1) von `from` Richtung `to`. */
const mix = (from: string, to: string, amount: number): string => {
  const a = toRgb(from);
  const b = toRgb(to);
  return toHex(a.map((channel, i) => channel + (b[i]! - channel) * amount) as unknown as Rgb);
};

function luminance(hex: string): number {
  const [r, g, b] = toRgb(hex).map((channel) => {
    const c = channel / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }) as unknown as Rgb;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

const contrast = (a: string, b: string): number => {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light! + 0.05) / (dark! + 0.05);
};

/** Weiß oder MAN Text, je nachdem, was auf `hex` besser lesbar ist. */
export const readableOn = (hex: string): string => (contrast(hex, WHITE) >= contrast(hex, DARK_TEXT) ? WHITE : DARK_TEXT);

export interface AccentTones {
  accent: string;
  /** Betonung (Zeile darüber): dunkler als der Akzent, lesbar auf Weiß. */
  strong: string;
  /** Helle Fläche („Häkchen auf Fläche“). */
  soft: string;
  /** Schrift und Zeichen auf der Akzentfläche. */
  on: string;
  /** Sehr dunkler Akzent: die Zeile darüber steht gedämpft. */
  dark: boolean;
}

/** Die Töne zu einer Akzentfarbe; die alten Namen behalten ihre bisherigen. */
export function accentTones(accent: UspAccent): AccentTones {
  // Ohne Fläche und Quadrate: Zeichen und Zeile darüber in Schriftfarbe.
  if (accent === TRANSPARENT) return { accent: TRANSPARENT, strong: DARK_TEXT, soft: TRANSPARENT, on: DARK_TEXT, dark: false };
  const base = isLegacyAccent(accent) ? LEGACY_TONES[accent] : null;
  const hex = accentHex(accent);

  let strong = base?.strong ?? hex;
  if (base === null) {
    // Mindestens ein Stück dunkler, bei hellen Farben so weit, dass Text auf Weiß lesbar bleibt.
    strong = mix(hex, "#000000", 0.24);
    for (let step = 0; step < 20 && contrast(strong, WHITE) < MIN_CONTRAST; step += 1) {
      strong = mix(strong, "#000000", 0.12);
    }
  }
  const soft = base?.soft ?? mix(hex, WHITE, 0.88);
  const on = readableOn(hex);
  return { accent: hex, strong, soft, on, dark: luminance(hex) < DARK_ACCENT_LUMINANCE };
}

/**
 * Inline-Variablen für eigene Farben; für die alten Namen `undefined`, die
 * kennt das Stylesheet über `data-accent`.
 */
export function accentStyle(accent: UspAccent): CSSProperties | undefined {
  if (isLegacyAccent(accent)) return undefined;
  const tones = accentTones(accent);
  return {
    "--usp-accent": tones.accent,
    "--usp-accent-strong": tones.strong,
    "--usp-accent-soft": tones.soft,
    "--usp-on-accent": tones.on,
  } as CSSProperties;
}
