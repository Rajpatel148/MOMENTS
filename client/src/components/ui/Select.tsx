import { useId, type ReactNode, type SelectHTMLAttributes } from 'react'
import { ChevronDown } from 'lucide-react'

export interface SelectOption {
  value: string
  label: string
}

interface SelectProps extends Omit<SelectHTMLAttributes<HTMLSelectElement>, 'children'> {
  label: string
  icon?: ReactNode
  options: SelectOption[]
  placeholder?: string
}

/** Styled native select with the compact shadcn-style label and field treatment. */
export function Select({
  label,
  icon,
  options,
  placeholder,
  className = '',
  id,
  ...props
}: SelectProps) {
  const generatedId = useId()
  const selectId = id ?? generatedId

  return (
    <label className={`dashboard-control${className ? ` ${className}` : ''}`} htmlFor={selectId}>
      <span className="dashboard-control__label">
        {icon}
        {label}
      </span>
      <span className="dashboard-control__field-wrap">
        <select className="dashboard-control__field" id={selectId} {...props}>
          {placeholder && <option value="">{placeholder}</option>}
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <ChevronDown aria-hidden="true" className="dashboard-control__chevron" size={16} />
      </span>
    </label>
  )
}
