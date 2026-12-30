import { Listbox, ListboxButton, ListboxOption, ListboxOptions } from '@headlessui/react';

interface SelectOption {
  value: string;
  label: string;
}

interface SelectProps {
  options: SelectOption[];
  value: string;
  onChange: (value: string) => void;
  /** Read out before the chosen option, for dropdowns whose text doesn't say what they are for */
  label?: string;
  size?: 'sm' | 'md';
  disabled?: boolean;
  className?: string;
}

const buttonSizes = {
  sm: 'gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium',
  md: 'gap-3 rounded-xl px-4 py-2 text-sm bg-surface',
};

export default function Select({
  options,
  value,
  onChange,
  label,
  size = 'md',
  disabled = false,
  className = '',
}: SelectProps) {
  const selectedLabel = options.find((opt) => opt.value === value)?.label ?? '';

  return (
    <Listbox value={value} onChange={onChange} disabled={disabled}>
      <ListboxButton
        aria-label={label ? `${label}: ${selectedLabel}` : undefined}
        className={`group inline-flex shrink-0 items-center justify-between border border-warmgray-border font-body text-charcoal transition-colors hover:border-warmgray focus:outline-none data-[focus]:border-terracotta data-[open]:border-terracotta data-[disabled]:cursor-not-allowed data-[disabled]:opacity-50 data-[disabled]:hover:border-warmgray-border ${buttonSizes[size]} ${className}`}
      >
        <span className="truncate">{selectedLabel}</span>
        <svg
          className="h-3 w-3 shrink-0 text-warmgray transition-transform duration-150 group-data-[open]:rotate-180 group-data-[open]:text-terracotta"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M6 9l6 6 6-6" />
        </svg>
      </ListboxButton>

      <ListboxOptions
        anchor={{ to: 'bottom start', gap: 6, padding: 12 }}
        modal={false}
        transition
        className="z-50 min-w-[var(--button-width)] max-w-[18rem] !max-h-72 overflow-y-auto [&::-webkit-scrollbar-track]:bg-transparent rounded-xl border border-warmgray-border bg-surface p-1 font-body text-charcoal shadow-warm-lg transition duration-100 ease-out focus:outline-none data-[closed]:-translate-y-1 data-[closed]:opacity-0 motion-reduce:transition-none"
      >
        {options.map((opt) => (
          <ListboxOption
            key={opt.value}
            value={opt.value}
            className="group flex cursor-pointer select-none items-center justify-between gap-4 rounded-lg px-3 py-2 text-sm data-[focus]:bg-peach data-[selected]:font-medium data-[selected]:text-terracotta"
          >
            <span className="truncate">{opt.label}</span>
            <svg
              className="invisible h-4 w-4 shrink-0 group-data-[selected]:visible"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M5 13l4 4L19 7" />
            </svg>
          </ListboxOption>
        ))}
      </ListboxOptions>
    </Listbox>
  );
}
