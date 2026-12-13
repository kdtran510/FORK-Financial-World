import type { SandboxState } from '../sandbox.ts'

export function sceneFromRun(run: SandboxState) {
  const laptop = run.events.receipts.filter(r=>r.eventId==='laptop-breakdown').at(-1)?.choiceId
  return {car:run.car ? run.car.name ?? 'Car' : undefined, housing:run.profile.student?.housingStyle, laptop:laptop==='borrow'?null:laptop}
}
