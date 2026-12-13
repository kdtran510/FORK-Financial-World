import type { ButtonHTMLAttributes } from 'react'
import { sandboxDollars } from '../../lib/finance'

export function FernButton({tone='cream',className='',...props}: ButtonHTMLAttributes<HTMLButtonElement> & {
  tone?: 'green'|'cream'|'gold'
}) {
  return <button type="button" className={'fern-btn '+className} data-tone={tone} {...props}/>
}

export function MoneyRow({label,amount,highlight}: {label:string,amount:number,highlight?:boolean}) {
  return <div className={'fern-line'+(highlight?' fern-highlight':'')}>
    <span>{label}</span><strong>{sandboxDollars(amount || 0)}</strong>
  </div>
}
