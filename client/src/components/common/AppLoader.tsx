export type AppLoaderSize = 'inline' | 'section'

function AppLoader({
  label = 'Loading',
  size = 'inline',
}: {
  label?: string
  size?: AppLoaderSize
}) {
  return (
    <span
      className={`app-loader app-loader--${size}`}
      role="status"
      aria-live="polite"
      aria-label={label}
    >
      <span className="app-loader__blobs" aria-hidden="true">
        <span />
        <span />
        <span />
      </span>
      <span className="sr-only">{label}</span>
    </span>
  )
}

export default AppLoader
