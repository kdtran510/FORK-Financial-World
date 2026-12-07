export type LandmarkId = 'house' | 'car' | 'bank' | 'tree' | 'player'

export type Landmark = {
  name: string
  category: string
  stats: [string, string][]
  lesson: string
  explanation: string
  action: string
}
