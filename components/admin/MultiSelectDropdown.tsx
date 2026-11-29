'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { ChevronDownIcon, CloseIcon, SearchIcon } from '@/components/Icons';

export interface MultiSelectOption {
  id: string;
  name: string;
}

interface MultiSelectDropdownProps {
  label: string;
  options: MultiSelectOption[];
  selected: string[];
  onChange: (ids: string[]) => void;
  placeholder?: string;
  help?: string;
}

export function MultiSelectDropdown({
  label,
  options,
  selected,
  onChange,
  placeholder = 'Select options…',
  help,
}: MultiSelectDropdownProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const listboxId = useId();

  useEffect(() => {
    if (!open) return;

    function onPointerDown(event: MouseEvent) {
      if (!containerRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    }

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    }

    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  useEffect(() => {
    if (open) {
      queueMicrotask(() => searchRef.current?.focus());
    } else {
      queueMicrotask(() => setQuery(''));
    }
  }, [open]);

  const optionMap = new Map(options.map((option) => [option.id, option]));
  const selectedOptions = selected
    .map((id) => optionMap.get(id))
    .filter((item): item is MultiSelectOption => Boolean(item));

  const trimmed = query.trim().toLowerCase();
  const filtered = trimmed
    ? options.filter((option) => option.name.toLowerCase().includes(trimmed))
    : options;

  function toggle(id: string) {
    onChange(
      selected.includes(id) ? selected.filter((item) => item !== id) : [...selected, id],
    );
  }

  return (
    <div ref={containerRef} className="relative space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-ink">{label}</span>
        {selectedOptions.length > 0 && (
          <span className="rounded-full bg-green/15 px-2 py-0.5 text-[10px] font-medium text-green">
            {selectedOptions.length} selected
          </span>
        )}
      </div>
      {help && <p className="text-[11px] text-ink-muted">{help}</p>}

      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-controls={listboxId}
        className="flex w-full items-center justify-between gap-2 rounded-lg border border-line bg-bg px-3 py-2 text-start text-sm text-ink transition-colors hover:border-gold/70 focus:border-gold focus:outline-none"
      >
        <span className={selectedOptions.length === 0 ? 'text-ink-muted' : 'truncate text-ink'}>
          {selectedOptions.length === 0
            ? placeholder
            : selectedOptions.length === 1
              ? selectedOptions[0].name
              : `${selectedOptions[0].name} +${selectedOptions.length - 1} more`}
        </span>
        <ChevronDownIcon
          className={`h-4 w-4 shrink-0 text-ink-muted transition-transform ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {selectedOptions.length > 0 && (
        <div className="flex flex-wrap gap-1.5 pt-0.5">
          {selectedOptions.map((item) => (
            <span
              key={item.id}
              className="inline-flex max-w-full items-center gap-1 rounded-full border border-line bg-surface px-2.5 py-0.5 text-[11px] text-ink"
            >
              <span dir="auto" className="truncate">
                {item.name}
              </span>
              <button
                type="button"
                onClick={() => toggle(item.id)}
                aria-label={`Remove ${item.name}`}
                className="shrink-0 rounded-full p-0.5 text-ink-muted hover:text-ink"
              >
                <CloseIcon className="h-3 w-3" />
              </button>
            </span>
          ))}
        </div>
      )}

      {open && (
        <div
          id={listboxId}
          className="absolute start-0 top-full z-30 mt-1.5 w-full min-w-[16rem] rounded-xl border border-line bg-surface p-2 shadow-xl"
        >
          <div className="relative mb-2">
            <SearchIcon className="pointer-events-none absolute start-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted" />
            <input
              ref={searchRef}
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={`Search ${label.toLowerCase()}…`}
              className="w-full rounded-lg border border-line bg-bg py-1.5 pe-2.5 ps-8 text-xs text-ink placeholder:text-ink-muted focus:border-gold focus:outline-none"
            />
          </div>

          <div className="max-h-52 space-y-0.5 overflow-y-auto pe-1">
            {filtered.length === 0 ? (
              <p className="px-2 py-3 text-center text-xs text-ink-muted">No matches found.</p>
            ) : (
              filtered.map((option) => {
                const checked = selected.includes(option.id);
                return (
                  <label
                    key={option.id}
                    className={`flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-xs transition-colors ${
                      checked ? 'bg-green/10 font-medium text-green' : 'text-ink hover:bg-bg'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggle(option.id)}
                      className="h-3.5 w-3.5 shrink-0 accent-green"
                    />
                    <span dir="auto" className="truncate">
                      {option.name}
                    </span>
                  </label>
                );
              })
            )}
          </div>

          <div className="mt-2 flex items-center justify-between border-t border-line pt-2 text-[11px]">
            <button
              type="button"
              onClick={() => onChange([])}
              disabled={selected.length === 0}
              className="text-ink-muted hover:text-ink disabled:opacity-40"
            >
              Clear all
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-full bg-green px-3 py-1 font-medium text-surface hover:bg-green/90"
            >
              Done
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
