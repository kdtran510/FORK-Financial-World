import { forecastSandboxOutlook } from './sandboxOutlook'
import type { SandboxOutlookOptions } from './sandboxOutlook'

self.addEventListener('message', ({ data }: MessageEvent<SandboxOutlookOptions>) => {
  self.postMessage(forecastSandboxOutlook(data))
})
