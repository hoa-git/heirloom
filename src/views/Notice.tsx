/** A full-width message for an empty or failed page: a handwritten headline, one plain line, one way forward. */
export function Notice({ title, children, action, tone = 'empty' }: {
  title: string; children?: React.ReactNode; action?: React.ReactNode; tone?: 'empty' | 'error'
}) {
  return (
    <div className={`notice ${tone}`} role={tone === 'error' ? 'alert' : undefined}>
      <span className="notice-mark" aria-hidden>❦</span>
      <p className="notice-title">{title}</p>
      {children && <p className="notice-body">{children}</p>}
      {action && <div className="notice-action">{action}</div>}
    </div>
  )
}
