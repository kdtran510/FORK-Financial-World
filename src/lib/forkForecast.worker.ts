import { forecastPair, type PairedRequest } from './forkForecast.ts'

self.addEventListener('message', ({ data }: MessageEvent<PairedRequest>) => {
  self.postMessage(forecastPair(data))
})
