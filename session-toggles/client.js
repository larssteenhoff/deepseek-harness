window.__ModuleLoader__.load({ id: '@local/session-toggles', factory(require) {
  const React = require('react')
  const h = React.createElement
  const pref = 'dsh-composer-predictions.enabled'
  const empty = { subscribe: () => () => {}, getSnapshot: () => undefined }
  function useStore(store) {
    return React.useSyncExternalStore(fn => store.subscribe(fn), () => store.getSnapshot())
  }
  function subscribePref(fn) {
    const refresh = () => queueMicrotask(fn)
    window.addEventListener('storage', fn)
    window.addEventListener('click', refresh)
    return () => { window.removeEventListener('storage', fn); window.removeEventListener('click', refresh) }
  }
  function row(label, short, on, wide, click, disabled, detail) {
    return h('button', { type:'button', 'data-wide':String(wide), role:'switch', 'aria-label':label, 'aria-checked':on,
      title:detail, disabled, onClick:click, className:'session-toggle' },
      wide ? label : short, h('span', { 'aria-hidden':true, className:'session-toggle-track' }))
  }
  function apply(ctx) {

    function Toggles({wide}) {
      const list = useStore(ctx.sessions.list)
      const panel = useStore(ctx.layout.panelInfo)
      const active = !panel.activePanelId && Object.values(list.byId).find(s => s.retainedBy.mainView > 0)
      const session = active && ctx.sessions.binding(active.id)?.session
      const id=session && active.id
      const [settings,setSettings]=React.useState(null)
      const [pending,setPending]=React.useState(false)
      const [error,setError]=React.useState('')
      const current=React.useRef(null)
      current.current=id
      const revision=React.useRef(0)
      const url='/local-session-toggles?id='+encodeURIComponent(id)
      React.useEffect(()=>{
        let cancelled=false,focused=false,timer
        setSettings(null);setError('');setPending(false)
        if(!id)return
        const update=async()=>{
          const rev=revision.current
          try{
            const r=await fetch(url+(focused?'':'&op=focus'),{method:focused?'GET':'POST'})
            if(!r.ok)throw Error('Chat controls unavailable ('+r.status+')')
            const data=await r.json()
            if(!cancelled && rev===revision.current){setSettings({...data,id});setError('');focused=true}
          }catch(e){if(!cancelled)setError(e.message)}
          if(!cancelled)timer=setTimeout(update,focused?4000:1000)
        }
        update()
        return ()=>{cancelled=true;clearTimeout(timer)}
      },[id])
      const ready=settings?.id===id && !!id
      const toggle=async(key)=>{
        if(!ready||pending)return
        revision.current++;setPending(true)
        try{
          const r=await fetch(url+'&op='+key+'&on='+!settings[key],{method:'POST'})
          if(!r.ok)throw Error('Could not update this chat')
          const data=await r.json()
          if(current.current===id){setSettings({...data,id});setError('')}
        }catch(e){if(current.current===id)setError(e.message)}
        finally{revision.current++;if(current.current===id)setPending(false)}
      }
      const enabled = React.useSyncExternalStore(subscribePref, () => localStorage.getItem(pref) !== 'false')
      return h('div', { className:'session-toggle-stack' },
        row('Auto Suggest','AS',enabled,wide,() => {
          localStorage.setItem(pref,String(!enabled))
          window.dispatchEvent(new StorageEvent('storage',{ key:pref,newValue:String(!enabled),storageArea:localStorage }))
        },false,'Suggest the next prompt while Harness works and after it replies. Press Tab to use it.'),
        row('Auto Continue','CC',ready && settings.resume,wide,()=>toggle('resume'),
          !ready||pending,'Resume an active goal or an interrupted reply when this chat reopens'),
        ready && settings.report && h('details',{className:'session-code-report'},h('summary',null,wide?'Code review · Turn '+settings.report.turn:'Review'),
          h('div',null,settings.report.text)),
        error && h('small',{role:'alert'},error))

    }
    function ComposerGoal({sessionId}) {
      const [state,setState]=React.useState(null)
      const [busy,setBusy]=React.useState(false)
      const [error,setError]=React.useState('')
      const version=React.useRef(0)
      const url='/local-session-toggles?id='+encodeURIComponent(sessionId)+'&view=goal'
      React.useEffect(()=>{
        let cancelled=false,timer
        async function read(){
          const stamp=version.current
          try{
            const r=await fetch(url)
            if(r.ok){const data=await r.json();if(!cancelled && stamp===version.current)setState(data)}
          }catch{}
          if(!cancelled)timer=setTimeout(read,1500)
        }
        read()
        return ()=>{cancelled=true;clearTimeout(timer)}
      },[url])
      const waiting=!!state?.nextPromptGoal
      const on=waiting || (state?.goal?.phase==='active' && state.goal.activation==='armed')
      const title=waiting?'Your next message sets the goal. Click to cancel.':on?'Pause this goal':'Use your next message as the goal'
      async function toggle(){
        setBusy(true);setError('');version.current++
        try{
          const r=await fetch(url+'&op=goal-switch&on='+!on,{method:'POST'})
          if(!r.ok)throw Error('Could not switch goal mode.')
          const data=await r.json()
          version.current++;setState(data)
        }catch(e){setError(e.message)}
        finally{setBusy(false)}
      }
      return h(React.Fragment,null,h('button',{type:'button',role:'switch','aria-label':'Goal','aria-checked':!!on,
        title,className:'session-toggle composer-goal',disabled:busy||!state,onClick:toggle},
        waiting?'Next prompt is goal':'Goal',h('span',{className:'session-toggle-track','aria-hidden':true})),
        (error||state?.goalError) && h('small',{role:'alert'},error||state.goalError))
    }
    ctx.slots.inject('conversation.input.left',()=>ctx.slots.register({
      name:'conversation.input.left',id:'session-goal-switch'
    },props=>h(ComposerGoal,{key:props.sessionId,sessionId:props.sessionId})))
    ctx.effect(() => {
      const style=document.createElement('style')
      style.textContent='.session-toggle.composer-goal{width:auto;gap:6px;white-space:nowrap}.session-code-report{white-space:pre-wrap;overflow-wrap:anywhere;max-height:28vh;overflow:auto;padding:2px 6px;font-size:12px}.session-code-report summary{cursor:pointer}[class*=footerActions]:has(.session-toggle-stack){flex-direction:column}.session-toggle-stack{display:flex;flex-direction:column;align-items:stretch;width:100%;min-width:0;gap:2px}.session-toggle{display:flex;align-items:center;justify-content:space-between;gap:3px;width:100%;padding:5px 6px;border:0;border-radius:8px;color:inherit;background:transparent;font:inherit;cursor:pointer}.session-toggle[data-wide=true]{padding-left:30px;text-align:left;white-space:nowrap;box-sizing:border-box}.session-toggle-track{flex-shrink:0}.session-toggle:hover{background:var(--dsw-alias-interactive-bg-hover)}.session-toggle:disabled{opacity:.5}.session-toggle-track{display:inline-flex;align-items:center;width:22px;height:13px;border-radius:9px;background:GrayText;padding:2px;box-sizing:border-box}.session-toggle-track:after{content:"";width:9px;height:9px;background:#b8b8b8;border-radius:50%}.session-toggle[aria-checked=true] .session-toggle-track{background:#000;justify-content:flex-end}'
      document.head.append(style);return ()=>style.remove()
    })
    ctx.slots.inject('sidebar.footer.action',()=>ctx.slots.register({name:'sidebar.footer.action',id:'session-toggles'},Toggles))
  }
  return {inject:['slots','sessions','layout'],apply}
}})
