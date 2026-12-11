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
 * Die USP-Box.
 *
 * Ein Markup für alle acht Gestaltungen: Kopf (Zeichen, Zeile darüber, Überschrift)
 * und eine Liste von Punkten (Zeichen, Stichwort, Erläuterung). Was daraus
 * Kacheln, Leiste oder Farbspalte macht, steht allein im Stylesheet unter
 * `man-usp--<layout>`. So kann die Redaktion die Gestaltung wechseln, ohne
 * dass ein Inhalt verloren geht.
 */

import React from "react";

import { sanitizeSimpleRichText } from "@man/config-ui/rich-text/simple-rich-text";
import { useHotStyle } from "@shared/hot-style";
import { normalizeIconId } from "@shared/icons/icon-id";
import { useIconMasks } from "@shared/icons/use-icon-stylesheet";
import { accentStyle, accentTones, isLegacyAccent } from "./usp-accent";
import { UspConfig, UspItem, UspLayout, hasContent } from "./usp-model";
import { surfaceAttributes } from "./usp-surface";
import uspCss from "./styles/usp.scss";

export const USP_WIDGET_TAG = "usp-widget";

/** Das Häkchen der Häkchenlisten, wenn ein Punkt kein eigenes Zeichen trägt. */
const CHECKMARK = "man/checkmark";

/** Die Gestaltungen, die von den Zeichen in Akzentquadraten leben. */
const isChecklist = (layout: UspLayout): boolean => layout === "checklist" || layout === "checkline";

/** Ausgeschrieben, damit jede Klasse im Quelltext auffindbar bleibt. */
const LAYOUT_CLASS: Record<UspLayout, string> = {
  split: "man-usp--split",
  tiles: "man-usp--tiles",
  checklist: "man-usp--checklist",
  checkline: "man-usp--checkline",
  linebar: "man-usp--linebar",
  sidepanel: "man-usp--sidepanel",
  band: "man-usp--band",
  headbar: "man-usp--headbar",
};

/** Welches Zeichen vor einem Punkt steht — oder keins. */
export function itemIconName(item: UspItem, config: UspConfig): string | undefined {
  // Die Häkchenliste lebt vom Zeichen; ohne es wäre sie eine nackte Liste.
  if (isChecklist(config.layout)) return config.showIcons ? (item.icon ?? CHECKMARK) : CHECKMARK;
  return config.showIcons ? item.icon : undefined;
}

/**
 * Ein Icon der Bibliothek als Maske in Schriftfarbe (`useIconMasks`); Größe
 * und Farbe setzt `.man-usp__icon`.
 */
const IconMark = ({ id }: { id: string }): React.ReactElement => <span className="man-usp__icon" data-man-icon={id} />;

function ItemMark({ name }: { name: string | undefined }): React.ReactElement | null {
  const id = normalizeIconId(name);
  if (id === null) return null;
  // Schmückend: Bedeutung trägt das Stichwort daneben.
  return (
    <span className="man-usp__mark" aria-hidden="true">
      <IconMark id={id} />
    </span>
  );
}

/**
 * Die Erläuterung: Fließtext mit Absätzen, Zeilenumbrüchen und Aufzählungen
 * (`sanitizeSimpleRichText`, auch für Texte älterer Fassungen ohne Markup).
 */
function ItemText({ text }: { text: string }): React.ReactElement | null {
  const html = sanitizeSimpleRichText(text);
  if (html === "") return null;
  return <div className="man-usp__text" dangerouslySetInnerHTML={{ __html: html }} />;
}

export interface UspBoxProps {
  config: UspConfig;
}

export function UspBox({ config }: UspBoxProps): React.ReactElement | null {
  const liveCss = useHotStyle(uspCss, USP_WIDGET_TAG, "styles/usp.scss");

  if (!hasContent(config)) return null;

  const heading = config.heading.trim();
  const eyebrow = config.eyebrow?.trim() ?? "";
  // Das Zeichen über der Frage gehört zur Kopflinie; „Icons aus“ nimmt es mit.
  const headIcon = config.layout === "checkline" && config.showIcons ? (normalizeIconId(config.headIcon) ?? undefined) : undefined;
  // Nur die Zeichnungen, die die Box zeigt; nachgeladen, erst wenn es Icons gibt.
  const iconCss = useIconMasks([headIcon, ...config.items.map((item) => itemIconName(item, config))]);
  const { style: surfaceStyle, ...surface } = surfaceAttributes(config.background, config.border);

  return (
    <section
      className={`man-usp ${LAYOUT_CLASS[config.layout]}`}
      data-accent={isLegacyAccent(config.accent) ? config.accent : "custom"}
      data-accent-dark={!isLegacyAccent(config.accent) && accentTones(config.accent).dark ? "" : undefined}
      {...surface}
      style={{ ...accentStyle(config.accent), ...surfaceStyle }}
      data-icon-size={config.iconSize}
      data-testid="usp-box"
    >
      <style>{`${liveCss}\n${iconCss}`}</style>
      {(heading !== "" || eyebrow !== "" || headIcon !== undefined) && (
        <div className="man-usp__head">
          {headIcon !== undefined && (
            <span className="man-usp__head-mark" aria-hidden="true">
              <IconMark id={headIcon} />
            </span>
          )}
          {eyebrow !== "" && <p className="man-usp__eyebrow">{eyebrow}</p>}
          {heading !== "" && <h3 className="man-usp__heading">{heading}</h3>}
        </div>
      )}
      <ul className="man-usp__list">
        {config.items.map((item) => (
          <li
            className={item.title === "" ? "man-usp__item man-usp__item--text-only" : "man-usp__item"}
            key={item.id}
          >
            <ItemMark name={itemIconName(item, config)} />
            <span className="man-usp__point">
              {item.title !== "" && <strong className="man-usp__title">{item.title}</strong>}
              {item.text !== undefined && <ItemText text={item.text} />}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
