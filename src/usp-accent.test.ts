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

import { accentFromHex, accentHex, accentStyle, accentTones, normalizeAccent } from "./usp-accent";

describe("normalizeAccent", () => {
  it("lässt die drei alten Namen gelten", () => {
    for (const name of ["red", "grey", "blue"]) expect(normalizeAccent(name)).toBe(name);
  });

  it("nimmt gültige Hex-Werte, klein und sechsstellig", () => {
    expect(normalizeAccent("#2D6300")).toBe("#2d6300");
    expect(normalizeAccent("#fa0")).toBe("#ffaa00");
  });

  it("lässt „transparent“ gelten, auch aus der Farbwahl", () => {
    expect(normalizeAccent("transparent")).toBe("transparent");
    expect(accentFromHex("transparent")).toBe("transparent");
    expect(accentTones("transparent")).toMatchObject({ accent: "transparent", soft: "transparent", on: "#1e2832" });
  });

  it("verwirft alles andere", () => {
    for (const bad of ["pink", "", "#12", "red; background:url(x)", "url(javascript:1)", 7, null, undefined, {}]) {
      expect(normalizeAccent(bad)).toBeNull();
    }
  });
});

describe("accentHex / accentFromHex", () => {
  it("bildet die alten Namen auf ihr Hex ab", () => {
    expect(accentHex("red")).toBe("#e40045");
    expect(accentHex("grey")).toBe("#303c49");
    expect(accentHex("blue")).toBe("#3875b2");
    expect(accentHex("#2d6300")).toBe("#2d6300");
  });

  it("legt die drei Markenfarben wieder auf ihren Namen, damit das Attribut unverändert bleibt", () => {
    expect(accentFromHex("#E40045")).toBe("red");
    expect(accentFromHex("#303c49")).toBe("grey");
    expect(accentFromHex("#3875b2")).toBe("blue");
    expect(accentFromHex("#2d6300")).toBe("#2d6300");
  });
});

describe("accentTones", () => {
  it("behält für die alten Namen die bisherigen Töne", () => {
    expect(accentTones("red")).toMatchObject({ accent: "#e40045", strong: "#ad0040", soft: "#fde2e8" });
    expect(accentTones("grey")).toMatchObject({ accent: "#303c49", strong: "#1e2832", soft: "#eaedf3" });
    expect(accentTones("blue")).toMatchObject({ accent: "#3875b2", strong: "#244b84", soft: "#e3eef8" });
  });

  it("leitet für eigene Farben Fläche und Betonung ab", () => {
    const tones = accentTones("#2d6300");
    expect(tones.accent).toBe("#2d6300");
    expect(tones.soft).toMatch(/^#[0-9a-f]{6}$/);
    expect(tones.soft).not.toBe(tones.accent);
    expect(tones.strong).toMatch(/^#[0-9a-f]{6}$/);
  });

  it("wählt Text auf der Akzentfläche nach Kontrast", () => {
    expect(accentTones("#303c49").on).toBe("#ffffff");
    expect(accentTones("#e40045").on).toBe("#ffffff");
    expect(accentTones("#ffedb0").on).not.toBe("#ffffff");
    expect(accentTones("#ffffff").on).not.toBe("#ffffff");
  });

  it("hält die Betonung auch bei hellen Farben lesbar auf Weiß", () => {
    const luminance = (hex: string): number => {
      const [r, g, b] = [1, 3, 5].map((i) => {
        const c = parseInt(hex.slice(i, i + 2), 16) / 255;
        return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    for (const hex of ["#ffedb0", "#bfddf1", "#ff6d00", "#afafaf"] as const) {
      expect(1.05 / (luminance(accentTones(hex).strong) + 0.05)).toBeGreaterThanOrEqual(4.5);
    }
  });
});

describe("accentStyle", () => {
  it("setzt für die alten Namen nichts: das Stylesheet kennt sie", () => {
    expect(accentStyle("red")).toBeUndefined();
    expect(accentStyle("grey")).toBeUndefined();
  });

  it("setzt für eigene Farben die --usp-Variablen", () => {
    const style = accentStyle("#2d6300");
    expect(style).toMatchObject({
      "--usp-accent": "#2d6300",
      "--usp-on-accent": "#ffffff",
    });
    expect(Object.keys(style ?? {})).toEqual(
      expect.arrayContaining(["--usp-accent-strong", "--usp-accent-soft"]),
    );
  });
});
