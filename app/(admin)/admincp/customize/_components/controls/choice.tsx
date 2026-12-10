"use client";

import type { SettingValue } from "@/lib/customizer/types";
import type { ControlProps } from "./types";
import { Field } from "./field";
import { INPUT_CLASS, HINT_CLASS, optionClass } from "./styles";

/** Option values are strings in the UI; numeric settings are converted back on change. */
const toStored = (raw: string, numeric?: boolean): SettingValue => (numeric ? Number(raw) : raw);

export function LanguageListControl({ setting, label, resolved, onChange }: ControlProps) {
  const selected = String(resolved || "").split(",").filter(Boolean);
  return <Field label={label} description={setting.description}>
    <div className="space-y-2">
      {setting.options?.map(option => <label key={option.value} className="flex items-center gap-2 text-[12px]">
        <input type="checkbox" checked={selected.includes(option.value)} onChange={event =>
          onChange((event.target.checked ? [...selected, option.value] : selected.filter(code => code !== option.value)).join(","))
        } />
        {option.label}
      </label>)}
    </div>
  </Field>;
}

export function SelectControl({ setting, label, resolved, onChange }: ControlProps) {
  return (
    <Field label={label} description={setting.description}>
      <select
        aria-label={label}
        value={String(resolved ?? "")}
        onChange={(e) => onChange(toStored(e.target.value, setting.numeric))}
        className={`${INPUT_CLASS} h-[32px]`}
      >
        {setting.options?.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </Field>
  );
}

export function ButtonGroupControl({ setting, label, resolved, onChange }: ControlProps) {
  const columns = setting.columns ?? setting.options?.length ?? 3;

  return (
    <Field label={label} description={setting.description}>
      <div className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}>
        {setting.options?.map((option) => (
          <button
            key={option.value}
            type="button"
            onClick={() => onChange(toStored(option.value, setting.numeric))}
            className={`${optionClass(String(resolved) === option.value)} p-1.5 text-[11px]`}
          >
            {option.radius !== undefined && (
              <div
                className="size-4 mx-auto mb-1 border-2 border-slate-400"
                style={{ borderRadius: option.radius }}
              />
            )}
            {option.label}
            {option.note && <span className={`${HINT_CLASS} block font-normal`}>{option.note}</span>}
          </button>
        ))}
      </div>
    </Field>
  );
}

export function RadioCardsControl({ setting, label, resolved, onChange }: ControlProps) {
  const columns = setting.columns ?? 1;

  return (
    <Field label={label} description={setting.description}>
      <div className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}>
        {setting.options?.map((option) => {
          const active = String(resolved) === option.value;
          return (
            <button
              key={option.value}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => onChange(option.value)}
              className={`${optionClass(active)} p-2 text-start flex items-start gap-2`}
            >
              {option.icon && <span className="text-base leading-none">{option.icon}</span>}
              <span className="min-w-0 flex-1">
                {option.layoutPreview && <svg aria-hidden="true" viewBox="0 0 240 58" className="mb-2 block h-12 w-full rounded-sm border border-current/20" data-header-layout-preview={option.layoutPreview}>
                  <rect width="240" height="58" fill="currentColor" opacity=".04" />
                  {option.layoutPreview === "classic" && <>
                    <path d="M12 25h43m130 0h43M0 44h240M40 51h160" stroke="currentColor" opacity=".4" />
                    <rect x="72" y="13" width="96" height="22" fill="currentColor" opacity=".8" />
                  </>}
                  {option.layoutPreview === "magazine" && <>
                    <rect width="240" height="42" fill="currentColor" opacity=".7" />
                    <path d="M10 7h220M10 19h55m-55 9h40M12 50h216" stroke="currentColor" strokeWidth="3" opacity=".4" />
                    <rect x="146" y="15" width="80" height="20" fill="currentColor" opacity=".9" />
                  </>}
                  {option.layoutPreview === "minimal" && <>
                    <rect x="10" y="19" width="60" height="21" fill="currentColor" opacity=".8" />
                    <path d="M86 29h115M86 39h22" stroke="currentColor" strokeWidth="3" opacity=".45" />
                    <circle cx="222" cy="28" r="5" fill="currentColor" />
                  </>}
                  {option.layoutPreview === "centered" && <>
                    <rect width="240" height="41" fill="currentColor" opacity=".8" />
                    <rect x="10" y="10" width="59" height="21" fill="currentColor" />
                    <path d="M82 21h115M10 51h220" stroke="currentColor" strokeWidth="4" opacity=".5" />
                    <rect x="212" y="13" width="17" height="16" fill="currentColor" />
                  </>}
                  {option.layoutPreview === "inline-news" && <>
                    <rect y="10" width="240" height="38" fill="currentColor" opacity=".1" />
                    <path d="M10 29h10m64 0h121" stroke="currentColor" strokeWidth="3" opacity=".5" />
                    <rect x="29" y="20" width="43" height="18" fill="currentColor" opacity=".8" />
                    <circle cx="223" cy="28" r="4" fill="currentColor" />
                  </>}
                </svg>}
                <span
                  className={`text-[12px] font-semibold block ${
                    option.fontKind === "serif" ? "font-serif" : option.fontKind === "sans" ? "font-sans" : ""
                  }`}
                >
                  {option.label}
                </span>
                {option.note && <span className={`${HINT_CLASS} block font-normal`}>{option.note}</span>}
              </span>
            </button>
          );
        })}
      </div>
    </Field>
  );
}
