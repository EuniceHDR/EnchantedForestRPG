import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react'
import { act, createGame, dayKey, forestAsset, getImages, H, load, paint, progress, refreshDay, resumeLevel, saveLevel, step, W, worlds, type Event, type Game, type Save } from './forest'

const icons: Record<string,string> = {
  logo:'M12 2l8 4.4v6.2c0 4.6-3.1 7.8-8 9.4-4.9-1.6-8-4.8-8-9.4V6.4L12 2Z M12 5.5l1.4 4.3 4.1 1.4-4.1 1.4L12 17l-1.4-4.4-4.1-1.4 4.1-1.4L12 5.5Z',
  tree:'M12 22v-6m-7 0h14l-4-5h2l-5-8-5 8h2l-4 5Z', mushroom:'M9 14v4a3 3 0 0 0 6 0v-4m-13-2a10 10 0 0 1 20 0c0 3-20 3-20 0Zm6-3h.01M15 7h.01m3 4h.01',
  gem:'m2 9 4-5h12l4 5-10 12L2 9Zm0 0h20M9 9l3 12 3-12M9 9l2-5m4 5-2-5', coin:'M20 12a8 8 0 1 1-16 0 8 8 0 0 1 16 0Zm-8-4 2.5 4-2.5 4-2.5-4 2.5-4Z',
  heart:'M20.8 4.7a5.2 5.2 0 0 0-7.4 0L12 6l-1.4-1.3a5.2 5.2 0 0 0-7.4 7.3L12 21l8.8-9a5.2 5.2 0 0 0 0-7.3Z', pause:'M9 5v14m6-14v14', play:'m8 5 12 7-12 7V5Z',
  settings:'M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7Zm-1.5-6h3l.7 2.5 2 .9 2.4-1.2 2.1 2.1-1.2 2.4.9 2 2.1.8v2.9l-2.6.7-.9 2 1.2 2.4-2.1 2.1-2.4-1.2-2 .9-.7 2.5h-3l-.7-2.5-2-.9-2.4 1.2L4 20l1.2-2.4-.9-2-2.3-.7V12l2.3-.7.9-2L4 6.9l2.1-2.1 2.4 1.2 2-.9.7-2.6Z',
  spark:'M12 2l2.4 7.6L22 12l-7.6 2.4L12 22l-2.4-7.6L2 12l7.6-2.4L12 2Z', wand:'m4 20 13-13m-2 2 2 2m3-9v5m-2.5-2.5h5M9 3v5M6.5 5.5h5M21 13v4m-2-2h4',
  dash:'m13 2-9 12h7l-1 8 10-12h-7l1-8Z', fly:'M12 8c-3-8-12-5-8 1 2 3 5 3 8 3m0-4c3-8 12-5 8 1-2 3-5 3-8 3m0-4c-4 1-4 10 0 13 4-3 4-12 0-13Z',
  chest:'M3 10h18v9H3zM3 10V8a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3v2m-11 0v4h4v-4', scroll:'M5 7H3V5a2 2 0 0 1 2-2h12a3 3 0 0 1 3 3v11h2v2a2 2 0 0 1-2 2H8a3 3 0 0 1-3-3V5m3 16a2 2 0 0 0 2-2v-2h10M9 8h7m-7 4h7',
  map:'m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3V6Zm6-3v15m6-12v15', lock:'M6 10h12a1 1 0 0 1 1 1v9H5v-9a1 1 0 0 1 1-1Zm2 0V7a4 4 0 0 1 8 0v3m-4 4v2',
  arrow:'m9 5 7 7-7 7', check:'m5 12 4 4L19 6', sword:'m4 20 5-5m-5-3 8 8m-4-4-2 2m3-4L19 4h2v2L11 16', bag:'M7 8V6a5 5 0 0 1 10 0v2M5 8h14l2 13H3L5 8Zm4 5h6v4H9z',
  shop:'M3 10h18l-2-6H5l-2 6Zm1 0v10h16V10M9 20v-5h6v5m-6-10 1-6m5 6-1-6', shirt:'m8 4-5 3 2 5 3-1v9h8v-9l3 1 2-5-5-3a4 4 0 0 1-8 0Z',
  paw:'M8 9c2 0 2-5 0-5s-2 5 0 5Zm8 0c2 0 2-5 0-5s-2 5 0 5ZM4 13c2-.3 1-5-1-5-2 .5-.5 5.3 1 5Zm16 0c1.5.3 3-4.5 1-5-2 0-3 4.7-1 5Zm-8 6c2 0 4 2 6 0 1-2-4-8-6-8s-7 6-6 8c2 2 4 0 6 0Z',
  gift:'M3 9h18v4H3zm2 4v8h14v-8M12 9v12m0-12c-2-1-7-1-7-4a2 2 0 0 1 4-1l3 5Zm0 0c2-1 7-1 7-4a2 2 0 0 0-4-1l-3 5Z',
  trophy:'M7 3h10v8a5 5 0 0 1-10 0V3Zm10 2h4v2a4 4 0 0 1-4 4M7 5H3v2a4 4 0 0 0 4 4m5 5v4m-5 1h10',
  moon:'M20.5 15A8.5 8.5 0 0 1 9 3.5 8.5 8.5 0 1 0 20.5 15Z', castle:'M4 21V5h3v4h3V5h4v4h3V5h3v16H4Zm6 0v-6h4v6',
  info:'M12 11v5m0-9h.01M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0Z', keyboard:'M3 6h18v12H3zM7 10h.01m3 0h.01m4 0h.01m3 0h.01m-9 4h8',
  x:'m6 6 12 12M18 6 6 18', sound:'M3 9h4l5-5v16l-5-5H3V9Zm13 0a5 5 0 0 1 0 6m3-9a9 9 0 0 1 0 12', music:'M9 17V5l11-2v12m-11 2c0 3-6 4-6 1s6-4 6-1Zm11-2c0 3-6 4-6 1s6-4 6-1Z',
  reset:'M4 11a8 8 0 1 1 2 6m-2-6V5m0 6h6', flask:'M9 3h6m-5 0v7l-5 8a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-8V3M8 16h8',
  key:'M14 10a4 4 0 1 0-5 5l-5 5h4v-3h3l3-3a4 4 0 0 0 0-4Z', up:'m6 14 6-6 6 6', down:'m6 10 6 6 6-6',
}
function Icon({name,size=20,fill='none',className=''}:{name:string;size?:number;fill?:string;className?:string}) {
  return <svg className={className} width={size} height={size} viewBox="0 0 24 24" fill={fill} stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={icons[name]||icons.spark}/></svg>
}
const panel = 'rounded-[19px] border border-[#322847] bg-[#171224]'
const miniButton = 'inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-xl border border-[#443455] bg-[#211831] text-[#e4d6fb] transition hover:bg-[#352450]'
const primary = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-[#a875eb] bg-[#743dc0] px-4 font-bold text-white transition hover:bg-[#8650cf] disabled:cursor-not-allowed disabled:border-[#473b58] disabled:bg-[#352c43] disabled:text-[#d3c8df]'
const secondary = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-[#4b3864] bg-[#261b3a] px-4 font-semibold text-[#eadfff] transition hover:bg-[#382653] disabled:cursor-not-allowed disabled:text-[#d3c8df]'
const nav = [
  ['Adventure','map','#cfadff'],['Inventory','bag','#eab77d'],['Shop','shop','#ffd382'],['Customize','shirt','#eeaaff'],
  ['Pets','paw','#fbb77c'],['Daily Rewards','gift','#ffb1d8'],['Achievements','trophy','#ffda85'],
] as const
type Modal = typeof nav[number][0] | 'Settings' | 'Paused' | 'Victory' | 'Game Over' | 'World Map' | 'Controls' | 'Daily Quests'
const daily = [
  { id:'fire', name:'A Pocket of Starlight', detail:'Collect 8 fireflies today', max:8, icon:'fly', coins:45 },
  { id:'fight', name:'Forest Defender', detail:'Defeat 5 enemies today', max:5, icon:'sword', coins:60 },
] as const
const badges = [
  {id:'begin',name:'First Steps',detail:'Complete one level',icon:'map',coins:35,test:(s:Save)=>s.cleared.length>0},
  {id:'spark',name:'Firefly Friend',detail:'Collect 25 fireflies',icon:'fly',coins:70,test:(s:Save)=>s.flies>=25},
  {id:'treasure',name:'Treasure Hunter',detail:'Open 8 treasure chests',icon:'chest',coins:100,test:(s:Save)=>s.chests>=8},
  {id:'boss',name:'Guardian of the Woods',detail:'Beat the first boss on Level 10',icon:'sword',coins:125,test:(s:Save)=>s.cleared.includes(10)},
  {id:'all',name:'Legend of the Forest',detail:'Complete all 50 levels',icon:'trophy',coins:500,test:(s:Save)=>s.cleared.length===50},
]
const prizes = [{icon:'coin',label:'30 coins',coins:30,gems:0,potion:0},{icon:'gem',label:'5 gems',coins:0,gems:5,potion:0},{icon:'coin',label:'75 coins',coins:75,gems:0,potion:0},{icon:'flask',label:'2 potions',coins:0,gems:0,potion:2},{icon:'gem',label:'12 gems',coins:0,gems:12,potion:0},{icon:'coin',label:'120 coins',coins:120,gems:0,potion:0}]
const boxes = [{...prizes[0],label:'45 coins',coins:45},prizes[1],prizes[4],prizes[3],prizes[5]]
const outfitList = [{name:'Violet',tint:'none',cost:0},{name:'Moonweave',tint:'hue-rotate(50deg)',cost:12},{name:'Dawn Cloak',tint:'hue-rotate(122deg)',cost:20}]
const petList = [{name:'Ember',tint:'none',cost:0},{name:'Frost',tint:'hue-rotate(160deg) saturate(.85)',cost:15},{name:'Blossom',tint:'hue-rotate(295deg)',cost:24}]
const titles = ['A Spark in the Woods','Bramble Patrol','The Lost Shards','Lights in the Glade','A Trail of Thorns','Hidden Light','The Lantern Path','Into the Thicket','A Glimmer of Hope']
function Asset({name,alt,className='',style}:{name:string;alt:string;className?:string;style?:React.CSSProperties}) {
  const [failed,setFailed]=useState(false)
  return failed?<span className={`grid place-items-center ${className}`} role="img" aria-label={alt}><Icon name="spark" size={36}/></span>:<img draggable={false} className={className} style={style} src={forestAsset(name)} alt={alt} onError={()=>setFailed(true)}/>
}
function Dialog({title,close,children}:{title:string;close:()=>void;children:ReactNode}) {
  const el=useRef<HTMLDialogElement>(null)
  const closeButton=useRef<HTMLButtonElement>(null)
  useEffect(()=>{const node=el.current;node?.showModal(); return ()=>node?.close()},[])
  useEffect(()=>{closeButton.current?.focus()},[title])
  return <dialog ref={el} aria-labelledby="dialog-title" onCancel={e=>{e.preventDefault();close()}} onClick={e=>{if(e.target===e.currentTarget) close()}} className="fixed inset-0 m-auto max-h-[88dvh] w-[min(92vw,545px)] overflow-auto overscroll-contain rounded-[22px] border border-[#51366f] bg-[#191227] p-0 text-[#f5edff] shadow-[0_24px_100px_#000b] backdrop:bg-[#080611bb] backdrop:backdrop-blur-sm">
    <div className="p-5 sm:p-6">
      <div className="mb-5 flex items-center justify-between gap-3"><h2 id="dialog-title" className="font-display text-[26px] font-bold text-[#faecd4]">{title}</h2><button ref={closeButton} className={miniButton} onClick={close} aria-label="Close dialog"><Icon name="x"/></button></div>
      {children}
    </div>
  </dialog>
}
function Row({icon,title,detail,action}:{icon:string;title:string;detail:string;action?:ReactNode}) {
  return <div className="flex min-h-[68px] items-center gap-3 rounded-xl border border-[#3a2b4e] bg-[#211830] p-3">
    <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-[#39254e] text-[#f0c7ff]"><Icon name={icon}/></span><div className="min-w-0 flex-1"><p className="font-bold">{title}</p><p className="text-sm text-[#c6b6da]">{detail}</p></div>{action}
  </div>
}
function Joystick({set}:{set:(x:number,y:number)=>void}) {
  const pointer=useRef<number|null>(null), [v,visual]=useState({x:0,y:0})
  const update=(e:PointerEvent<HTMLButtonElement>)=>{
    const r=e.currentTarget.getBoundingClientRect(),dx=e.clientX-r.left-r.width/2,dy=e.clientY-r.top-r.height/2
    const magnitude=Math.hypot(dx,dy),limit=r.width*.32,scale=Math.min(1,limit/(magnitude||1)),x=dx*scale,y=dy*scale
    visual({x,y});set(x/limit,y/limit)
  }
  const end=(e:PointerEvent<HTMLButtonElement>)=>{if(pointer.current!==e.pointerId)return;pointer.current=null;visual({x:0,y:0});set(0,0)}
  return <button aria-label="Movement joystick; drag or use WASD or arrow keys" className="relative grid size-[79px] touch-none select-none place-items-center rounded-full border border-[#c9a4f889] bg-[#241736c9] text-[#dcc0fa] shadow-[0_4px_20px_#090517ae,inset_0_0_14px_#b082f348] sm:size-[105px]"
    onPointerDown={e=>{if(pointer.current!==null)return;pointer.current=e.pointerId;e.currentTarget.setPointerCapture(e.pointerId);update(e)}} onPointerMove={e=>{if(pointer.current===e.pointerId)update(e)}} onPointerUp={end} onLostPointerCapture={end} onPointerCancel={end}>
    <span className="absolute inset-[7px] rounded-full border border-[#b287dc55]"/>
    <Icon name="up" size={13} className="absolute top-1.5"/><Icon name="down" size={13} className="absolute bottom-1.5"/><Icon name="arrow" size={12} className="absolute right-1.5"/><Icon name="arrow" size={12} className="absolute left-1.5 rotate-180"/>
    <span style={{transform:`translate(${v.x}px,${v.y}px)`}} className="z-10 grid size-9 place-items-center rounded-full border border-[#d4b8fc] bg-gradient-to-br from-[#a982e4] via-[#7047ab] to-[#46296e] shadow-[0_3px_12px_#090518a8,inset_0_1px_5px_#f0cdff80] sm:size-[47px]"><span className="size-3 rounded-full border border-[#f2d8ff89] bg-[#e4c2ff59]"/></span>
  </button>
}

type AudioNotes = { ctx:AudioContext; time:number; melody:number }
function tone(a: AudioNotes, hz:number, time:number, volume:number, type:OscillatorType='sine', delay=0) {
  const {ctx}=a,start=ctx.currentTime+delay,osc=ctx.createOscillator(),amp=ctx.createGain()
  osc.type=type;osc.frequency.value=hz;amp.gain.setValueAtTime(0,start);amp.gain.linearRampToValueAtTime(volume,start+.025);amp.gain.exponentialRampToValueAtTime(.0001,start+time)
  osc.connect(amp);amp.connect(ctx.destination);osc.start(start);osc.stop(start+time+.02)
}
export default function App() {
  const [save,setSave]=useState(load), saved=useRef(save)
  const [initialGame]=useState(()=>resumeLevel(save,save.level))
  const game=useRef<Game>(initialGame), [,redraw]=useState(0)
  const canvas=useRef<HTMLCanvasElement>(null), [modal,setModal]=useState<Modal|null>(initialGame.started?'Paused':null), modalRef=useRef<Modal|null>(initialGame.started?'Paused':null)
  const keys=useRef(new Set<string>()), joystick=useRef({x:0,y:0}), hold=useRef(false), audio=useRef<AudioNotes|null>(null)
  const [message,setMessage]=useState(''), toastTimer=useRef<ReturnType<typeof setTimeout>|null>(null)
  const [mapWorld,setMapWorld]=useState(Math.floor((save.level-1)/10))
  const [wheel,setWheel]=useState(0), [reward,setReward]=useState(''),[rolling,setRolling]=useState<'wheel'|'box'|null>(null),[boxOpen,setBoxOpen]=useState(false)
  const g=game.current,world=worlds[g.world]
  const persist=(next:Save)=>{
    saved.current=next;setSave(next)
    try {localStorage.setItem('enchanted-forest-v1',JSON.stringify(next));return true}
    catch {return false}
  }
  const mutate=(update:(old:Save)=>Save)=>persist(saveLevel(update(refreshDay(saved.current)),game.current))
  const checkpoint=()=>mutate(s=>s)
  const show=(m:Modal|null)=>{keys.current.clear();joystick.current={x:0,y:0};hold.current=false;modalRef.current=m;setModal(m);setMessage('')}
  const announce=(text:string)=>{
    setMessage(text);if(toastTimer.current)clearTimeout(toastTimer.current)
    toastTimer.current=setTimeout(()=>setMessage(''),2700)
  }
  const wake=()=>{
    try {
      if(!audio.current) audio.current={ctx:new AudioContext(),time:0,melody:0}
      if(audio.current.ctx.state==='suspended') void audio.current.ctx.resume().catch(()=>{})
    } catch {/* Audio is optional on unsupported devices. */}
  }
  const start=(level:number,restart=false)=>{
    if(level>saved.current.unlocked || level<1 || level>50)return
    const previous=saveLevel(saved.current,game.current)
    game.current=restart?createGame(level):resumeLevel(previous,level)
    mutate(()=>({...previous,level}));setMapWorld(Math.floor((level-1)/10));setMessage('');show(null);redraw(i=>i+1)
  }
  const close=()=>{
    if(modalRef.current==='Victory'||modalRef.current==='Game Over')start(game.current.level)
    else if(game.current.status!=='playing')show(game.current.status==='won'?'Victory':'Game Over')
    else show(null)
  }
  const emit=(event:Event)=>{
    const s=saved.current,a=audio.current, level=game.current.level
    if(a&&s.sound) {
      const hz:Record<Event,number>={fly:784,coin:880,gem:987,key:659,heart:698,kill:392,chest:523,attack:294,hurt:130,win:660,lose:175,dash:440,heal:740}
      tone(a,hz[event],event==='attack'?.16:.27,event==='attack'?.022:.055,event==='hurt'?'triangle':'sine')
      if(event==='win'||event==='chest'||event==='gem'){tone(a,hz[event]*1.25,.35,.035,'sine',.12);tone(a,hz[event]*1.5,.46,.033,'sine',.23)}
    }
    if(event==='fly') mutate(p=>({...p,flies:p.flies+1,dayFlies:p.dayFlies+1}))
    if(event==='coin') mutate(p=>({...p,coins:p.coins+5}))
    if(event==='gem') mutate(p=>({...p,gems:p.gems+1}))
    if(event==='key') announce(level%10===0 && !game.current.bossDown?'Golden key found! Defeat the boss to unlock the chest.':'Golden key found! Approach the chest.')
    if(event==='kill') mutate(p=>({...p,kills:p.kills+1,dayKills:p.dayKills+1,coins:p.coins+3}))
    if(event==='chest'){mutate(p=>({...p,chests:p.chests+1,coins:p.coins+25,gems:p.gems+2}));announce('Treasure found! +25 coins · +2 gems')}
    if(event==='win'){
      mutate(p=>{
        const first=!p.cleared.includes(level)
        return {...p,cleared:first?[...p.cleared,level]:p.cleared,unlocked:Math.max(p.unlocked,Math.min(50,level+1)),coins:p.coins+(first?25+level*3:10),gems:p.gems+(first&&level%10===0?10:0),tutorial:p.tutorial||level===1}
      });show('Victory')
    }
    if(event==='lose'){checkpoint();show('Game Over')}
  }
  const command=(type:'attack'|'dash'|'heal')=>{
    if(modalRef.current)return
    wake()
    if(type==='heal'&&!saved.current.potions){announce('No healing potions. Visit the Shop to buy more.');return}
    if(act(game.current,type,saved.current.power,emit)&&type==='heal')mutate(p=>({...p,potions:p.potions-1}))
  }
  useEffect(()=>{
    const board=canvas.current,images=getImages(),ctx=board?.getContext('2d')
    if(!board||!ctx)return
    const reduced=window.matchMedia('(prefers-reduced-motion: reduce)')
    let last=0,frame=0,ui=0,ambient=0,stretch=1
    const size=new ResizeObserver(([entry])=>{
      const {width,height}=entry.contentRect
      stretch=width?Math.max(.9,Math.min(1.52,(height/width)*(W/H))):1
    })
    size.observe(board)
    const loop=(now:number)=>{
      const dt=last?Math.min(.034,(now-last)/1000):0;last=now
      const current=game.current,s=saved.current,k=keys.current,j=joystick.current
      if(!modalRef.current){
        ambient+=dt
        const pressed=(a:string,b:string)=>Number(k.has(a)||k.has(b))
        const x=pressed('d','arrowright')-pressed('a','arrowleft')+j.x,y=pressed('s','arrowdown')-pressed('w','arrowup')+j.y
        if(k.has(' ')||hold.current) act(current,'attack',s.power,emit)
        step(current,dt,{x,y},k.has('shift')||Math.hypot(j.x,j.y)>.92,s.power,emit)
      }
      const a=audio.current
      if(a&&s.music&&a.ctx.state==='running'&&!document.hidden&&now>a.time){
        a.time=now+480;const notes=[261.63,329.63,392,440,392,329.63,293.66,329.63,220,293.66,349.23,392,349.23,293.66,261.63,0]
        const note=notes[a.melody++%notes.length];if(note)tone(a,note,1.22,.025)
        if(a.melody%4===1)tone(a,(note||261.63)/2,1.7,.025)
      }
      paint(ctx,current,images,s,ambient,reduced.matches,stretch)
      if(now-ui>95){ui=now;if(!modalRef.current)redraw(i=>i+1);if(s.day!==dayKey())mutate(refreshDay)}
      frame=requestAnimationFrame(loop)
    }
    frame=requestAnimationFrame(loop)
    const controls=['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright',' ','shift','e','q','escape','p']
    const down=(e:KeyboardEvent)=>{
      const key=e.key.toLowerCase()
      if(e.altKey||e.ctrlKey||e.metaKey||!controls.includes(key)||modalRef.current||e.target instanceof HTMLInputElement||e.target instanceof HTMLTextAreaElement||e.target instanceof HTMLSelectElement)return
      if(key===' '&&e.target instanceof HTMLButtonElement)return
      if(key.startsWith('arrow')||key===' ')e.preventDefault()
      if((key.startsWith('arrow')||['w','a','s','d'].includes(key))&&document.activeElement instanceof HTMLButtonElement)board.focus({preventScroll:true})
      wake();keys.current.add(key)
      if((key==='escape'||key==='p')&&!e.repeat)show('Paused')
      if(key==='e'&&!e.repeat)command('dash')
      if(key==='q'&&!e.repeat)command('heal')
    }
    const up=(e:KeyboardEvent)=>{keys.current.delete(e.key.toLowerCase())}
    const clear=()=>{keys.current.clear();hold.current=false;joystick.current={x:0,y:0};if(game.current.started&&!modalRef.current&&game.current.status==='playing')show('Paused')}
    const onVisibility=()=>{if(document.hidden){checkpoint();clear()}}
    window.addEventListener('pagehide',checkpoint)
    window.addEventListener('keydown',down);window.addEventListener('keyup',up);window.addEventListener('blur',clear);document.addEventListener('visibilitychange',onVisibility)
    return ()=>{cancelAnimationFrame(frame);size.disconnect();window.removeEventListener('pagehide',checkpoint);window.removeEventListener('keydown',down);window.removeEventListener('keyup',up);window.removeEventListener('blur',clear);document.removeEventListener('visibilitychange',onVisibility)}
  },[])

  const buy=(currency:'coins'|'gems',cost:number,update:(p:Save)=>Save,label:string)=>{
    if(saved.current[currency]<cost)return
    wake();mutate(p=>update({...p,[currency]:p[currency]-cost}));announce(label)
  }
  const award=(p:Save,prize:typeof prizes[number])=>({...p,coins:p.coins+prize.coins,gems:p.gems+prize.gems,potions:p.potions+prize.potion})
  const spin=()=>{
    if(rolling||saved.current.wheelDay===dayKey())return
    wake()
    const idx=Math.floor(Math.random()*prizes.length), prize=prizes[idx]
    setReward('');setBoxOpen(false);setRolling('wheel');setWheel(n=>Math.ceil(n/360)*360+1440+(360-idx*60)%360)
    mutate(p=>({...award(p,prize),wheelDay:dayKey()}))
    setTimeout(()=>{setReward(`You won ${prize.label}!`);setRolling(null);announce(`Lucky Wheel: ${prize.label}`)},window.matchMedia('(prefers-reduced-motion: reduce)').matches?40:1580)
  }
  const openBox=()=>{
    if(rolling||saved.current.coins<40)return
    wake()
    const prize=boxes[Math.floor(Math.random()*boxes.length)]
    setRolling('box');setReward('');setBoxOpen(false)
    mutate(p=>award({...p,coins:p.coins-40},prize))
    setTimeout(()=>{setBoxOpen(true);setReward(`The Mystery Box held ${prize.label}!`);setRolling(null);announce(`Mystery Box: ${prize.label}`)},window.matchMedia('(prefers-reduced-motion: reduce)').matches?30:680)
  }
  const toggle=(type:'sound'|'music')=>{wake();mutate(p=>({...p,[type]:!p[type]}))}
  const tutorial = g.level===1 && !save.tutorial
  const tip = !g.moved?'Use the joystick or WASD to move around.':!g.attacked?'Press Space or tap Magic to cast a spell.':!g.key&&!g.opened?'Follow the glowing fireflies and find the golden key.':!g.opened?'Bring the golden key to the treasure chest.':'Collect any remaining fireflies to finish the quest.'
  const activeWorld=worlds[mapWorld]
  const allDone=save.cleared.length===50
  const openMap=()=>{setMapWorld(game.current.world);show('World Map')}
  const questTitle=g.level%10===0?world.boss:g.world===0?titles[(g.level-1)%10]:g.level%10===1?world.title:titles[(g.level-1)%10]
  const wallet=(icon:string,value:number,label:string,color:string,action:()=>void)=><button aria-label={`${value} ${label}. Open ${label==='coins'?'inventory':'shop'}.`} onClick={action} className="inline-flex min-h-11 items-center gap-1.5 rounded-[11px] border border-[#3f3055] bg-[#201731] px-2.5 font-bold tabular-nums sm:gap-2 sm:px-3.5" style={{color}}><Icon name={icon} size={20}/><span>{value}</span></button>

  return <div className="min-h-screen bg-[radial-gradient(ellipse_at_46%_0%,#241638_0%,#140e21_52%,#100c19_100%)]">
    <header className="border-b border-[#31243f] bg-[#140e21]/90">
      <div className="mx-auto flex min-h-[75px] max-w-[1440px] items-center justify-between gap-2 px-3 sm:px-7 lg:px-10">
        <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-[12px] border border-[#9160c4] bg-gradient-to-br from-[#512f78] to-[#2d1a47] text-[#f3c579] shadow-[0_0_20px_#a05ee532] sm:size-12"><Icon name="logo" size={28}/></span>
          <div className="min-w-0"><p className="font-display text-[16px] leading-tight font-bold tracking-[.015em] text-[#ffead0] sm:text-[23px]">Enchanted Forest</p><p className="mt-0.5 text-[12px] leading-tight font-extrabold tracking-[.24em] text-[#d4aaf9] uppercase">Adventure</p></div>
        </div>
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
          {wallet('coin',save.coins,'coins','#ffcf76',()=>show('Inventory'))}
          {wallet('gem',save.gems,'gems','#8de5ff',()=>show('Shop'))}
          <button className={`${miniButton} ml-0.5`} aria-label="Settings" onClick={()=>show('Settings')}><Icon name="settings"/></button>
        </div>
      </div>
    </header>
    <main className="mx-auto max-w-[1440px] px-3 pt-5 pb-4 sm:px-7 sm:pt-6 lg:px-10">
      <section className="mb-4 flex flex-wrap items-end justify-between gap-3 sm:mb-5" aria-label="Current level">
        <div>
          <div className="mb-1.5 inline-flex items-center gap-1.5 text-sm font-extrabold tracking-[.13em] text-[#ceabf7] uppercase"><Icon name={world.icon} size={16}/> World {g.world+1} <span className="text-[#bfa3dc]">/</span> Level {g.level}</div>
          <h1 className="font-display text-[30px] leading-[1.09] font-bold tracking-[-.02em] text-[#fff0d4] sm:text-[42px]">{world.name}</h1>
          <p className="mt-1.5 text-sm text-[#cbbddc] sm:text-[15px]">{g.world===0?"A little magic goes a long way in these woods.":`Discover the secrets of ${world.name}.`}</p>
        </div>
        <button onClick={openMap} className={`${secondary} hidden sm:inline-flex`}><Icon name="map" size={18}/> World Map <Icon name="arrow" size={15}/></button>
      </section>
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_294px] xl:grid-cols-[minmax(0,1fr)_320px] xl:gap-5">
        <section aria-label="Playable game" className={`${panel} min-w-0 overflow-hidden shadow-[0_12px_42px_#07040f65]`}>
          <div className="relative isolate aspect-[1.29] min-h-[295px] select-none overflow-hidden bg-[#214738] sm:aspect-[1.83]">
            <canvas ref={canvas} width={W} height={H} tabIndex={0} aria-label={`Game board: ${world.name}, level ${g.level}. Use WASD or arrows to move and Space to attack.`} className="absolute inset-0 size-full bg-cover bg-center focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#f2d0ff]" style={{backgroundImage:`url(${forestAsset(`world-${g.world}`)})`}}>Use WASD to move and Space to cast magic.</canvas>
            <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between p-2.5 sm:p-4">
              <div className="flex flex-col items-start gap-1.5">
                <div className="flex items-center gap-[3px] rounded-xl border border-[#b27cba70] bg-[#21142be8] px-2 py-2 shadow-[0_3px_12px_#09071890] sm:gap-1 sm:px-3" role="img" aria-label={`${g.hp} of 5 hearts`}>
                  {Array.from({length:5},(_,i)=><Icon key={i} name="heart" size={21} className={i<g.hp?'text-[#ff9cb9] drop-shadow-[0_1px_3px_#ee4777]':'text-[#ae82a6]'} fill={i<g.hp?'#f05287':'#472e4c'}/>)}
                </div>
                {g.key&&<span className="flex items-center gap-1.5 rounded-lg border border-[#a98656] bg-[#322417] px-2 py-1 text-sm font-bold text-[#ffe19b]"><Icon name="key" size={16}/> Golden key</span>}
              </div>
              <div className="pointer-events-auto flex gap-1.5">
                <button className={`${miniButton} bg-[#20152be8]`} aria-label="Use healing potion (Q)" title={`Healing potion (Q) · ${save.potions} remaining`} onClick={()=>command('heal')}><Icon name="flask" size={19}/><span className="ml-0.5 text-sm font-bold">{save.potions}</span></button>
                <button className={`${miniButton} bg-[#20152be8]`} aria-label="Pause game" title="Pause (Esc)" onClick={()=>show('Paused')}><Icon name="pause" size={19}/></button>
              </div>
            </div>
            <div className="pointer-events-none absolute inset-x-0 bottom-2.5 flex items-end justify-between gap-2 px-2.5 sm:bottom-4 sm:px-4">
              <div className="pointer-events-auto"><Joystick set={(x,y)=>{wake();joystick.current={x,y}}}/></div>
              {tutorial&&<div className="mx-auto mb-1 hidden max-w-[min(420px,50%)] rounded-xl border border-[#b787db80] bg-[#21132eea] px-3 py-2 text-center shadow-[0_4px_18px_#0b081785] sm:block">
                <p className="flex items-center justify-center gap-1.5 text-sm font-extrabold text-[#f5cf8b]"><Icon name="spark" size={15}/> Getting Started</p><p className="mt-0.5 text-sm text-[#eadcf7]">{tip}</p>
              </div>}
              <div className="pointer-events-auto flex items-end gap-2 sm:gap-3">
                <div className="grid justify-items-center gap-1">
                  <button title="Dash (E)" aria-label="Dash (E)" onClick={()=>command('dash')} className="grid size-[46px] place-items-center rounded-full border border-[#8cc6f1] bg-gradient-to-br from-[#26517b] to-[#221d4d] text-[#c3edff] shadow-[0_2px_12px_#111932,inset_0_0_9px_#81b3fd60] hover:brightness-125 sm:size-14"><Icon name="dash" size={23} fill={g.wave>0?'none':'#468bc3'}/></button>
                  <span className="rounded-md bg-[#171027e8] px-1.5 text-sm font-bold text-[#e0d5fd]">{g.wave>0?`${Math.ceil(g.wave)}s`:'Dash'}</span>
                </div>
                <div className="grid justify-items-center gap-1">
                  <button title="Cast Magic (Space)" aria-label="Cast magic (Space)" onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);hold.current=true;command('attack')}} onPointerUp={()=>{hold.current=false}} onPointerCancel={()=>{hold.current=false}} onLostPointerCapture={()=>{hold.current=false}} onClick={e=>{if(e.detail===0)command('attack')}} className="grid size-[57px] touch-none place-items-center rounded-full border-[2px] border-[#e3b3ff] bg-gradient-to-br from-[#9c57d9] via-[#66339f] to-[#382251] text-[#fff0ff] shadow-[0_0_0_3px_#271445ae,0_0_21px_#a362eaa0,inset_0_0_12px_#dda9ff91] hover:brightness-125 sm:size-[72px]"><Icon name="wand" size={30}/></button>
                  <span className="rounded-md bg-[#171027e8] px-1.5 text-sm font-bold text-[#f1d9ff]">Magic</span>
                </div>
              </div>
            </div>
            {message&&!modal&&<p role="status" className="pointer-events-none absolute inset-x-3 top-[68px] mx-auto w-fit max-w-[85%] rounded-lg border border-[#8765a8] bg-[#251837f5] px-3 py-2 text-center text-sm font-semibold text-[#ffecba]">{message}</p>}
          </div>
          {tutorial&&<div className="border-t border-[#3f2b50] bg-[#221633] px-3 py-2 text-sm text-[#ebddf9] sm:hidden"><strong className="text-[#f6d398]">Getting Started: </strong>{tip}</div>}
          <div className="flex min-h-[51px] flex-wrap items-center justify-between gap-x-2 border-t border-[#392b49] bg-[#1a1328] px-3 sm:px-4">
            <div className="hidden items-center gap-4 text-sm text-[#cdbde1] md:flex">
              <span className="flex items-center gap-1.5"><Icon name="keyboard" size={18}/><kbd className="rounded border border-[#4b3b61] bg-[#2c2140] px-1.5 font-sans text-[#f4e8ff]">WASD</kbd> Move</span>
              <span><kbd className="mr-1.5 rounded border border-[#4b3b61] bg-[#2c2140] px-1.5 font-sans text-[#f4e8ff]">Space</kbd> Magic</span>
              <span><kbd className="mr-1.5 rounded border border-[#4b3b61] bg-[#2c2140] px-1.5 font-sans text-[#f4e8ff]">E</kbd> Dash</span>
            </div>
            <button onClick={()=>show('Controls')} className="flex min-h-11 items-center gap-1.5 text-sm font-bold text-[#d7bafa] hover:text-white"><Icon name="info" size={16}/> How to play</button>
            <button onClick={openMap} className="flex min-h-11 items-center gap-1.5 text-sm font-bold text-[#d7bafa] sm:hidden"><Icon name="map" size={17}/> World Map</button>
          </div>
        </section>
        <aside className="order-3 grid min-w-0 gap-4 sm:grid-cols-2 lg:order-2 lg:grid-cols-1">
          <section className={`${panel} overflow-hidden`}>
            <div className="flex items-center gap-2.5 border-b border-[#352848] bg-[#21172f] px-4 py-3.5">
              <span className="grid size-8 place-items-center rounded-lg border border-[#5a3f6c] bg-[#35234a] text-[#f2c787]"><Icon name="scroll" size={18}/></span>
              <h2 className="font-display text-[20px] font-bold text-[#f5e6cf]">Quest Log</h2>
              <span className="ml-auto rounded-full border border-[#694989] bg-[#382553] px-2 py-0.5 text-[12px] font-extrabold tracking-wide text-[#edceff] uppercase">Active</span>
            </div>
            <div className="px-4 pt-3.5 pb-2">
              <h3 className="font-display text-[17px] font-bold text-[#f6d899]">{questTitle}</h3>
              <p className="mt-1 text-sm leading-snug text-[#cabadd]">{g.level===1?'Follow the little lights and uncover the forest’s hidden treasure.':g.level%10===0?'Challenge the guardian and claim the royal treasure.':'Complete these objectives to continue your adventure.'}</p>
              <div className="mt-3 grid gap-2">
                {g.goals.map(goal=>{
                  const current=progress(g,goal),done=current===goal.target
                  return <div key={goal.kind} className="rounded-xl border border-[#392b4b] bg-[#20172e] px-2.5 py-2">
                    <div className="flex items-center gap-2 text-sm"><Icon name={done?'check':goal.icon} className={done?'shrink-0 text-[#9fe6bd]':'shrink-0 text-[#f5cd81]'} size={18}/><span className="min-w-0 flex-1 font-semibold leading-tight text-[#f0e5f8]">{goal.label}</span><span className="font-bold tabular-nums text-[#d8b9fa]">{current}/{goal.target}</span></div>
                    <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[#3b2c50]" role="progressbar" aria-label={goal.label} aria-valuenow={current} aria-valuemin={0} aria-valuemax={goal.target}><div className="h-full rounded-full bg-gradient-to-r from-[#ad72ed] to-[#e6acff]" style={{width:`${100*current/goal.target}%`}}/></div>
                  </div>
                })}
              </div>
              <button onClick={()=>show('Daily Quests')} className="flex min-h-11 w-full items-center gap-2 text-sm font-bold text-[#d7b4ff] hover:text-white"><Icon name="spark" size={16}/> Daily Quests <Icon name="arrow" size={15} className="ml-auto"/></button>
            </div>
          </section>
          <section className={`${panel} overflow-hidden`}>
            <div className="flex min-h-[56px] items-center gap-2.5 border-b border-[#352848] bg-[#21172f] px-4">
              <span className="grid size-8 place-items-center rounded-lg border border-[#5a3f6c] bg-[#35234a] text-[#d9b2ff]"><Icon name="map" size={18}/></span><h2 className="font-display text-[20px] font-bold text-[#f5e6cf]">World Journey</h2><span className="ml-auto text-sm font-bold text-[#d5b9ee]">{g.world+1}/5</span>
            </div>
            <div className="grid gap-0.5 p-2.5">
              {worlds.map((w,i)=>{
                const active=g.world===i,locked=save.unlocked<i*10+1
                return <button key={w.name} aria-current={active?'location':undefined} aria-label={`${w.name}${locked?', locked':''}`} onClick={()=>{setMapWorld(i);show('World Map')}} className={`flex min-h-11 w-full items-center gap-2.5 rounded-[9px] border px-2 text-left text-sm transition ${active?'border-[#664990] bg-[#33224d] text-[#f6eaff]':'border-transparent text-[#c9bbd9] hover:border-[#49375f] hover:bg-[#271b38]'}`}>
                  <Icon name={w.icon} size={18} className="shrink-0" /><span className="min-w-0 flex-1 font-semibold">{w.name}</span>{active?<span className="size-2 shrink-0 rounded-full bg-[#d6a7ff] shadow-[0_0_9px_#daaaff]"/>:locked?<Icon name="lock" className="shrink-0 text-[#b2a1c7]" size={15}/>:<Icon name="arrow" size={15}/>}
                </button>
              })}
            </div>
          </section>
        </aside>
      <nav aria-label="Adventure menu" className={`${panel} order-2 grid grid-cols-4 gap-1.5 bg-[#191124] p-2 shadow-[0_8px_36px_#0a0710a3] sm:grid-cols-7 sm:gap-2.5 sm:p-2.5 lg:order-3 lg:col-span-2`}>
        {nav.map(([name,icon,color],i)=><button key={name} aria-current={i===0?'page':undefined} onClick={()=>{if(i===0){show(null);canvas.current?.scrollIntoView({block:'nearest'})}else show(name)}} className={`flex min-h-[59px] min-w-0 flex-col items-center justify-center gap-1 rounded-xl border px-0.5 py-1.5 text-center text-sm leading-tight font-bold transition sm:min-h-[63px] ${i===0?'border-[#8658b8] bg-gradient-to-b from-[#432a62] to-[#2b1c43] text-[#fff0ff] shadow-[inset_0_0_13px_#ac70eb30]':'border-transparent text-[#d7c9e5] hover:border-[#55416b] hover:bg-[#2a1d3c]'}`}><span style={{color}}><Icon name={icon} size={22}/></span>{name}</button>)}
      </nav>
      </div>
      <footer className="mt-3 flex flex-wrap items-center justify-between gap-1.5 px-1 text-sm text-[#bfaed5]"><span className="flex items-center gap-1.5"><Icon name="spark" size={14}/> Level checkpoints saved on this device</span><span>{save.cleared.length} / 50 levels completed</span></footer>
    </main>
    {modal&&<Dialog title={modal==='Victory'?(allDone?'Adventure Complete!':'Level Complete!'):modal} close={close}>
      {modal==='Settings'&&<div className="grid gap-3">
        <Row icon="music" title="Music" detail="A gentle forest melody" action={<button className={secondary} role="switch" aria-checked={save.music} aria-label="Music" onClick={()=>toggle('music')}>{save.music?'On':'Off'}</button>}/>
        <Row icon="sound" title="Sound effects" detail="Spells, pickups and rewards" action={<button className={secondary} role="switch" aria-checked={save.sound} aria-label="Sound effects" onClick={()=>toggle('sound')}>{save.sound?'On':'Off'}</button>}/>
        <p className="text-sm text-[#cfbfdf]">Level checkpoints, progress, and preferences are stored in this browser.</p>
      </div>}
      {modal==='Controls'&&<div className="grid gap-3">
        <Row icon="keyboard" title="Move and run" detail="Drag the joystick or use WASD / arrow keys. Hold Shift or push the joystick to its edge to run."/>
        <Row icon="wand" title="Cast magic" detail="Hold Magic or Space. Your staff targets the nearest enemy in range."/>
        <Row icon="dash" title="Dash and heal" detail="Tap Dash or press E to evade. Tap the potion or press Q to heal two hearts."/>
        <Row icon="chest" title="Complete your quest" detail="Walk over collectibles. Find the golden key, then approach a chest to open it."/>
        <button className={primary} onClick={()=>show(null)}>Back to Adventure</button>
      </div>}
      {modal==='Paused'&&<div className="grid gap-3">
        <p className="mb-1 text-[#d3c0e5]">Take a breath. Ember will wait for you.</p>
        <button onClick={()=>show(null)} className={primary}><Icon name="play"/> Resume adventure</button>
        <button onClick={()=>announce(checkpoint()?'Level checkpoint saved.':'Unable to save in this browser.')} className={secondary}>Save Level {g.level}</button>
        <p role="status" className="text-sm text-[#e1d1ed]">{message}</p>
        <button onClick={()=>start(g.level,true)} className={secondary}><Icon name="reset"/> Restart Level {g.level}</button>
        <button onClick={()=>show('Settings')} className={secondary}><Icon name="settings"/> Settings</button>
      </div>}
      {(modal==='Victory'||modal==='Game Over')&&<div className="grid justify-items-center gap-3 text-center">
        <Asset name={modal==='Victory'?'open':'fox'} alt={modal==='Victory'?'Open treasure chest':'Ember'} className="h-28 w-32 object-contain drop-shadow-[0_0_22px_#b779e980]"/>
        <p className="text-[#e1d1ed]">{modal==='Victory'?(allDone?'You conquered all five worlds!':`Level ${g.level} complete. ${g.level<50?'The next trail is unlocked!':'The castle guardian has fallen!'}`):'You ran out of hearts. Keep moving, use magic, and try again with Ember.'}</p>
        {modal==='Victory'&&g.level<50?<button className={`${primary} w-full`} onClick={()=>start(g.level+1)}>Continue to Level {g.level+1} <Icon name="arrow"/></button>:<button className={`${primary} w-full`} onClick={()=>start(g.level)}><Icon name="reset"/> {modal==='Victory'?'Replay':'Try Again'}</button>}
        <button className={`${secondary} w-full`} onClick={openMap}><Icon name="map"/> World Map</button>
      </div>}
      {modal==='World Map'&&<div className="grid gap-3">
        <div className="grid grid-cols-5 gap-1.5" aria-label="Choose world">{worlds.map((w,i)=><button key={w.name} aria-label={w.name} aria-pressed={mapWorld===i} onClick={()=>setMapWorld(i)} className={`${miniButton} min-w-0 ${mapWorld===i?'!border-[#ba88ed] !bg-[#4a2d69]':''}`}><Icon name={w.icon}/></button>)}</div>
        <div className="relative isolate flex min-h-[112px] items-end overflow-hidden rounded-xl border border-[#604679] bg-[#2d2142] p-3">
          <Asset key={mapWorld} name={`world-${mapWorld}`} alt="" className="absolute inset-0 -z-20 size-full object-cover"/>
          <div className="absolute inset-0 -z-10 bg-gradient-to-t from-[#100a20f5] to-[#100a2020]"/>
          <div><p className="text-sm font-bold" style={{color:activeWorld.color}}>World {mapWorld+1}</p><h3 className="font-display text-2xl font-bold">{activeWorld.name}</h3></div>
        </div>
        <div className="grid grid-cols-5 gap-2">{Array.from({length:10},(_,i)=>{
          const level=mapWorld*10+i+1,locked=save.unlocked<level
          return <button key={level} className={`${secondary} min-w-0 shrink flex-col gap-0 px-1 py-1.5 ${g.level===level?'!border-[#b789f2]':''}`} disabled={locked} onClick={()=>start(level)} aria-label={`Level ${level}${i===9?' boss':''}${locked?', locked':''}${save.cleared.includes(level)?', completed':''}`}><span>{level}</span>{locked?<Icon name="lock" size={13}/>:save.cleared.includes(level)?<Icon name="check" size={13}/>:i===9?<Icon name="sword" size={13}/>:null}</button>
        })}</div>
        <p className="text-sm text-[#cdbde1]">Complete each level to unlock the next. Every tenth level has a boss.</p>
        {g.status!=='playing'&&<button className={secondary} onClick={()=>start(g.level)}>Replay Level {g.level}</button>}
      </div>}
      {modal==='Inventory'&&<div className="grid gap-2.5">
        <Row icon="coin" title={`${save.coins} coins`} detail="Earn coins from enemies, levels and treasure."/>
        <Row icon="gem" title={`${save.gems} gems`} detail="Spend gems on outfits and companions."/>
        <Row icon="flask" title={`${save.potions} healing potions`} detail="Restore two hearts while adventuring." action={<button className={secondary} disabled={!save.potions||g.hp===5||g.status!=='playing'} onClick={()=>{show(null);command('heal')}}>Use</button>}/>
        <Row icon="wand" title={`Staff power ${save.power} / 5`} detail={`${save.power} damage per magical bolt.`}/>
        <Row icon="fly" title={`${save.flies} fireflies collected`} detail={`${save.chests} chests opened · ${save.kills} enemies defeated`}/>
        <button className={primary} onClick={()=>show('Shop')}>Visit Shop <Icon name="arrow" size={17}/></button>
      </div>}
      {modal==='Shop'&&<div className="grid gap-2.5">
        <p className="mb-1 text-sm font-semibold text-[#efd2a0]">{save.coins} coins · {save.gems} gems</p>
        <Row icon="flask" title="Healing potion" detail={`Restores two hearts. Owned: ${save.potions}.`} action={<button disabled={save.coins<30} className={secondary} aria-label="Buy healing potion for 30 coins" onClick={()=>buy('coins',30,p=>({...p,potions:p.potions+1}),'Healing potion purchased.')}><Icon name="coin" size={16}/>30</button>}/>
        <Row icon="wand" title="Magical staff upgrade" detail={`Power ${save.power} / 5. Adds damage and speeds up casting.`} action={<button disabled={save.power>=5||save.coins<80*save.power} className={secondary} aria-label={`Upgrade staff for ${80*save.power} coins`} onClick={()=>buy('coins',80*save.power,p=>({...p,power:p.power+1}),'Staff upgraded.')}>{save.power>=5?'Max':<><Icon name="coin" size={16}/>{80*save.power}</>}</button>}/>
        <Row icon="gem" title="Gem pouch" detail="Exchange coins for 5 gems." action={<button disabled={save.coins<90} className={secondary} aria-label="Buy 5 gems for 90 coins" onClick={()=>buy('coins',90,p=>({...p,gems:p.gems+5}),'5 gems added.')}><Icon name="coin" size={16}/>90</button>}/>
        <button className={secondary} onClick={()=>{setReward('');setBoxOpen(false);show('Daily Rewards')}}><Icon name="gift"/> Mystery Box &amp; Lucky Wheel</button>
      </div>}
      {(modal==='Customize'||modal==='Pets')&&<div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
        {(modal==='Pets'?petList:outfitList).map(item=>{
          const pets=modal==='Pets', equipped=pets?save.pet===item.name:save.outfit===item.name, owned=(pets?save.pets:save.outfits).includes(item.name)
          return <div key={item.name} className="grid grid-cols-[60px_1fr_auto] items-center gap-2 rounded-xl border border-[#46365a] bg-[#21172f] p-2 sm:grid-cols-1 sm:justify-items-center sm:text-center"><Asset name={pets?'fox':'hero'} alt={item.name} style={{filter:item.tint}} className="h-14 w-14 object-contain sm:h-24 sm:w-24"/><p className="font-bold">{item.name}</p><button disabled={equipped||(!owned&&save.gems<item.cost)} className={`${secondary} w-full px-2`} aria-label={equipped?`${item.name} equipped`:owned?`Equip ${item.name}`:`Unlock ${item.name} for ${item.cost} gems`} onClick={()=>{
            const equip=(p:Save):Save=>pets?{...p,pet:item.name,pets:owned?p.pets:[...p.pets,item.name]}:{...p,outfit:item.name,outfits:owned?p.outfits:[...p.outfits,item.name]}
            if(owned)mutate(equip);else buy('gems',item.cost,equip,`${item.name} unlocked.`)
          }}>{equipped?'Equipped':owned?'Equip':<><Icon name="gem" size={16}/> {item.cost}</>}</button></div>
        })}
      </div>}
      {modal==='Daily Rewards'&&<div className="grid gap-4">
        <section className="grid justify-items-center gap-2.5 rounded-xl border border-[#49355f] bg-[#241833] p-3">
          <h3 className="font-display text-xl font-bold text-[#f5d9a4]">Lucky Wheel</h3>
          <div className="relative size-44"><div className="absolute left-1/2 z-10 -translate-x-1/2 -translate-y-1.5 text-[#ffe5ab] drop-shadow"><Icon name="down" size={26} fill="#ffe5ab"/></div>
            <div className="relative size-full rounded-full border-[5px] border-[#e2b968] bg-[conic-gradient(from_-30deg,#692f8b_0deg_60deg,#285779_60deg_120deg,#8c5039_120deg_180deg,#5a3a8a_180deg_240deg,#286c6e_240deg_300deg,#8d3f76_300deg_360deg)] shadow-[0_0_18px_#bb74eb69] transition-transform duration-[1500ms] ease-out" style={{transform:`rotate(${wheel}deg)`}}>
              {prizes.map((p,i)=><span key={p.label} title={p.label} className="absolute left-1/2 top-1/2 text-[#ffebba]" style={{transform:`translate(-50%,-50%) rotate(${i*60}deg) translateY(-54px)`}}><Icon name={p.icon} size={22}/></span>)}
              <span className="absolute left-1/2 top-1/2 grid size-10 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border border-[#f7d28a] bg-[#613a76] text-[#ffe19d]"><Icon name="spark" size={22}/></span>
            </div>
          </div>
          <button className={primary} onClick={spin} disabled={!!rolling||save.wheelDay===dayKey()}>{rolling==='wheel'?'Spinning…':save.wheelDay===dayKey()?'Available tomorrow':'Spin for free'}</button>
        </section>
        <section className="flex flex-wrap items-center gap-3 rounded-xl border border-[#49355f] bg-[#241833] p-3">
          <Asset name={boxOpen?'open':'chest'} alt={boxOpen?'Opened mystery box':'Mystery box'} className={`h-16 w-16 object-contain ${rolling==='box'?'animate-[box-shake_.65s_ease-in-out]':''} ${boxOpen?'drop-shadow-[0_0_13px_#ffcc79a0]':''}`}/>
          <div className="min-w-0 flex-1"><h3 className="font-display text-lg font-bold text-[#f5d9a4]">Mystery Box</h3><p className="text-sm text-[#d2bedf]">Coins, gems or potions inside.</p></div>
          <button className={secondary} disabled={!!rolling||save.coins<40} aria-label="Open mystery box for 40 coins" onClick={openBox}><Icon name="coin" size={18}/> 40</button>
        </section>
        {reward&&<p role="status" className="rounded-lg border border-[#75549a] bg-[#35224e] p-2.5 text-center font-bold text-[#ffe6a9]">{reward}</p>}
        <button onClick={()=>show('Daily Quests')} className={secondary}><Icon name="scroll"/> See Daily Quests</button>
      </div>}
      {modal==='Daily Quests'&&<div className="grid gap-2.5">
        <p className="mb-1 text-sm text-[#d3c0e5]">These quests reset each day on this device.</p>
        {daily.map(q=>{
          const count=q.id==='fire'?save.dayFlies:save.dayKills,claimed=save.daily.includes(q.id)
          return <Row key={q.id} icon={q.icon} title={q.name} detail={`${q.detail} · ${Math.min(count,q.max)}/${q.max} · ${q.coins} coins`} action={<button className={secondary} disabled={claimed||count<q.max} onClick={()=>mutate(p=>({...p,daily:[...p.daily,q.id],coins:p.coins+q.coins}))}>{claimed?'Claimed':'Claim'}</button>}/>
        })}
      </div>}
      {modal==='Achievements'&&<div className="grid gap-2.5">
        {badges.map(q=><Row key={q.id} icon={q.icon} title={q.name} detail={`${q.detail} · ${q.coins} coins`} action={<button className={secondary} disabled={save.badges.includes(q.id)||!q.test(save)} onClick={()=>mutate(p=>({...p,badges:[...p.badges,q.id],coins:p.coins+q.coins}))}>{save.badges.includes(q.id)?'Claimed':q.test(save)?'Claim':'Locked'}</button>}/>)}
      </div>}
      {message && modal!=='Daily Rewards'&&<p role="status" className="mt-3 rounded-lg border border-[#75549a] bg-[#35224e] p-2.5 text-center font-bold text-[#ffe6a9]">{message}</p>}
    </Dialog>}
  </div>
}
