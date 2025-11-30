// remote/src/bus.ts
export type BusMsg = {
  type: string
  payload?: any
  ts?: number
  id?: string
}

const CHANNEL_NAME = 'mfe-bus-v1'

// Require `type` to be present here — callers should always supply it
function makeMsg(partial: Partial<BusMsg> & { type: string }): BusMsg {
  return { ts: Date.now(), id: Math.random().toString(36).slice(2, 9), ...partial }
}

export function createBus() {
  if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
    const bc = new BroadcastChannel(CHANNEL_NAME)
    return {
      postMessage(msg: Partial<BusMsg> & { type: string }) { try { bc.postMessage(makeMsg(msg)); } catch {} },
      addEventListener(kind: 'message', cb: (ev: MessageEvent) => void) { bc.addEventListener(kind, cb as any) },
      removeEventListener(kind: 'message', cb: (ev: MessageEvent) => void) { bc.removeEventListener(kind, cb as any) },
      close() { try { bc.close(); } catch {} }
    } as const
  }

  return {
    postMessage(msg: Partial<BusMsg> & { type: string }) {
      try {
        const payload = JSON.stringify(makeMsg(msg))
        localStorage.setItem(CHANNEL_NAME, payload)
        localStorage.removeItem(CHANNEL_NAME)
      } catch {}
    },
    addEventListener(_: 'message', cb: (ev: MessageEvent) => void) {
      const handler = (e: StorageEvent) => {
        if (e.key !== CHANNEL_NAME || !e.newValue) return
        try { cb({ data: JSON.parse(e.newValue) } as MessageEvent) } catch {}
      }
      window.addEventListener('storage', handler)
      ;(cb as any).__mfe_storage_handler = handler
    },
    removeEventListener(_: 'message', cb: (ev: MessageEvent) => void) {
      const handler = (cb as any).__mfe_storage_handler
      if (handler) window.removeEventListener('storage', handler)
    },
    close() {}
  } as const
}
