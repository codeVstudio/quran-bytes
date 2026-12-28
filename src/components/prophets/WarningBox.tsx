import { AlertTriangleIcon } from './ProphetIcons'

export interface WarningBoxProps {
  title: string
  message: string
}

export function WarningBox({ title, message }: WarningBoxProps) {
  return (
    <div role="note" className="qb-notice">
      <div className="flex items-start gap-3">
        <span className="mt-0.5 shrink-0" style={{ color: 'var(--gold-text)' }}>
          <AlertTriangleIcon className="w-5 h-5" />
        </span>
        <div>
          <h3 className="qb-notice-title">{title}</h3>
          <p className="qb-notice-body">{message}</p>
        </div>
      </div>
    </div>
  )
}

export default WarningBox
