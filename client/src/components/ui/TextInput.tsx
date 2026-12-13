import { useId, type InputHTMLAttributes } from "react";

interface TextInputProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  helperText?: string;
  error?: string;
}

function TextInput({
  id,
  label,
  helperText,
  error,
  className = "",
  placeholder = "Enter your details",
  disabled = false,
  "aria-describedby": describedBy,
  ...props
}: TextInputProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;

  const message = error || helperText;
  const messageId = message ? `${inputId}-message` : undefined;

  const ariaDescribedBy = [describedBy, messageId].filter(Boolean).join(" ");

  return (
    <div className="flex w-full flex-col gap-2">
      <label
        htmlFor={inputId}
        className="text-sm font-medium text-gray-800 dark:text-gray-200"
      >
        {label}
      </label>

      <input
        {...props}
        id={inputId}
        disabled={disabled}
        placeholder={placeholder}
        aria-invalid={error ? "true" : undefined}
        aria-describedby={ariaDescribedBy || undefined}
        className={`
          w-full rounded-xl border px-4 py-3
          text-sm text-gray-900 dark:text-white
          bg-white dark:bg-[#1F1F1F]
          border-gray-300 dark:border-[#333333]
          placeholder:text-gray-400 dark:placeholder:text-[#858585]
          outline-none transition-all duration-200
          hover:border-gray-400 dark:hover:border-[#555555]
          focus:border-gray-900 dark:focus:border-white
          focus:ring-2 focus:ring-gray-900/10 dark:focus:ring-white/10
          disabled:cursor-not-allowed
          disabled:bg-gray-100 dark:disabled:bg-[#181818]
          disabled:opacity-60
          ${error ? "border-red-500 dark:border-red-500 focus:border-red-500 dark:focus:border-red-500 focus:ring-red-500/10" : ""}
          ${className}
        `}
      />
    </div>
  );
}

export default TextInput;
