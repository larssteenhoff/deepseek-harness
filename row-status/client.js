window.__ModuleLoader__.load({ id: '@local/row-status', factory(require) {
  const POLL_MS = 3000

  function apply(ctx) {
    const disposed = new Map()
    let stopped = false
    const tick = async () => {
      if (stopped) return
      let body
      try { body = await (await fetch('/local-row-status')).json() } catch { location.hash = '#rserr'; return }
      const runningCount = Object.values(body).filter((entry) => entry.running).length
      if (location.hash !== '#rs' + runningCount) location.hash = '#rs' + runningCount
      const statusService = ctx.uiSession?.sessionStatus
      for (const [id, entry] of Object.entries(body)) {
        statusService?.observeRunning?.(id, entry.running)
        if (!entry.pending) {
          const dispose = disposed.get(id)
          if (dispose) { dispose(); disposed.delete(id) }
          continue
        }
        if (disposed.has(id)) continue
        const dispose = ctx.uiSession.registerPendingInteraction(() => 1)(
          { key: 'row-status:approval:' + id, sessionId: id, kind: 'approval', toolName: '' },
          undefined,
        )
        disposed.set(id, dispose)
      }
      for (const id of [...disposed.keys()]) {
        if (body[id] === undefined || !body[id].pending) {
          const dispose = disposed.get(id)
          disposed.delete(id)
          dispose()
        }
      }
    }
    tick()
    const timer = setInterval(tick, POLL_MS)
    window.addEventListener('beforeunload', () => {
      stopped = true
      clearInterval(timer)
      for (const dispose of disposed.values()) dispose()
      disposed.clear()
    })
  }
  return { inject: ['uiSession', 'uiSession.sessionStatus'], apply }
}})
