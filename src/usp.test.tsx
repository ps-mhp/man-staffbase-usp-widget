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

import * as React from "react";
import { render, screen } from "@testing-library/react";

import { UspBox, itemIconName } from "./usp";
import { UspConfig, emptyConfig } from "./usp-model";

const config = (changes: Partial<UspConfig> = {}): UspConfig => ({
  ...emptyConfig(),
  heading: "Was bringt's dem Kunden?",
  items: [
    { id: "a", title: "Neues Styling", text: "Im MAN Design", icon: "truck" },
    { id: "b", title: "Aerodynamik" },
  ],
  ...changes,
});

describe("UspBox", () => {
  it("zeigt ohne Punkte nichts", () => {
    const { container } = render(<UspBox config={config({ items: [] })} />);
    expect(container.querySelector(".man-usp")).toBeNull();
  });

  it("zeigt Kopf und Punkte in Reihenfolge", () => {
    render(<UspBox config={config({ eyebrow: "Kundennutzen" })} />);

    expect(screen.getByRole("heading", { name: "Was bringt's dem Kunden?" })).toBeInTheDocument();
    expect(screen.getByText("Kundennutzen")).toBeInTheDocument();
    expect(screen.getAllByRole("listitem").map((item) => item.textContent)).toEqual([
      expect.stringContaining("Neues Styling"),
      expect.stringContaining("Aerodynamik"),
    ]);
  });

  it("trägt Gestaltung und Akzentfarbe am Element", () => {
    render(<UspBox config={config({ layout: "band", accent: "blue" })} />);
    const box = screen.getByTestId("usp-box");

    expect(box).toHaveClass("man-usp", "man-usp--band");
    expect(box).toHaveAttribute("data-accent", "blue");
  });

  it("setzt für die alten Akzentnamen keine Inline-Farben: das Stylesheet kennt sie", () => {
    render(<UspBox config={config({ accent: "red" })} />);
    expect(screen.getByTestId("usp-box").getAttribute("style")).toBeNull();
  });

  it("setzt eigene Akzentfarben als --usp-Variablen am Element", () => {
    render(<UspBox config={config({ layout: "sidepanel", accent: "#2d6300" })} />);
    const box = screen.getByTestId("usp-box");

    expect(box).toHaveAttribute("data-accent", "custom");
    expect(box.style.getPropertyValue("--usp-accent")).toBe("#2d6300");
    expect(box.style.getPropertyValue("--usp-on-accent")).toBe("#ffffff");
    expect(box.style.getPropertyValue("--usp-accent-soft")).toMatch(/^#[0-9a-f]{6}$/);
    expect(box.style.getPropertyValue("--usp-accent-strong")).toMatch(/^#[0-9a-f]{6}$/);
  });

  it("setzt Hintergrund und Rahmen der Redaktion am Element, helle Schrift auf dunkler Fläche", () => {
    render(<UspBox config={config({ layout: "tiles", background: "#303c49", border: "#e40045" })} />);
    const box = screen.getByTestId("usp-box");

    expect(box).toHaveAttribute("data-background", "color");
    expect(box).toHaveAttribute("data-background-dark");
    expect(box).toHaveAttribute("data-border", "color");
    expect(box).toHaveAttribute("data-surface");
    expect(box.style.getPropertyValue("--usp-background")).toBe("#303c49");
    expect(box.style.getPropertyValue("--usp-on-background")).toBe("#ffffff");
    expect(box.style.getPropertyValue("--usp-frame")).toBe("#e40045");
  });

  it("zeigt bei transparentem Hintergrund und abgeschaltetem Rahmen keine Fläche", () => {
    render(<UspBox config={config({ layout: "checklist", background: "transparent", border: false })} />);
    const box = screen.getByTestId("usp-box");

    expect(box).toHaveAttribute("data-background", "transparent");
    expect(box).toHaveAttribute("data-border", "none");
    expect(box).not.toHaveAttribute("data-surface");
    expect(box).not.toHaveAttribute("data-background-dark");
  });

  it("lässt den Icon-Kasten durchscheinen und färbt das Icon im Akzent", () => {
    render(<UspBox config={config({ layout: "checklist", iconBackground: "transparent" })} />);
    const box = screen.getByTestId("usp-box");

    expect(box).toHaveAttribute("data-icon-background", "transparent");
    expect(box.style.getPropertyValue("--usp-mark-background")).toBe("transparent");
    expect(box.style.getPropertyValue("--usp-mark-icon-color")).toBe("var(--usp-accent)");
  });

  it("färbt das Icon bei transparentem Kasten und transparentem Akzent wie die Überschrift", () => {
    render(<UspBox config={config({ layout: "checkline", accent: "transparent", iconBackground: "transparent" })} />);
    expect(screen.getByTestId("usp-box").style.getPropertyValue("--usp-mark-icon-color")).toBe("var(--usp-title-color)");
  });

  it("setzt einen eigenen Icon-Hintergrund mit lesbarer Icon-Farbe", () => {
    render(<UspBox config={config({ layout: "checklist", iconBackground: "#303c49" })} />);
    const box = screen.getByTestId("usp-box");

    expect(box).toHaveAttribute("data-icon-background", "color");
    expect(box.style.getPropertyValue("--usp-mark-background")).toBe("#303c49");
    expect(box.style.getPropertyValue("--usp-mark-icon-color")).toBe("#ffffff");
  });

  it("lässt den Icon-Kasten ohne Wahl in der Akzentfarbe", () => {
    render(<UspBox config={config({ layout: "checklist" })} />);
    const box = screen.getByTestId("usp-box");

    expect(box).not.toHaveAttribute("data-icon-background");
    expect(box.style.getPropertyValue("--usp-mark-background")).toBe("");
  });

  it("macht Schrift auf hellen Akzentflächen dunkel", () => {
    render(<UspBox config={config({ accent: "#ffedb0" })} />);
    expect(screen.getByTestId("usp-box").style.getPropertyValue("--usp-on-accent")).not.toBe("#ffffff");
  });

  it("kennzeichnet Punkte ohne Stichwort, damit das Zeichen zur Erläuterung ausrichtet", () => {
    render(<UspBox config={config({ items: [{ id: "a", title: "", text: "Nur Erläuterung" }, { id: "b", title: "Titel" }] })} />);
    const [textOnly, titled] = screen.getAllByRole("listitem");

    expect(textOnly).toHaveClass("man-usp__item--text-only");
    expect(titled).not.toHaveClass("man-usp__item--text-only");
  });

  it("trägt die Icon-Größe am Element", () => {
    render(<UspBox config={config({ iconSize: "small" })} />);
    expect(screen.getByTestId("usp-box")).toHaveAttribute("data-icon-size", "small");
  });

  it("zeigt Symbole schmückend und nur, wo eines gewählt ist", () => {
    const { container } = render(<UspBox config={config()} />);
    const marks = container.querySelectorAll(".man-usp__mark");

    expect(marks).toHaveLength(1);
    expect(marks[0]).toHaveAttribute("aria-hidden", "true");
    expect(marks[0]!.querySelector("[data-man-icon]")).toHaveAttribute("data-man-icon", "man/truck");
    expect(marks[0]!.textContent).toBe("");
  });

  it("blendet Symbole aus, wenn sie abgeschaltet sind", () => {
    const { container } = render(<UspBox config={config({ showIcons: false })} />);
    expect(container.querySelector(".man-usp__mark")).toBeNull();
  });
});

describe("UspBox – Erläuterung mit Aufzählung", () => {
  it("zeigt Absätze und Aufzählungspunkte, bereinigt", () => {
    const { container } = render(
      <UspBox config={config({ items: [{ id: "a", title: "Einsatz", text: "Kurz<ul><li>Transport</li><li onclick=\"x()\">Wendigkeit</li></ul>" }] })} />,
    );
    const text = container.querySelector(".man-usp__text")!;
    expect(text.innerHTML).toBe("<p>Kurz</p><ul><li>Transport</li><li>Wendigkeit</li></ul>");
  });

  it("zeigt reinen Text älterer Fassungen wie bisher, Zeilen getrennt", () => {
    const { container } = render(<UspBox config={config({ items: [{ id: "a", title: "X", text: "Eins\nZwei" }] })} />);
    expect(container.querySelector(".man-usp__text")!.innerHTML).toBe("<p>Eins<br>Zwei</p>");
  });
});

describe("UspBox – Häkchen mit Kopflinie", () => {
  it("zeigt das Zeichen über der Frage und Häkchen vor den Punkten", () => {
    const { container } = render(<UspBox config={config({ layout: "checkline", headIcon: "usermanagement" })} />);
    const box = container.querySelector(".man-usp")!;
    expect(box).toHaveClass("man-usp--checkline");
    const head = box.querySelector(".man-usp__head")!;
    expect(head.firstElementChild).toHaveClass("man-usp__head-mark");
    expect(head.querySelector(".man-usp__head-mark")).toHaveAttribute("aria-hidden", "true");
    // Jeder Punkt trägt ein Zeichen, der ohne eigenes das Häkchen.
    expect(box.querySelectorAll(".man-usp__item .man-usp__mark")).toHaveLength(2);
  });

  it("blendet das Zeichen über der Frage mit „Icons aus“ und in anderen Gestaltungen aus", () => {
    const off = render(<UspBox config={config({ layout: "checkline", headIcon: "usermanagement", showIcons: false })} />);
    expect(off.container.querySelector(".man-usp__head-mark")).toBeNull();
    off.unmount();
    const other = render(<UspBox config={config({ layout: "checklist", headIcon: "usermanagement" })} />);
    expect(other.container.querySelector(".man-usp__head-mark")).toBeNull();
  });
});

describe("itemIconName", () => {
  const item = { id: "a", title: "X" };

  it("setzt in der Häkchenliste immer ein Zeichen, notfalls das Häkchen", () => {
    expect(itemIconName(item, config({ layout: "checklist" }))).toBe("man/checkmark");
    expect(itemIconName({ ...item, icon: "truck" }, config({ layout: "checklist" }))).toBe("truck");
    expect(itemIconName({ ...item, icon: "truck" }, config({ layout: "checklist", showIcons: false }))).toBe(
      "man/checkmark",
    );
  });

  it("setzt auch bei „Häkchen mit Kopflinie“ immer ein Zeichen", () => {
    expect(itemIconName(item, config({ layout: "checkline" }))).toBe("man/checkmark");
    expect(itemIconName({ ...item, icon: "truck" }, config({ layout: "checkline", showIcons: false }))).toBe("man/checkmark");
  });

  it("zeigt sonst nur gewählte Zeichen", () => {
    expect(itemIconName(item, config())).toBeUndefined();
    expect(itemIconName({ ...item, icon: "mail" }, config({ showIcons: false }))).toBeUndefined();
  });
});
