import type { ReactNode } from 'react'

export interface ToggleGroupOption<Value extends string> {
  value: Value
  label: string
  icon?: ReactNode
  count?: number
  countLabel?: string
}

interface ToggleGroupProps<Value extends string> {
  'aria-label': string
  className?: string
  value: Value
  options: ToggleGroupOption<Value>[]
  onValueChange: (value: Value) => void
}

/** A small, shadcn-style single-select toggle group built on native buttons. */
export function ToggleGroup<Value extends string>({
  'aria-label': ariaLabel,
  className = '',
  value,
  options,
  onValueChange,
}: ToggleGroupProps<Value>) {
  return (
    <div
      aria-label={ariaLabel}
      className={`toggle-group${className ? ` ${className}` : ''}`}
      role="group"
    >
      {options.map((option) => {
        const selected = value === option.value

        return (
          <button
            key={option.value}
            aria-pressed={selected}
            className="toggle-group__item"
            onClick={() => onValueChange(option.value)}
            type="button"
          >
            {option.icon}
            <span>{option.label}</span>
            {option.count !== undefined && (
              <span
                aria-label={option.countLabel}
                className="toggle-group__count"
              >
                {option.count}
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}
