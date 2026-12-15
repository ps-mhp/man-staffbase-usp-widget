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
 * Hintergrund und Rahmen der USP-Box, unabhängig von der Akzentfarbe.
 *
 * - Hintergrund: ohne Wert entscheidet die Gestaltung (getönte Fläche bei
 *   „Häkchen auf Fläche“, sonst keine); sonst ein Hex-Wert oder `transparent`.
 * - Rahmen: ohne Wert entscheidet die Gestaltung (Haarlinie bei Farbspalte
 *   und Farbband, sonst keiner); `false` schaltet ihn ab; sonst seine Farbe
 *   als Hex-Wert oder `transparent`.
 *
 * Frei von DOM und React.
 */

import type { CSSProperties } from "react";
import { TRANSPARENT, normalizeHexColor } from "@man/config-ui/toolbar/colors";

import { UspAccent, readableOn } from "./usp-accent";
import type { UspLayout } from "./usp-model";

/** Die Haarlinie des CI (`border` in `_man-tokens.scss`): die Farbe eines frisch eingeschalteten Rahmens. */
export const DEFAULT_FRAME_COLOR = "#cbd3dc";

/** Gestaltungen, die von sich aus einen Rahmen tragen. */
const FRAMED_LAYOUTS: readonly UspLayout[] = ["sidepanel", "band"];

/** `transparent` oder `#rrggbb` in Kleinbuchstaben; sonst `null`. */
export function normalizeSurfaceColor(value: unknown): string | null {
  if (value === TRANSPARENT) return TRANSPARENT;
  // Nur mit `#`: „bad“ wäre sonst ein gültiger Farbwert.
  if (typeof value !== "string" || !value.trim().startsWith("#")) return null;
  return normalizeHexColor(value);
}

/** Ob die Box einen Rahmen zeigt – eigener oder der der Gestaltung. */
export const hasFrame = (layout: UspLayout, border: string | false | undefined): boolean =>
  border === undefined ? FRAMED_LAYOUTS.includes(layout) : border !== false;

const visible = (color: string | false | undefined): color is string => typeof color === "string" && color !== TRANSPARENT;

export interface SurfaceAttributes {
  "data-background"?: string;
  "data-background-dark"?: string;
  "data-border"?: string;
  /** Sichtbare Fläche oder sichtbarer Rahmen: Gestaltungen ohne eigenen Innenabstand bekommen einen. */
  "data-surface"?: string;
  style?: CSSProperties;
}

/** Attribute und Variablen für `.man-usp`; leer, solange die Gestaltung entscheidet. */
export function surfaceAttributes(background: string | undefined, border: string | false | undefined): SurfaceAttributes {
  const out: SurfaceAttributes = {};
  const style: Record<string, string> = {};
  if (background !== undefined) {
    out["data-background"] = background === TRANSPARENT ? TRANSPARENT : "color";
    style["--usp-background"] = background;
    if (visible(background)) {
      const on = readableOn(background);
      if (on === "#ffffff") {
        out["data-background-dark"] = "";
        style["--usp-on-background"] = on;
      }
    }
  }
  if (border !== undefined) {
    out["data-border"] = border === false ? "none" : "color";
    if (border !== false) style["--usp-frame"] = border;
  }
  if (visible(background) || visible(border)) out["data-surface"] = "";
  if (Object.keys(style).length > 0) out.style = style as CSSProperties;
  return out;
}

export interface MarkAttributes {
  "data-icon-background"?: string;
  style?: CSSProperties;
}

/**
 * Icon-Kasten der Häkchenlisten: ohne Wert die Akzentfarbe (Stylesheet).
 * Durchscheinend steht das Icon in der Akzentfarbe – ist auch die
 * durchscheinend, wie die Überschrift; auf eigener Farbe hell oder dunkel
 * nach Kontrast.
 */
export function markAttributes(iconBackground: string | undefined, accent: UspAccent): MarkAttributes {
  if (iconBackground === undefined) return {};
  const transparent = iconBackground === TRANSPARENT;
  const iconColor = transparent
    ? accent === TRANSPARENT
      ? "var(--usp-title-color)"
      : "var(--usp-accent)"
    : readableOn(iconBackground);
  return {
    "data-icon-background": transparent ? TRANSPARENT : "color",
    style: { "--usp-mark-background": iconBackground, "--usp-mark-icon-color": iconColor } as CSSProperties,
  };
}
