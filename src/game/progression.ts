export function literacy(completed: ReadonlyArray<{ xp: number }>) {
  const xp = completed.reduce((sum, activity) => sum + activity.xp, 0)
  const xpPerLevel = 200
  return { xp, level: Math.floor(xp / xpPerLevel) + 1, earned: xp % xpPerLevel, xpPerLevel }
}
