import type { ButtonHTMLAttributes } from 'react'
import AppLoader from '../common/AppLoader'

type ButtonVariant = 'primary' | 'secondary' | 'accent' | 'danger'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  loading?: boolean
  loadingLabel?: string
}

const buttonClasses: Record<ButtonVariant, string> = {
  primary: 'primary-button',
  secondary: 'secondary-button',
  accent: 'accent-button',
  danger: 'danger-button',
}

function Button({
  variant = 'primary',
  loading = false,
  loadingLabel = 'Loading',
  disabled = false,
  type = 'button',
  className = '',
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      {...props}
      className={`${buttonClasses[variant]}${className ? ` ${className}` : ''}`}
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
    >
      {loading && <AppLoader label={loadingLabel} />}
      {children}
    </button>
  )
}

export default Button
