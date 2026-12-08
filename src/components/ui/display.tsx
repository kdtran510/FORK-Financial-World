import type { LucideIcon } from 'lucide-react'

export function IconTile({ icon: Icon, tone = 'green' }: { icon: LucideIcon; tone?: string }) {
  return <span className={'icon-tile tone-' + tone}><Icon size={15} aria-hidden="true" /></span>
}

export function Progress({ value, label, tone = 'green' }: { value: number; label: string; tone?: string }) {
  return <progress className={'meter tone-' + tone} aria-label={label} max={100} value={value} />
}
