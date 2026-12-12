import { useId, type InputHTMLAttributes } from 'react'

interface TextInputProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string
  helperText?: string
  error?: string
}

function TextInput({
  id,
  label,
  helperText,
  error,
  className = '',
  disabled = false,
  'aria-describedby': describedBy,
  ...props
}: TextInputProps) {
  const generatedId = useId()
  const inputId = id ?? generatedId
  const message = error || helperText
  const messageId = message ? `${inputId}-message` : undefined
  const ariaDescribedBy = [describedBy, messageId].filter(Boolean).join(' ')

  return (
    <div className="field-group">
      <label className="label" htmlFor={inputId}>
        {label}
      </label>
      <input
        {...props}
        id={inputId}
        className={`input-field${className ? ` ${className}` : ''}`}
        disabled={disabled}
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={ariaDescribedBy || undefined}
      />
      {message && (
        <span
          id={messageId}
          className={`field-message${error ? ' field-message--error' : ''}`}
          role={error ? 'alert' : undefined}
        >
          {message}
        </span>
      )}
    </div>
  )
}

export default TextInput
