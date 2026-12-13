export function interruptedTurn(events, floor) {
  for (let i=events.length-1;i>=0;i--) {
    const event=events[i]
    if(event.seq < floor) break
    if(event.type==='turn/end') {
      const r=event.data.reason
      return r.kind==='interrupted' || (r.kind==='aborted' && r.reason?.kind==='disposed') ? event.seq : null
    }
    if(event.type==='turn/start' || event.type==='user/message' ||
      (event.type==='agent/inbox/spliced' && event.data.inserted?.length)) break
  }
  return null
}
export function recover(agent, prior, boot, enabled) {
  if(!enabled || !prior || prior.id!==agent.id || prior.boot===boot ||
    agent.status!=='idle' || agent.inbox.nextTurn.length || agent.inbox.nextStep.length) return false
  return interruptedTurn(agent.session.snapshotEvents(prior.floor), prior.floor)!==null
}
