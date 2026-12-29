"use client";

import { useEffect, useRef, useState } from "react";

/**
 * A small sort dropdown: a pill button that opens a list of choices, the current one in yellow with a tick.
 * The label ("Sort books") is for screen readers; sighted people read the current choice.
 * Arrow keys move through the list, Enter or Space picks, Escape closes.
 */
export function SortMenu<K extends string>({ label, options, value, onChange }: {
  label: string; options: [K, string][]; value: K; onChange: (k: K) => void;
}) {
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const btn = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const id = useRef(`sort-${Math.random().toString(36).slice(2, 8)}`).current;

  useEffect(() => {
    if (!open) return;
    list.current?.querySelector<HTMLLIElement>('[aria-selected="true"]')?.focus();
    const away = (e: MouseEvent) => { if (!wrap.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("click", away, true);
    return () => document.removeEventListener("click", away, true);
  }, [open]);

  const pick = (k: K) => { onChange(k); setOpen(false); btn.current?.focus(); };
  const onKey = (e: React.KeyboardEvent<HTMLUListElement>) => {
    const items = [...(list.current?.querySelectorAll<HTMLLIElement>("li") ?? [])];
    const i = items.indexOf(document.activeElement as HTMLLIElement);
    if (e.key === "Escape") { e.preventDefault(); setOpen(false); btn.current?.focus(); }
    else if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); items[(i + (e.key === "ArrowDown" ? 1 : items.length - 1)) % items.length]?.focus(); }
    else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); const k = items[i]?.dataset.k as K | undefined; if (k) pick(k); }
    else if (e.key === "Tab") setOpen(false);
  };

  return (
    <div className="sortsel" ref={wrap}>
      <span className="sr-only" id={`${id}-l`}>{label}</span>
      <div className="sortwrap">
        <button ref={btn} type="button" className="sortbtn" aria-haspopup="listbox" aria-expanded={open} aria-labelledby={`${id}-l ${id}-v`} onClick={() => setOpen((o) => !o)}>
          <span id={`${id}-v`}>{options.find(([k]) => k === value)?.[1]}</span>
          <svg width="12" height="8" viewBox="0 0 12 8" aria-hidden="true"><path d="M1 1l5 5 5-5" fill="none" stroke="currentColor" strokeWidth="1.6" /></svg>
        </button>
        {open ? (
          <ul ref={list} className="sortmenu" role="listbox" aria-labelledby={`${id}-l`} onKeyDown={onKey}>
            {options.map(([k, l]) => (
              <li key={k} role="option" aria-selected={k === value} tabIndex={-1} data-k={k} onClick={() => pick(k)}>
                {l}<svg width="14" height="11" viewBox="0 0 14 11" aria-hidden="true"><path d="M1 5.5l4 4 8-8" fill="none" stroke="currentColor" strokeWidth="1.8" /></svg>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </div>
  );
}
