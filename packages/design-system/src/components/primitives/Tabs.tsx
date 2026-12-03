"use client";

import { useId, useRef, type KeyboardEvent, type ReactNode } from "react";
import { cx } from "../../lib/cx";

export interface TabItem {
  id: string;
  label: ReactNode;
  panel?: ReactNode;
  disabled?: boolean;
}

export interface TabsProps {
  items: TabItem[];
  value: string;
  onChange: (id: string) => void;
  label: string;
  className?: string;
}

/** WAI-ARIA tabs. Arrow keys follow reading direction (RTL: ArrowLeft = next). */
export function Tabs({ items, value, onChange, label, className }: TabsProps) {
  const base = useId().replace(/:/g, "");
  const list = useRef<HTMLDivElement>(null);
  function onKey(e: KeyboardEvent) {
    const rtl = list.current ? getComputedStyle(list.current).direction === "rtl" : true;
    const enabled = items.filter((i) => !i.disabled);
    const at = enabled.findIndex((i) => i.id === value);
    const next = rtl ? "ArrowLeft" : "ArrowRight";
    const prev = rtl ? "ArrowRight" : "ArrowLeft";
    let to = -1;
    if (e.key === next) to = (at + 1) % enabled.length;
    if (e.key === prev) to = (at - 1 + enabled.length) % enabled.length;
    if (e.key === "Home") to = 0;
    if (e.key === "End") to = enabled.length - 1;
    if (to >= 0) {
      e.preventDefault();
      onChange(enabled[to].id);
      list.current?.querySelector<HTMLButtonElement>(`#${base}-tab-${enabled[to].id}`)?.focus();
    }
  }
  const active = items.find((i) => i.id === value);
  return (
    <div className={cx("mkds-tabs", className)}>
      <div
        role="tablist"
        aria-label={label}
        className="mkds-tabs__list"
        ref={list}
        onKeyDown={onKey}
      >
        {items.map((item) => (
          <button
            key={item.id}
            id={`${base}-tab-${item.id}`}
            role="tab"
            type="button"
            aria-selected={item.id === value}
            aria-controls={`${base}-panel-${item.id}`}
            tabIndex={item.id === value ? 0 : -1}
            disabled={item.disabled}
            className="mkds-tabs__tab"
            onClick={() => onChange(item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>
      {active?.panel !== undefined ? (
        <div
          role="tabpanel"
          id={`${base}-panel-${active.id}`}
          aria-labelledby={`${base}-tab-${active.id}`}
          className="mkds-tabs__panel"
          tabIndex={0}
        >
          {active.panel}
        </div>
      ) : null}
    </div>
  );
}

export type Locale = "he" | "ru" | "en";
const NAMES: Record<Locale, string> = { he: "עב", ru: "RU", en: "EN" };
const FULL: Record<Locale, string> = { he: "עברית", ru: "Русский", en: "English" };

export interface LanguageSwitchProps {
  value: Locale;
  onChange: (locale: Locale) => void;
  locales?: Locale[];
  className?: string;
}

/** Real HTML buttons, each with its own lang and aria-current. In an RTL page the visual order is EN | RU | עב. */
export function LanguageSwitch({
  value,
  onChange,
  locales = ["he", "ru", "en"],
  className,
}: LanguageSwitchProps) {
  return (
    <div className={cx("mkds-lang", className)} role="group" aria-label="שפה · Язык · Language">
      {locales.map((l) => (
        <button
          key={l}
          type="button"
          lang={l}
          aria-current={l === value ? "true" : undefined}
          aria-label={FULL[l]}
          className="mkds-lang__tab"
          onClick={() => onChange(l)}
        >
          {NAMES[l]}
        </button>
      ))}
    </div>
  );
}
