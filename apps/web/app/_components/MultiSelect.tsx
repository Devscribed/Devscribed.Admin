'use client';

import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from 'react';
import styles from './MultiSelect.module.scss';

export interface MultiSelectOption {
  id: string;
  label: string;
  /** Small muted note shown after the label, e.g. where a member sits now. */
  note?: string | null;
}

interface MultiSelectProps {
  label: string;
  options: MultiSelectOption[];
  selectedIds: string[];
  onChange: (ids: string[]) => void;
  placeholder?: string;
  hint?: string;
  emptyMessage?: string;
  testId?: string;
}

/** Cap the rendered suggestions: a long list is slow and unreadable anyway. */
const MAX_SUGGESTIONS = 50;

export function MultiSelect({
  label,
  options,
  selectedIds,
  onChange,
  placeholder,
  hint,
  emptyMessage = 'Nothing to choose from yet.',
  testId,
}: MultiSelectProps) {
  const inputId = useId();
  const listboxId = useId();
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [highlight, setHighlight] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const byId = useMemo(
    () => new Map(options.map((option) => [option.id, option])),
    [options],
  );

  const selected = selectedIds
    .map((id) => byId.get(id))
    .filter((option): option is MultiSelectOption => option !== undefined);

  const matches = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return options
      .filter((option) => !selectedIds.includes(option.id))
      .filter(
        (option) =>
          needle === '' || option.label.toLowerCase().includes(needle),
      )
      .slice(0, MAX_SUGGESTIONS);
  }, [options, selectedIds, query]);

  useEffect(() => {
    setHighlight(0);
  }, [query, open]);

  useEffect(() => {
    if (!open) {
      return;
    }
    const onPointerDown = (event: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    return () => document.removeEventListener('mousedown', onPointerDown);
  }, [open]);

  const add = (id: string) => {
    onChange([...selectedIds, id]);
    setQuery('');
    inputRef.current?.focus();
  };

  const remove = (id: string) => {
    onChange(selectedIds.filter((selectedId) => selectedId !== id));
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setOpen(true);
      setHighlight((current) => Math.min(current + 1, matches.length - 1));
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setHighlight((current) => Math.max(current - 1, 0));
    } else if (event.key === 'Enter') {
      // Never let Enter submit the form while a suggestion is being picked.
      if (open && matches[highlight]) {
        event.preventDefault();
        add(matches[highlight].id);
      }
    } else if (event.key === 'Escape') {
      // Close the list first; only a second Escape should reach the dialog.
      if (open) {
        event.preventDefault();
        event.stopPropagation();
        setOpen(false);
      }
    } else if (
      event.key === 'Backspace' &&
      query === '' &&
      selectedIds.length > 0
    ) {
      remove(selectedIds[selectedIds.length - 1]);
    }
  };

  const activeOption = open ? matches[highlight] : undefined;

  return (
    <div className={styles.wrapper} ref={rootRef}>
      <div className={styles.labelRow}>
        <label className={styles.label} htmlFor={inputId}>
          {label}
        </label>
        <span className={styles.count}>{selected.length} selected</span>
      </div>

      {selected.length > 0 ? (
        <ul
          className={styles.chips}
          data-testid={testId ? `${testId}-selected` : undefined}
        >
          {selected.map((option) => (
            <li key={option.id} className={styles.chip}>
              <span>{option.label}</span>
              <button
                type="button"
                className={styles.chipRemove}
                aria-label={`Remove ${option.label}`}
                onClick={() => remove(option.id)}
              >
                &times;
              </button>
            </li>
          ))}
        </ul>
      ) : null}

      <input
        id={inputId}
        ref={inputRef}
        className={styles.input}
        role="combobox"
        aria-expanded={open}
        aria-controls={listboxId}
        aria-autocomplete="list"
        aria-activedescendant={
          activeOption ? `${listboxId}-${activeOption.id}` : undefined
        }
        value={query}
        placeholder={placeholder}
        autoComplete="off"
        onChange={(event) => {
          setQuery(event.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={onKeyDown}
      />

      {open ? (
        <ul
          className={styles.listbox}
          id={listboxId}
          role="listbox"
          data-testid={testId}
        >
          {options.length === 0 ? (
            <li className={styles.message}>{emptyMessage}</li>
          ) : matches.length === 0 ? (
            <li className={styles.message}>
              {query.trim()
                ? `No matches for "${query.trim()}"`
                : 'Everyone is already selected'}
            </li>
          ) : (
            matches.map((option, index) => (
              <li
                key={option.id}
                id={`${listboxId}-${option.id}`}
                role="option"
                aria-selected={index === highlight}
                className={
                  index === highlight
                    ? `${styles.option} ${styles.highlighted}`
                    : styles.option
                }
                // Keep focus in the input so the list does not close first.
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => add(option.id)}
                onMouseEnter={() => setHighlight(index)}
              >
                <span className={styles.optionLabel}>{option.label}</span>
                {option.note ? (
                  <span className={styles.optionNote}>{option.note}</span>
                ) : null}
              </li>
            ))
          )}
        </ul>
      ) : null}

      {hint ? <p className={styles.hint}>{hint}</p> : null}
    </div>
  );
}
