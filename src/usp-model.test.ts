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

import { encodePayload } from "@shared/payload";

import {
  MAX_USP_ITEMS,
  emptyConfig,
  encodeConfigAttribute,
  parseConfig,
  serializeConfigJson,
  type UspAccent,
  type UspConfig,
} from "./usp-model";

const json = (value: unknown): string => JSON.stringify(value);

describe("parseConfig", () => {
  it("gibt für Leeres und Unlesbares die leere Konfiguration", () => {
    expect(parseConfig(undefined)).toEqual(emptyConfig());
    expect(parseConfig("")).toEqual(emptyConfig());
    expect(parseConfig("{kaputt")).toEqual(emptyConfig());
    expect(parseConfig("b64:###")).toEqual(emptyConfig());
    expect(parseConfig("[1,2]")).toEqual(emptyConfig());
  });

  it("liest rohes JSON und den b64-Payload gleich", () => {
    const raw = json({ layout: "tiles", accent: "blue", heading: "Was bringt's?", items: [{ id: "a", title: "Aero" }] });

    expect(parseConfig(raw)).toEqual(parseConfig(encodePayload(raw)));
    expect(parseConfig(raw)).toMatchObject({ layout: "tiles", accent: "blue", heading: "Was bringt's?" });
  });

  it("fällt bei unbekannter Gestaltung oder Farbe auf die Vorgabe zurück", () => {
    expect(parseConfig(json({ layout: "glitzer", accent: "pink", items: [] }))).toMatchObject({
      layout: "split",
      accent: "red",
    });
  });

  it("liest eigene Farben als Hex und verwirft ungültige Werte", () => {
    expect(parseConfig(json({ accent: "#2D6300", items: [] })).accent).toBe("#2d6300");
    expect(parseConfig(json({ accent: "#fa0", items: [] })).accent).toBe("#ffaa00");
    for (const bad of ["bad", "#12345", "#zzzzzz", "red;color:blue", "url(#a)", 5, null]) {
      expect(parseConfig(json({ accent: bad, items: [] })).accent).toBe("red");
    }
  });

  it("verwirft unbekannte Symbole und leere Punkte", () => {
    const config = parseConfig(
      json({ items: [{ id: "a", title: "Aero", icon: "rakete" }, { id: "b", title: " " }, { id: "c", text: "Nur Text", icon: "truck" }] }),
    );

    expect(config.items).toEqual([
      { id: "a", title: "Aero" },
      { id: "c", title: "", text: "Nur Text", icon: "man/truck" },
    ]);
  });

  it("behält leere Punkte für den Editor", () => {
    expect(parseConfig(json({ items: [{ id: "b", title: "" }] }), { keepEmpty: true }).items).toEqual([
      { id: "b", title: "" },
    ]);
  });

  it("liest höchstens die Obergrenze an Punkten und ersetzt doppelte Kennungen", () => {
    const items = Array.from({ length: MAX_USP_ITEMS + 2 }, (_, n) => ({ id: "gleich", title: `P${n}` }));
    const config = parseConfig(json({ items }));

    expect(config.items).toHaveLength(MAX_USP_ITEMS);
    expect(new Set(config.items.map((item) => item.id)).size).toBe(MAX_USP_ITEMS);
  });
});

describe("Häkchen mit Kopflinie", () => {
  it("liest die Gestaltung und nur bekannte Zeichen über der Frage", () => {
    const parsed = parseConfig(JSON.stringify({ layout: "checkline", headIcon: "usermanagement", heading: "X", items: [{ title: "A" }] }));
    expect(parsed.layout).toBe("checkline");
    expect(parsed.headIcon).toBe("man/usermanagement");
    expect(parseConfig(JSON.stringify({ headIcon: "gibtsnicht", items: [{ title: "A" }] }))).not.toHaveProperty("headIcon");
  });
});

describe("Schreiben", () => {
  it("übersteht einen Round-Trip über das Attribut", () => {
    const config = {
      ...emptyConfig(),
      layout: "sidepanel" as const,
      accent: "grey" as const,
      showIcons: false,
      iconSize: "large" as const,
      builder: true,
      eyebrow: "Kundennutzen",
      headIcon: "man/usermanagement",
      heading: "Was bringt's dem Kunden?",
      items: [{ id: "a", title: "Aerodynamik", text: "Verbessert", icon: "craft/check" }],
    };

    expect(encodeConfigAttribute(config).startsWith("b64:")).toBe(true);
    expect(parseConfig(encodeConfigAttribute(config))).toEqual(config);
  });

  it("schreibt eigene Farben als Hex und die alten Namen unverändert", () => {
    const written = (accent: UspAccent): unknown => JSON.parse(serializeConfigJson({ ...emptyConfig(), accent })).accent;
    expect(written("#2d6300")).toBe("#2d6300");
    expect(written("blue")).toBe("blue");
    expect(parseConfig(encodeConfigAttribute({ ...emptyConfig(), accent: "#2d6300" })).accent).toBe("#2d6300");
  });

  it("lässt Vorgaben weg", () => {
    const written = serializeConfigJson({ ...emptyConfig(), items: [{ id: "a", title: "X" }] });

    expect(written).not.toContain("showIcons");
    expect(written).not.toContain("iconSize");
    expect(written).not.toContain("builder");
    expect(written).not.toContain("eyebrow");
    expect(written).not.toContain('"text"');
  });
});

describe("Hintergrund und Rahmen", () => {
  it("liest Hex, „transparent“ und abgeschalteten Rahmen und verwirft anderes", () => {
    const read = (background: unknown, border: unknown): UspConfig =>
      parseConfig(JSON.stringify({ heading: "H", items: [{ title: "A" }], background, border }));
    expect(read("#EAEDF3", false)).toMatchObject({ background: "#eaedf3", border: false });
    expect(read("transparent", "transparent")).toMatchObject({ background: "transparent", border: "transparent" });
    const bad = read("red", "url(x)");
    expect(bad).not.toHaveProperty("background");
    expect(bad).not.toHaveProperty("border");
  });

  it("übersteht den Round-Trip und lässt „Standard der Gestaltung“ weg", () => {
    const config: UspConfig = { ...emptyConfig(), items: [{ id: "a", title: "A" }], background: "transparent", border: false };
    expect(parseConfig(encodeConfigAttribute(config))).toMatchObject({ background: "transparent", border: false });
    expect(JSON.parse(serializeConfigJson({ ...config, background: undefined, border: undefined }))).not.toHaveProperty("border");
  });
});

describe("Icon-Hintergrund", () => {
  it("liest Hex und „transparent“, verwirft anderes und lässt „Standard“ weg", () => {
    const read = (iconBackground: unknown): UspConfig =>
      parseConfig(JSON.stringify({ heading: "H", items: [{ title: "A" }], iconBackground }));
    expect(read("#EAEDF3").iconBackground).toBe("#eaedf3");
    expect(read("transparent").iconBackground).toBe("transparent");
    expect(read("red")).not.toHaveProperty("iconBackground");

    const config: UspConfig = { ...emptyConfig(), items: [{ id: "a", title: "A" }], iconBackground: "transparent" };
    expect(parseConfig(encodeConfigAttribute(config)).iconBackground).toBe("transparent");
    expect(JSON.parse(serializeConfigJson({ ...config, iconBackground: undefined }))).not.toHaveProperty("iconBackground");
  });
});

describe("Icon-Größe", () => {
  it("liest bekannte Größen und fällt sonst auf normal zurück", () => {
    expect(parseConfig(JSON.stringify({ iconSize: "small", items: [] })).iconSize).toBe("small");
    expect(parseConfig(JSON.stringify({ iconSize: "riesig", items: [] })).iconSize).toBe("normal");
    expect(parseConfig(JSON.stringify({ items: [] })).iconSize).toBe("normal");
  });
});
