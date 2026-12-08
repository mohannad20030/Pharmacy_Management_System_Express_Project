import { Check, ChevronsUpDown, Search, X } from 'lucide-react';
import { useId, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import styles from './Combobox.module.css';

interface ComboboxProps<T> {
  id: string;
  options: readonly T[];
  value: T | null;
  onChange: (option: T | null) => void;
  getKey: (option: T) => string | number;
  getLabel: (option: T) => string;
  /** Extra text the search matches against (phone numbers, ids...). */
  getSearchText?: (option: T) => string;
  renderOption?: (option: T) => ReactNode;
  isOptionDisabled?: (option: T) => boolean;
  placeholder?: string;
  emptyMessage?: string;
  invalid?: boolean;
  disabled?: boolean;
  describedBy?: string;
  onBlur?: () => void;
  /** Options rendered at once; typing narrows the rest. */
  maxVisible?: number;
}

/** Searchable select (WAI-ARIA combobox pattern) for long lists such as customers and medicines. */
export function Combobox<T>({
  id,
  options,
  value,
  onChange,
  getKey,
  getLabel,
  getSearchText,
  renderOption,
  isOptionDisabled,
  placeholder = 'Search…',
  emptyMessage = 'No matches',
  invalid,
  disabled,
  describedBy,
  onBlur,
  maxVisible = 60,
}: ComboboxProps<T>) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState<string | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const listboxId = useId();

  const matches = useMemo(() => {
    const needle = (query ?? '').trim().toLowerCase();
    if (!needle) return options;
    return options.filter((option) =>
      `${getLabel(option)} ${getSearchText?.(option) ?? ''}`.toLowerCase().includes(needle),
    );
  }, [options, query, getLabel, getSearchText]);

  const visible = matches.slice(0, maxVisible);
  const selectedKey = value ? getKey(value) : null;

  const openList = () => {
    if (disabled) return;
    setOpen(true);
    const selectedIndex = visible.findIndex((option) => getKey(option) === selectedKey);
    setActiveIndex(selectedIndex >= 0 ? selectedIndex : 0);
  };

  const closeList = () => {
    setOpen(false);
    setQuery(null);
  };

  const select = (option: T) => {
    if (isOptionDisabled?.(option)) return;
    onChange(option);
    closeList();
  };

  const scrollIntoView = (index: number) => {
    listRef.current?.querySelector(`[data-index="${index}"]`)?.scrollIntoView({ block: 'nearest' });
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (!open) {
        openList();
        return;
      }
      const step = event.key === 'ArrowDown' ? 1 : -1;
      const next = Math.min(visible.length - 1, Math.max(0, activeIndex + step));
      setActiveIndex(next);
      scrollIntoView(next);
    } else if (event.key === 'Enter') {
      if (open && visible[activeIndex]) {
        event.preventDefault();
        select(visible[activeIndex]);
      }
    } else if (event.key === 'Escape') {
      if (open) {
        event.preventDefault();
        event.stopPropagation(); // keep an enclosing dialog open
        closeList();
      }
    } else if (event.key === 'Tab') {
      closeList();
    }
  };

  const activeOption = open ? visible[activeIndex] : undefined;

  return (
    <div className={styles.root}>
      <div className={styles.control} data-invalid={invalid || undefined} data-disabled={disabled || undefined}>
        <Search className={styles.searchIcon} aria-hidden />
        <input
          ref={inputRef}
          id={id}
          className={styles.input}
          role="combobox"
          aria-expanded={open}
          aria-controls={listboxId}
          aria-autocomplete="list"
          aria-activedescendant={activeOption ? `${listboxId}-${getKey(activeOption)}` : undefined}
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy}
          autoComplete="off"
          spellCheck={false}
          placeholder={placeholder}
          disabled={disabled}
          value={query ?? (value ? getLabel(value) : '')}
          onChange={(event) => {
            setQuery(event.target.value);
            setActiveIndex(0);
            setOpen(true);
          }}
          onFocus={(event) => event.target.select()}
          onClick={openList}
          onKeyDown={onKeyDown}
          onBlur={() => {
            closeList();
            onBlur?.();
          }}
        />
        {value && !disabled ? (
          <button
            type="button"
            className={styles.iconButton}
            aria-label="Clear selection"
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => {
              onChange(null);
              setQuery(null);
              inputRef.current?.focus();
            }}
          >
            <X aria-hidden />
          </button>
        ) : (
          <button
            type="button"
            className={styles.iconButton}
            aria-label="Show options"
            tabIndex={-1}
            disabled={disabled}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => {
              if (open) closeList();
              else openList();
              inputRef.current?.focus();
            }}
          >
            <ChevronsUpDown aria-hidden />
          </button>
        )}
      </div>

      {open && (
        <ul
          ref={listRef}
          id={listboxId}
          role="listbox"
          className={styles.listbox}
          onMouseDown={(event) => event.preventDefault() /* keep focus in the input */}
        >
          {visible.length === 0 ? (
            <li className={styles.empty} role="presentation">
              {emptyMessage}
            </li>
          ) : (
            visible.map((option, index) => {
              const key = getKey(option);
              const selected = key === selectedKey;
              const optionDisabled = isOptionDisabled?.(option) ?? false;
              return (
                <li
                  key={key}
                  id={`${listboxId}-${key}`}
                  role="option"
                  aria-selected={selected}
                  aria-disabled={optionDisabled || undefined}
                  data-active={index === activeIndex || undefined}
                  data-index={index}
                  className={styles.option}
                  onMouseEnter={() => setActiveIndex(index)}
                  onClick={() => select(option)}
                >
                  <div className={styles.optionBody}>{renderOption ? renderOption(option) : getLabel(option)}</div>
                  {selected && <Check className={styles.check} aria-hidden />}
                </li>
              );
            })
          )}
          {matches.length > visible.length && (
            <li className={styles.more} role="presentation">
              Showing {visible.length} of {matches.length}. Keep typing to narrow the list.
            </li>
          )}
        </ul>
      )}
    </div>
  );
}
