import { createContext, useContext, useRef, useState } from 'react'
import { Award, ArrowDownLeft, ArrowUpRight, Landmark, Wallet } from 'lucide-react'
import { summarizeSandbox, type SandboxState } from '../../game/sandbox'
import { savingsCrest, transferFunds, walletSummary, type transferHistory } from '../../game/wallet'
import { sandboxDollars as money } from '../../lib/finance'
import { LocationScene } from '../ui/LocationScene'
import { AnimatedCurrency } from '../ui/AnimatedCurrency'
import { FernButton, MoneyRow } from '../ui/Fernwood'

type Direction = 'deposit' | 'withdraw'
export const WalletContext = createContext<{
  awards: string[]
  history: ReturnType<typeof transferHistory>
  post: (expected: SandboxState, direction: Direction, amount: number) => boolean
} | null>(null)

export function Stamps() {
  const wallet = useContext(WalletContext)
  if (!wallet) return null
  return <section className="fern-ledger">
    <h3>Milestone stamps</h3>
    <div className="fern-stamps">{wallet.awards.map(award =>
      <span key={award}><Award size={19} aria-hidden="true" />{award}</span>)}</div>
    {!wallet.awards.length && <p>Open a bank account to earn your first stamp.</p>}
  </section>
}

export function WalletPage({run, visit}: {run: SandboxState, visit: () => void}) {
  const w = walletSummary(run)
  const totals = summarizeSandbox(run)
  const history = useContext(WalletContext)?.history ?? []
  const shortfall = w.gap > 0
  return <section className="fern-wallet">
    <div className="billfold" data-shortfall={shortfall}>
      <div>
        <span><Wallet size={17} />{shortfall ? 'Short on bills' : 'Safe to spend'}</span>
        <strong>{money(shortfall ? w.gap : w.safe)}</strong>
      </div>
      <FernButton tone="gold" onClick={visit}><Landmark size={16}/>Visit bank</FernButton>
    </div>
    <div className="wallet-totals">
      <MoneyRow label="Checking" amount={w.checking}/>
      <MoneyRow label="Savings" amount={w.savings}/>
      <MoneyRow label="Net worth" amount={totals.netWorth}/>
    </div>
    <div className="fern-ledger bank-statement" aria-label="Fernwood Island Bank monthly statement">
      <h3>Next month</h3>
      <MoneyRow label="Checking" amount={w.checking}/>
      <MoneyRow label="Living and recurring costs" amount={-w.baseExpenses}/>
      {w.carCosts > 0 && <MoneyRow label="Vehicle upkeep" amount={-w.carCosts}/>}
      {w.carPayment > 0 && <MoneyRow label="Car payment" amount={-w.carPayment}/>}
      {w.installments > 0 && <MoneyRow label="Event installments" amount={-w.installments}/>}
      <MoneyRow label="Safe to spend" amount={w.safe} highlight/>
      {w.gap > 0 && <p className="fern-warning">{money(w.gap)} short before income.</p>}
      <p>Safe to spend reserves next month’s bills before income arrives.</p>
      {run.events.pending.length > 0 && <p>Open event choices may change these estimates.</p>}
      <MoneyRow label="Expected income" amount={w.income}/>
      <MoneyRow label="Projected closing checking" amount={w.projected}/>
      <MoneyRow label="Monthly cash flow" amount={totals.cashFlow}/>
    </div>
    <section className="fern-ledger bank-statement">
      <div className="bank-statement-head">
        <h3>Transfer history</h3>
        <span className="diegetic-stamp is-teal">{history.length} Teller Slip{history.length === 1 ? '' : 's'}</span>
      </div>
      {!history.length && <p>Deposits and withdrawals on this path will appear here.</p>}
      {history.map(({month,direction,amount},i)=><div key={i} className="teller-slip-row">
        <MoneyRow label={'Month '+month+(direction==='deposit'?' · Checking → Savings':' · Savings → Checking')} amount={amount}/>
      </div>)}
    </section>
    <Stamps/>
  </section>
}

export function BankDesk({run, open, wallet}: {run:SandboxState,open?:()=>void,wallet:()=>void}) {
  const bank = useContext(WalletContext)
  const [draft,setDraft] = useState<{source: SandboxState, direction:Direction, input:string, warning:boolean} | null>(null)
  const [receipt,setReceipt] = useState<{direction:Direction,amount:number} | null>(null)
  const input = useRef<HTMLInputElement>(null)
  const tools = useRef<HTMLDivElement>(null)
  const locked = !run.unlockedAssets.bank
  const earned = bank?.awards.includes(savingsCrest)
  const deposit = draft?.direction === 'deposit'
  const balance = Math.max(0,deposit ? run.checking : run.profile.savings)
  const amount = Number(draft?.input)
  const preview = draft && draft.source===run && transferFunds(run,draft.direction,amount)
  const w = walletSummary(preview || run)
  const risky = deposit && w.gap>0
  function start(direction:Direction) {
    setDraft({source:run,direction,input:'',warning:false})
    setReceipt(null)
    requestAnimationFrame(()=>input.current?.focus())
  }
  function finish() {
    setDraft(null)
    requestAnimationFrame(()=>{
      tools.current?.querySelector('button')?.focus({preventScroll:true})
      tools.current?.scrollIntoView({block:'start'})
    })
  }
  function submit() {
    if (!draft || !preview) return
    if (risky && !draft.warning) {
      setDraft({...draft,warning:true})
      requestAnimationFrame(()=>{
        const adjust = tools.current?.querySelector<HTMLButtonElement>('[data-adjust]')
        adjust?.focus({preventScroll:true})
        adjust?.scrollIntoView({block:'center'})
      })
      return
    }
    if (bank?.post(draft.source,draft.direction,amount)) {
      setReceipt({direction:draft.direction,amount})
      finish()
    }
  }
  const actions = locked ? [{label:'Open account',onClick:()=>open?.()}] :
    [{label:'Deposit',onClick:()=>start('deposit')},{label:'Withdraw',onClick:()=>start('withdraw')}]
  return <div className="fern-bank" ref={tools} data-transferring={!!draft}>
    <LocationScene place="bank" actions={draft ? [] : actions} collapsed={!!draft}
      savings={run.profile.savings} earned={earned}/>
    {!locked && <>
      <div className="fern-balances">
        <div>Checking<AnimatedCurrency value={run.checking}/></div>
        <div>Savings<AnimatedCurrency value={run.profile.savings}/></div>
      </div>
      {earned && !draft &&
        <div className="fern-stamps"><span><Award size={17}/> Savings crest · $3,000 reached</span></div>}
      {draft ? <form className="fern-ledger teller-form" onSubmit={e=>{e.preventDefault();submit()}}>
        <h3><Landmark size={17} aria-hidden="true" /> {deposit?'Deposit to savings':'Withdraw to checking'}</h3>
        <label htmlFor="bank-amount">Amount in dollars · {money(balance)} available</label>
        <div className="fern-actions">
          <input ref={input} id="bank-amount" inputMode="decimal" type="number" step=".01" min=".01"
            placeholder="0.00" required value={draft.input} onChange={e=>setDraft({...draft,input:e.target.value,warning:false})}/>
          <FernButton onClick={()=>setDraft({...draft,input:String(balance),warning:false})}>Max</FernButton>
        </div>
        {draft.source!==run ? <p role="alert">Balances changed. Cancel and review a new transfer.</p> :
          !preview && draft.input && <p role="alert">Enter a positive amount up to {money(balance)} with at most two decimal places.</p>}
        {preview && <div aria-live="polite">
          <MoneyRow label="Checking after" amount={w.checking}/>
          <MoneyRow label="Savings after" amount={w.savings}/>
          <MoneyRow label="Safe to spend after" amount={w.safe} highlight/>
          {draft.warning && risky && <div className="fern-warning" role="alert">
            <strong>Upcoming expense shortfall</strong>
            <p>{money(w.checking)} left for {money(w.expenses)} in scheduled expenses.
              You’d be {money(w.gap)} short before income.</p>
          </div>}
        </div>}
        <div className="fern-actions">
          <FernButton onClick={finish}>Cancel</FernButton>
          {draft.warning && <FernButton data-adjust onClick={()=>{
            setDraft({...draft,warning:false});input.current?.select()
          }}>Adjust amount</FernButton>}
          <FernButton type="submit" tone={risky?'gold':'green'} disabled={!preview}>
            {risky ? draft.warning?'Transfer anyway':'Review transfer':'Confirm transfer'}
          </FernButton>
        </div>
      </form> : <>
        {receipt && <div role="status" className={'fern-receipt '+receipt.direction}>
          <span aria-hidden="true" className="fern-coin">$</span>
          {money(receipt.amount)} {receipt.direction==='deposit'?'deposited into savings':'withdrawn to checking'} · Net worth unchanged
        </div>}
        <MoneyRow label="Safe to spend" amount={w.safe} highlight/>
        {w.gap>0 && <p className="fern-warning">{money(w.gap)} short before income.</p>}
        <div className="fern-actions">
          <FernButton tone="green" onClick={actions[0].onClick}><ArrowDownLeft size={16}/>Deposit</FernButton>
          <FernButton onClick={actions[1].onClick}><ArrowUpRight size={16}/>Withdraw</FernButton>
          <FernButton tone="gold" onClick={wallet}>Wallet</FernButton>
        </div>
      </>}
    </>}
  </div>
}
