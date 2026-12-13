import { useEffect, useState } from 'react'
import type { SandboxState } from '../../game/sandbox.ts'
import { emptyEventCollection, EVENT_COLLECTION_KEY, getRunCollection, mergeEventCollections, parseEventCollection } from './eventCollection.ts'
import type { EventCollection } from './eventCollection.ts'

export type EventCollectionStatus = {
  progress: EventCollection
  sessionOnly: boolean
}

function loadCollection(): EventCollectionStatus {
  try {
    return { progress: parseEventCollection(window.localStorage.getItem(EVENT_COLLECTION_KEY)), sessionOnly: false }
  } catch {
    return { progress: emptyEventCollection, sessionOnly: true }
  }
}

export function useEventCollection(run: SandboxState | null): EventCollectionStatus {
  const [stored, setStored] = useState(loadCollection)
  const runEvents = run?.events
  const currentProgress = getRunCollection(runEvents)
  const progress = mergeEventCollections(stored.progress, currentProgress)

  useEffect(() => {
    function readStorage(event: StorageEvent) {
      if (event.key !== null && event.key !== EVENT_COLLECTION_KEY) return
      setStored(loadCollection())
    }
    window.addEventListener('storage', readStorage)
    return () => window.removeEventListener('storage', readStorage)
  }, [])

  useEffect(() => {
    if (!runEvents) return
    const earned = getRunCollection(runEvents)
    const available = loadCollection()
    const next = mergeEventCollections(stored.progress, mergeEventCollections(available.progress, earned))
    const nextJson = JSON.stringify(next)
    let sessionOnly = available.sessionOnly
    if (!sessionOnly && nextJson !== JSON.stringify(available.progress)) {
      try {
        window.localStorage.setItem(EVENT_COLLECTION_KEY, nextJson)
      } catch {
        sessionOnly = true
      }
    }
    if (sessionOnly !== stored.sessionOnly || nextJson !== JSON.stringify(stored.progress)) {
      setStored({ progress: next, sessionOnly })
    }
  }, [runEvents, stored])

  return { progress, sessionOnly: stored.sessionOnly }
}
