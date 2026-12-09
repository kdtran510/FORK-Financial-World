import { buildStudentProfile } from './collegeTimeline.ts'
import type { SandboxProfile } from './sandbox.ts'

export type SandboxPreset = {
  id: string
  name: string
  tagline: string
  tone: 'cyan' | 'green' | 'gold'
  profile: SandboxProfile
}

export const sandboxPresets: readonly SandboxPreset[] = [
  {
    id: 'campus-work-study',
    name: 'Campus Work-Study',
    tagline: 'Freshman · Dorm life, part-time campus job, modest loans',
    tone: 'green',
    profile: buildStudentProfile({
      gradeYear: 'freshman',
      schoolType: 'in_state',
      degreeTrack: 'stem',
      housingStyle: 'dorm',
    }),
  },
  {
    id: 'commuter-student',
    name: 'Commuter Student',
    tagline: 'Freshman · Living at home, community college, low debt',
    tone: 'cyan',
    profile: buildStudentProfile({
      gradeYear: 'freshman',
      schoolType: 'community',
      degreeTrack: 'business',
      housingStyle: 'commuter',
    }),
  },
  {
    id: 'off-campus-junior',
    name: 'Off-Campus Junior',
    tagline: 'Junior · Shared apartment, 24 mo to graduation',
    tone: 'gold',
    profile: buildStudentProfile({
      gradeYear: 'junior',
      schoolType: 'out_of_state',
      degreeTrack: 'humanities',
      housingStyle: 'shared_apt',
    }),
  },
]
