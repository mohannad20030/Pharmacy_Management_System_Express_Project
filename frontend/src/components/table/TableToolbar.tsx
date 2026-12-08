import { Search } from 'lucide-react';
import { useId, type ReactNode } from 'react';
import { pluralize } from '../../utils/format';
import styles from './TableToolbar.module.css';

interface TableToolbarProps {
  query: string;
  onQueryChange: (query: string) => void;
  placeholder: string;
  /** Rows loaded on this page: the API has no search, so the search only covers these. */
  loadedCount: number;
  noun: string;
  end?: ReactNode;
}

export function TableToolbar({ query, onQueryChange, placeholder, loadedCount, noun, end }: TableToolbarProps) {
  const id = useId();
  return (
    <div className={styles.toolbar}>
      <div className={styles.search}>
        <Search aria-hidden />
        <label htmlFor={id} className="visually-hidden">
          {placeholder}
        </label>
        <input
          id={id}
          type="search"
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
          placeholder={placeholder}
          autoComplete="off"
          aria-describedby={`${id}-scope`}
        />
      </div>
      <span className={styles.scope} id={`${id}-scope`}>
        Searches the {pluralize(loadedCount, noun)} on this page
      </span>
      <span className={styles.spacer} />
      {end && <div className={styles.end}>{end}</div>}
    </div>
  );
}

interface FilterChip<T extends string> {
  value: T;
  label: string;
  count?: number;
}

interface FilterChipsProps<T extends string> {
  value: T;
  onChange: (value: T) => void;
  options: ReadonlyArray<FilterChip<T>>;
  label: string;
}

export function FilterChips<T extends string>({ value, onChange, options, label }: FilterChipsProps<T>) {
  return (
    <div className={styles.filters} role="group" aria-label={label}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          className={styles.chip}
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
        >
          {option.label}
          {option.count !== undefined && <span className={styles.count}>{option.count}</span>}
        </button>
      ))}
    </div>
  );
}

/** Case-insensitive match of a query against several fields of a row. */
export function matchesQuery(query: string, ...fields: Array<string | number | null | undefined>): boolean {
  const needle = query.trim().toLowerCase();
  if (!needle) return true;
  return fields.some((field) => field !== null && field !== undefined && String(field).toLowerCase().includes(needle));
}
