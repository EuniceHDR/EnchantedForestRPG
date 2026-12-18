import { paintEnvironment } from './forest-environment.ts'

export const W = 1000, H = 550
export const worlds = [
  { name: 'Whispering Woods', icon: 'tree', color: '#9ce7b9', enemy: 'Bramble Sprite', boss: 'Ancient Thornback', title: 'A Spark in the Woods' },
  { name: 'Mushroom Kingdom', icon: 'mushroom', color: '#f9a9e8', enemy: 'Spore Hopper', boss: 'The Spore Sovereign', title: 'Among the Toadstools' },
  { name: 'Crystal Cavern', icon: 'gem', color: '#7aebff', enemy: 'Shard Crawler', boss: 'The Prism Golem', title: 'Light Beneath the Stone' },
  { name: 'Moonlight Forest', icon: 'moon', color: '#c8b3ff', enemy: 'Moon Wisp', boss: 'The Eclipse Warden', title: 'The Silver Trail' },
  { name: 'Forgotten Castle', icon: 'castle', color: '#ffdb96', enemy: 'Hollow Knight', boss: 'The Hollow King', title: 'Echoes of a Crown' },
] as const
export type Kind = 'fly' | 'coin' | 'gem' | 'key' | 'heart'
export type Point = { x: number; y: number }
type Enemy = Point & { hp: number; max: number; boss: boolean; hit: number; phase: number; left: boolean; type: number }
type Item = Point & { kind: Kind; taken: boolean }
type Spark = Point & { vx: number; vy: number; life: number; color: string }
type Spell = Point & { vx: number; vy: number; life: number }
type Hazard = Point & { r: number; life: number; max: number }
export type Save = {
  checkpoints?: Partial<Record<number, Game>>;
  coins: number; gems: number; unlocked: number; level: number; cleared: number[]; flies: number; kills: number; chests: number;
  potions: number; power: number; outfits: string[]; outfit: string; pets: string[]; pet: string; wheelDay: string;
  day: string; dayFlies: number; dayKills: number; daily: string[]; badges: string[]; music: boolean; sound: boolean; tutorial: boolean;
}
export const dayKey = (date = new Date()) => `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`
export const freshSave = (): Save => ({
  coins: 120, gems: 15, unlocked: 1, level: 1, cleared: [], flies: 0, kills: 0, chests: 0, potions: 1,
  power: 1, outfits: ['Violet'], outfit: 'Violet', pets: ['Ember'], pet: 'Ember', wheelDay: '', day: dayKey(),
  dayFlies: 0, dayKills: 0, daily: [], badges: [], music: false, sound: true, tutorial: false,
})
export const refreshDay = (s: Save): Save => s.day === dayKey() ? s : { ...s, day: dayKey(), dayFlies: 0, dayKills: 0, daily: [] }
export const load = (): Save => {
  try { return refreshDay({ ...freshSave(), ...JSON.parse(localStorage.getItem('enchanted-forest-v1') || '{}') }) }
  catch { return freshSave() }
}
export type Goal = { kind: 'fly' | 'chest' | 'kill' | 'gem' | 'boss'; target: number; label: string; icon: string }
export type Game = {
  level: number; world: number; p: Point; pet: Point; hp: number; time: number; started: boolean; moving: boolean; running: boolean; face: Point;
  hurt: number; cast: number; wave: number; cooldown: number; enemies: Enemy[]; items: Item[]; obstacles: (Point & { r: number })[];
  chest: Point; opened: boolean; openTime: number; key: boolean; flies: number; kills: number; gems: number; bossDown: boolean;
  goals: Goal[]; status: 'playing' | 'won' | 'lost'; sparks: Spark[]; spells: Spell[]; hazards: Hazard[]; bossTimer: number; moved: boolean; attacked: boolean;
}
export const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)
const spots = [
  [551,285],[425,218],[622,174],[737,326],[323,337],[448,172],[526,405],[716,231],[393,288],[545,204],[270,275],
  [484,256],[589,333],[663,290],[370,390],[711,384],[340,182],[344,281],[593,217],[464,399],[675,174],[796,310],
]
const glyphs = (i: number) => ({ x: spots[i][0], y: spots[i][1] })
export function createGame(level: number): Game {
  const world = Math.floor((level - 1) / 10), boss = level % 10 === 0
  const flyTarget = 5 + Math.floor(world / 2)
  const huntTarget = 2 + world
  const pattern = (level - 1) % 3
  const goals: Goal[] = boss
    ? [{ kind: 'boss', target: 1, label: `Defeat ${worlds[world].boss}`, icon: 'sword' }, { kind: 'chest', target: 1, label: 'Open the royal chest', icon: 'chest' }]
    : pattern === 0 ? [{ kind: 'fly', target: flyTarget, label: 'Collect glowing fireflies', icon: 'fly' }, { kind: 'chest', target: 1, label: 'Open the treasure chest', icon: 'chest' }]
    : pattern === 1 ? [{ kind: 'kill', target: huntTarget, label: `Defeat ${worlds[world].enemy}s`, icon: 'sword' }, { kind: 'chest', target: 1, label: 'Open the treasure chest', icon: 'chest' }]
    : [{ kind: 'gem', target: 3, label: 'Recover the scattered gems', icon: 'gem' }, { kind: 'fly', target: flyTarget, label: 'Collect glowing fireflies', icon: 'fly' }]
  const items: Item[] = [
    ...Array.from({ length: flyTarget }, (_, i): Item => ({ ...glyphs(i), kind: 'fly', taken: false })),
    ...[7, 8, 9, 10, 11, 21].map((i): Item => ({ ...glyphs(i), kind: 'coin', taken: false })),
    ...[12, 14, 17].map((i): Item => ({ ...glyphs(i), kind: 'gem', taken: false })),
    { ...glyphs(13), kind: 'key', taken: false }, { ...glyphs(20), kind: 'heart', taken: false },
  ]
  if (level > 1) items.forEach((item, i) => {
    item.x += Math.sin(level * 1.73 + i * 2.7) * 27
    item.y += Math.cos(level * 1.39 + i * 3.1) * 20
  })
  const enemySpots = [[702,219],[328,225],[577,145],[776,294],[268,330],[747,414],[419,139],[581,408]]
  const enemies = enemySpots.slice(0, Math.min(8, 2 + Math.floor((level + 1) / 4))).map(([x,y], i): Enemy => {
    const hp = (boss && i === 0) ? 9 + world * 3 : 1 + Math.floor((level + 3) / 14)
    return { x, y, hp, max: hp, boss: boss && i === 0, hit: 0, phase: i * 2.1, left: i % 2 === 0, type: (i + world) % 2 }
  })
  const obstacles=[{x:385,y:268,r:21},{x:606,y:253,r:24}, {x:560,y:376,r:17}, {x:762,y:255,r:21}].slice(0, level === 1 ? 2 : world < 3 ? 3 : 4)
  if(level>1) obstacles.forEach((o,i)=>{o.x+=Math.sin(level*.92+i)*21;o.y+=Math.cos(level*.63+i)*15})
  for(const item of items) for(const o of obstacles) if(dist(item,o)<o.r+19) {
    const angle=Math.atan2(item.y-o.y,item.x-o.x)
    item.x=o.x+Math.cos(angle)*(o.r+24);item.y=o.y+Math.sin(angle)*(o.r+24)
  }
  return { level, world, p:{x:477,y:344}, pet:{x:418,y:374}, hp:5, time:0, started:false, moving:false, running:false, face:{x:1,y:0},
    hurt:0, cast:0, wave:0, cooldown:0, enemies, items, obstacles,
    chest:{x:664,y:380}, opened:false, openTime:0, key:false, flies:0, kills:0, gems:0, bossDown:false,
    goals, status:'playing', sparks:[], spells:[], hazards:[], bossTimer:3.8, moved:false, attacked:false }
}
export function resumeLevel(save: Save, level: number): Game {
  const checkpoint = save.checkpoints?.[level]
  if (checkpoint?.status !== 'playing' || checkpoint.level !== level || !checkpoint.started) return createGame(level)
  return { ...structuredClone(checkpoint), moving: false, running: false }
}

export function saveLevel(save: Save, game: Game): Save {
  const checkpoints = { ...save.checkpoints }
  if (game.status === 'playing' && game.started) {
    checkpoints[game.level] = { ...structuredClone(game), moving: false, running: false, sparks: [] }
  } else {
    delete checkpoints[game.level]
  }
  return { ...save, checkpoints }
}

export function progress(g: Game, goal: Goal) {
  return Math.min(goal.target, ({fly:g.flies, chest:+g.opened, kill:g.kills, gem:g.gems, boss:+g.bossDown})[goal.kind])
}
const colors = {fly:'#ffe99a', coin:'#ffca58', gem:'#85efff', key:'#ffda75', heart:'#ff8fba'}
export type Event = Kind | 'kill' | 'chest' | 'attack' | 'hurt' | 'win' | 'lose' | 'dash' | 'heal'
function burst(g: Game, p: Point, color: string, n = 12) {
  for(let i=0;i<n;i++) {
    const angle=i/n*Math.PI*2, speed=28+Math.random()*95
    g.sparks.push({...p,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,life:.35+Math.random()*.42,color})
  }
}
function move(g: Game, p: Point, x: number, y: number, pad: number) {
  const valid = (n: Point) => n.x > 175 + pad && n.x < 835 - pad && n.y > 105 + pad && n.y < 462 - pad &&
    !g.obstacles.some(o => dist(n,o) < o.r + pad)
  if(valid({x:p.x+x,y:p.y})) p.x += x
  if(valid({x:p.x,y:p.y+y})) p.y += y
}
export function act(g: Game, action: 'attack' | 'dash' | 'heal', power: number, emit: (e: Event) => void) {
  if(g.status !== 'playing') return false
  if(action === 'heal') {
    if(g.hp === 5) return false
    g.hp = Math.min(5,g.hp+2); burst(g,g.p,'#ff9cce'); emit('heal'); return true
  }
  if(action === 'dash') {
    if(g.wave > 0) return false
    g.wave=2.4; g.hurt=Math.max(g.hurt,.35); g.started=true
    for(let i=0;i<9;i++) { move(g,g.p,g.face.x*10,g.face.y*10,10); if(i%2===0) burst(g,g.p,'#92e6ff',4) }
    emit('dash'); return true
  }
  if(g.cooldown > 0) return false
  g.started=true; g.attacked=true; g.cast=.25; g.cooldown=Math.max(.23,.47-power*.025)
  const target = g.enemies.filter(e=>e.hp>0 && dist(e,g.p)<320).sort((a,b)=>dist(a,g.p)-dist(b,g.p))[0]
  const aim=target ? {x:target.x-g.p.x,y:target.y-g.p.y} : g.face
  const len=Math.hypot(aim.x,aim.y)||1
  g.face={x:aim.x/len,y:aim.y/len}
  g.spells.push({x:g.p.x+g.face.x*14,y:g.p.y+g.face.y*14,vx:g.face.x*465,vy:g.face.y*465,life:.72})
  burst(g,{x:g.p.x,y:g.p.y-22},'#cf9dff',9); emit('attack'); return true
}
export function step(g: Game, dt: number, direction: Point, run: boolean, power: number, emit: (e: Event) => void) {
  if(g.status !== 'playing') return
  g.time+=dt; g.hurt=Math.max(0,g.hurt-dt); g.cast=Math.max(0,g.cast-dt)
  g.cooldown=Math.max(0,g.cooldown-dt); g.wave=Math.max(0,g.wave-dt)
  const mag=Math.hypot(direction.x,direction.y)
  g.moving=mag>.06; g.running=run && g.moving
  if(g.moving) {
    g.started=true; g.moved=true
    g.face={x:direction.x/mag,y:direction.y/mag}
    const speed=(run?233:170)*dt*Math.min(1,mag)
    move(g,g.p,g.face.x*speed,g.face.y*speed,10)
  }
  const petDistance=dist(g.p,g.pet)
  if(petDistance>52) {
    const speed=Math.min(petDistance-49,(petDistance>100?280:197)*dt)
    g.pet.x+=(g.p.x-g.pet.x)/petDistance*speed; g.pet.y+=(g.p.y-g.pet.y)/petDistance*speed
  }
  for(const i of g.items) if(!i.taken && dist(i,g.p)<33 && (i.kind!=='heart' || g.hp<5)) {
    i.taken=true
    if(i.kind==='fly') g.flies++
    if(i.kind==='gem') g.gems++
    if(i.kind==='key') g.key=true
    if(i.kind==='heart') g.hp++
    burst(g,i,colors[i.kind]); emit(i.kind)
  }
  if(!g.opened && g.key && dist(g.p,g.chest)<49 && (g.level%10!==0 || g.bossDown)) {
    g.opened=true; g.openTime=g.time; g.key=false; burst(g,{x:g.chest.x,y:g.chest.y-24},'#ffcd64',35); emit('chest')
  }
  const damage=()=>{
    if(g.hurt)return
    g.hp--;g.hurt=1.45;burst(g,g.p,'#ff76a7');emit('hurt')
    if(g.hp<=0){g.hp=0;g.status='lost';emit('lose')}
  }
  const boss=g.enemies.find(e=>e.boss&&e.hp>0)
  if(boss&&g.started){
    g.bossTimer-=dt
    if(g.bossTimer<=0){
      g.bossTimer=5-g.world*.4
      const p=g.p,max=g.world===0?1.35:1.05
      const marks = [
        [{...boss,r:93}],
        [{...p,r:42},{x:p.x+81,y:p.y+26,r:36},{x:p.x-81,y:p.y-26,r:36}],
        Array.from({length:5},(_,i)=>({x:p.x+(i-2)*44,y:p.y,r:28})),
        [{...p,r:43},...Array.from({length:4},(_,i)=>({x:p.x+Math.cos(i*Math.PI/2)*80,y:p.y+Math.sin(i*Math.PI/2)*80,r:30}))],
        [{...boss,r:111},{...p,r:64}],
      ][g.world]
      g.hazards.push(...marks.map(({x,y,r})=>({x,y,r,life:max,max})))
    }
  }
  for(const hazard of g.hazards){
    hazard.life-=dt
    if(hazard.life<=0){
      burst(g,hazard,worlds[g.world].color,21)
      if(dist(hazard,g.p)<hazard.r)damage()
    }
  }
  g.hazards=g.hazards.filter(h=>h.life>0)
  if(g.hp<=0)return
  for(const e of g.enemies) {
    if(e.hp<=0) continue
    e.hit=Math.max(0,e.hit-dt)
    if(!g.started) continue
    const d=dist(g.p,e), radius=e.boss?43:27, phase=(g.time+e.phase)%5
    if(d>radius-6) {
      const gait=g.world===1?(phase>3.1?1.6:.78):g.world===2?.85:g.world===3?1.17:1
      const speed=(e.boss?(phase>3.9?114:35):((g.level===1?24:31)+g.level*.92+e.type*6)*gait)*dt
      const bearing=Math.atan2(g.p.y-e.y,g.p.x-e.x)+(g.world===3&&d>70?Math.sin(phase*2.6)*.42:0)
      const x=Math.cos(bearing), y=Math.sin(bearing)
      e.left=x<0
      const a={x:e.x,y:e.y}; move(g,e,x*speed,y*speed,e.boss?13:8)
      if(dist(a,e)<speed*.28) move(g,e,-y*speed,x*speed,8)
      for(const other of g.enemies) if(other!==e && other.hp>0) {
        const gap=dist(e,other), min=e.boss||other.boss?37:24
        if(gap>0 && gap<min) move(g,e,(e.x-other.x)/gap*dt*36,(e.y-other.y)/gap*dt*36,8)
      }
    }
    if(d<radius)damage()
    if(g.hp<=0)return
  }
  for(const s of g.spells) {
    s.x+=s.vx*dt; s.y+=s.vy*dt; s.life-=dt
    const e=g.enemies.find(e=>e.hp>0 && dist(s,e)<(e.boss?46:32))
    if(e && s.life>0) {
      e.hp-=power; e.hit=.22; s.life=0; burst(g,{x:e.x,y:e.y-20},e.boss?'#ff9a6c':'#d6a6ff',16)
      if(e.hp<=0) {g.kills++; if(e.boss) { g.bossDown=true;g.hazards=[]; burst(g,e,'#ffdd8e',28) } emit('kill')}
    }
  }
  g.spells=g.spells.filter(s=>s.life>0)
  for(const s of g.sparks){s.x+=s.vx*dt;s.y+=s.vy*dt;s.life-=dt}
  g.sparks=g.sparks.filter(s=>s.life>0)
  if(g.goals.every(goal=>progress(g,goal)>=goal.target) && (!g.opened || g.time-g.openTime>.85)) {g.status='won'; emit('win')}
}

export const forestAsset = (name: string) => `/forest/${name}.webp`
export function getImages() {
  return Object.fromEntries(['hero','fox','goblin','slime','chest','open',...worlds.map((_,i)=>`world-${i}`)].map(name=>{
    const img=new Image(); img.src=forestAsset(name); return [name,img]
  }))
}
const visible = (img: HTMLImageElement | undefined) => img?.complete && img.naturalWidth > 0
export function paint(ctx: CanvasRenderingContext2D, g: Game, art: ReturnType<typeof getImages>, save: Save, ambient: number, still: boolean, spriteStretch=1) {
  const t=still?0:ambient, scene=art[`world-${g.world}`]
  ctx.clearRect(0,0,W,H)
  if(visible(scene)) {
    ctx.drawImage(scene,0,0,W,H)
    paintEnvironment(ctx,scene,g.world,ambient,W,H,still)
  }
  else {
    const grass=ctx.createRadialGradient(W*.5,H*.52,28,W*.5,H*.52,W*.6)
    grass.addColorStop(0,['#537b39','#a25b43','#28496f','#464471','#71634f'][g.world]);grass.addColorStop(1,'#112e30')
    ctx.fillStyle=grass;ctx.fillRect(0,0,W,H)
    for(let j=0;j<50;j++) { const x=(j*123.83)%W,y=(j*79.69)%H; if(x>170&&x<830&&y>115&&y<460) continue; ctx.fillStyle=j%3===0?'#28604f':'#16493d'; ctx.beginPath();ctx.arc(x,y,14+j%8*3,0,7);ctx.fill() }
  }
  const vignette=ctx.createLinearGradient(0,0,0,H)
  vignette.addColorStop(0,'#0710188a');vignette.addColorStop(.33,'#07101800');vignette.addColorStop(.65,'#07101800');vignette.addColorStop(1,'#0a1020b3')
  ctx.fillStyle=vignette;ctx.fillRect(0,0,W,H)
  const ellipse=(x:number,y:number,rx:number,ry:number,color:string)=>{ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,7);ctx.fill()}
  const glow=(x:number,y:number,r:number,color:string)=>{const a=ctx.createRadialGradient(x,y,0,x,y,r);a.addColorStop(0,color);a.addColorStop(1,`${color.slice(0,7)}00`);ctx.fillStyle=a;ctx.fillRect(x-r,y-r,r*2,r*2)}
  const polygon=(points:number[][], fill:string|CanvasGradient, stroke?:string)=>{
    ctx.fillStyle=fill;ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fill()
    if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=1.6;ctx.stroke()}
  }
  const sprite=(name:string,x:number,y:number,h:number,flip=false,rotation=0,filter='none')=>{
    const img=art[name], w=visible(img)?h*img.naturalWidth/img.naturalHeight:h*.83
    ctx.save();ctx.translate(x,y);ctx.rotate(rotation);ctx.scale(flip?-spriteStretch:spriteStretch,1);ctx.filter=filter
    if(visible(img)) ctx.drawImage(img,-w/2,-h,w,h)
    else {ctx.font=`${h*.66}px sans-serif`;ctx.textAlign='center';ctx.fillText(({hero:'🧙',fox:'🦊',goblin:'👹',slime:'💧',chest:'🎁',open:'🏆'} as Record<string,string>)[name],0,-7)}
    ctx.restore()
  }
  const entities: {y:number;draw:()=>void}[]=[]
  for(const hazard of g.hazards){
    const charge=1-hazard.life/hazard.max
    ellipse(hazard.x,hazard.y,hazard.r,hazard.r,'#c8447952')
    ellipse(hazard.x,hazard.y,hazard.r*charge,hazard.r*charge,'#e27a9a60')
    ctx.strokeStyle='#ffb6cc';ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(hazard.x,hazard.y,hazard.r,hazard.r,0,0,7);ctx.stroke()
  }
  for(const [i,o] of g.obstacles.entries()) entities.push({y:o.y,draw:()=>{
    ellipse(o.x+3,o.y+1,o.r+6,9,'#11272e9b')
    ctx.save();ctx.translate(o.x,o.y);const r=o.r
    polygon([[-r,0],[-r+3,-r*.55],[-r*.2,-r*.95],[r*.57,-r*.69],[r,0],[r*.36,6],[-r*.43,5]],g.world===2?'#477698':'#57816b','#243e40')
    polygon([[-r+3,-r*.55],[-r*.2,-r*.95],[r*.57,-r*.69],[r*.3,-r*.43],[-r*.5,-r*.37]],i%2?'#94ae7b':'#90a992')
    polygon([[-r*.43,5],[-r*.5,-r*.37],[r*.3,-r*.43],[r*.36,6]],'#3c5d57');ctx.restore()
  }})
  for(const [i,item] of g.items.entries()) if(!item.taken) entities.push({y:item.y,draw:()=>{
    const bob=Math.sin(t*3+i)*3;const h=item.kind==='fly'?17:13
    ellipse(item.x,item.y+3,12,4,'#13272c70');ctx.save();ctx.translate(item.x,item.y-h+bob)
    glow(0,0,item.kind==='fly'?24:22,`${colors[item.kind]}9c`)
    if(item.kind==='fly') {
      ctx.save();ctx.rotate(Math.sin(t*5+i)*.26);ellipse(-5,-3,7,3,'#fff5bbd9');ellipse(5,-3,7,3,'#fff5bbd9');ellipse(0,1,5,5,'#ffdb5e');ellipse(-1,0,2.5,3,'#fffac9');ctx.restore()
      ellipse(-12,6,1.3,1.3,'#fff6ae');ellipse(11,-10,1.1,1.1,'#fff6ae')
    }
    if(item.kind==='coin') {
      const w=7+Math.abs(Math.cos(t*2+i))*3;ellipse(1,1,w+2,11,'#774323');ellipse(0,-1,w+1,11,'#ffdc79');ellipse(0,-1,w-1,8,'#d78729');ellipse(-1,-2,w-3,7,'#ffc251');polygon([[0,-7],[3,-2],[0,3],[-3,-2]],'#fff1a4')
    }
    if(item.kind==='gem') {
      polygon([[0,-14],[9,-6],[7,5],[0,11],[-8,5],[-10,-5]],'#53d9f8','#b3fbff')
      polygon([[0,-13],[1,-3],[-9,-5]],'#e0ffff');polygon([[1,-3],[8,-6],[7,5],[0,10]],'#2286cd');polygon([[-8,5],[1,-3],[0,10]],'#72f2ff')
    }
    if(item.kind==='key') {
      ctx.rotate(-.55);ctx.strokeStyle='#ffd870';ctx.lineWidth=4;ctx.beginPath();ctx.arc(0,-6,5.5,0,7);ctx.moveTo(0,0);ctx.lineTo(0,13);ctx.lineTo(5,13);ctx.moveTo(0,8);ctx.lineTo(4,8);ctx.stroke()
    }
    if(item.kind==='heart') {ctx.fillStyle='#ff87b3';ctx.beginPath();ctx.moveTo(0,10);ctx.bezierCurveTo(-24,-7,-7,-17,0,-7);ctx.bezierCurveTo(7,-17,24,-7,0,10);ctx.fill()}
    ctx.restore()
  }})
  entities.push({y:g.chest.y,draw:()=>{
    const {x,y}=g.chest;const opening=g.opened && g.time-g.openTime<.85
    ellipse(x,y,37,9,'#15292b99');glow(x,y-20,opening?78:42,opening?'#ffde83d8':'#ffd7795c')
    sprite(g.opened?'open':'chest',x,y+1-Math.sin(opening?(g.time-g.openTime)/.85*Math.PI:0)*12,g.opened?79:66,false,g.opened?0:Math.sin(t*2.3)*.025)
    if(!g.opened){ellipse(x+23,y-50+Math.sin(t*3)*4,2,2,'#fff4b4');ellipse(x-24,y-37+Math.cos(t*3)*4,1.5,1.5,'#fff4b4')}
  }})
  enemiesForDraw()
  function enemiesForDraw() {
    for(const e of g.enemies) if(e.hp>0) entities.push({y:e.y,draw:()=>{
      const h=e.boss?104:(e.type?55:68), phase=(g.time+e.phase)%5
      ellipse(e.x,e.y,h*.38,8,'#11212a9e')
      if(e.boss){ctx.strokeStyle=phase>3.15?'#ff916e':'#ffc36d80';ctx.lineWidth=phase>3.15?4:2;ctx.beginPath();ctx.ellipse(e.x,e.y,53,21,0,0,7);ctx.stroke()}
      const hue=e.type?[0,112,0,51,160][g.world]:[0,65,22,42,-40][g.world]
      sprite(e.type?'slime':'goblin',e.x,e.y-1-Math.sin(t*5+e.phase)*3,h,e.left,Math.sin(t*4+e.phase)*.04,e.hit?'brightness(1.8)':`hue-rotate(${hue}deg)`)
      if(e.boss||e.hp<e.max) {ctx.fillStyle='#260d2b';ctx.fillRect(e.x-h*.35,e.y-h-10,h*.7,6);ctx.fillStyle=e.boss?'#ff9e85':'#f1a6fb';ctx.fillRect(e.x-h*.35,e.y-h-10,h*.7*e.hp/e.max,6)}
    }})
  }
  entities.push({y:g.pet.y,draw:()=>{
    ellipse(g.pet.x,g.pet.y,22,6,'#13232b8c')
    sprite('fox',g.pet.x,g.pet.y-Math.sin(t*(g.moving?13:4))*2,51,g.p.x<g.pet.x,Math.sin(t*(g.moving?14:3))*.055,save.pet==='Frost'?'hue-rotate(160deg) saturate(.85)':save.pet==='Blossom'?'hue-rotate(295deg)':'none')
  }})
  entities.push({y:g.p.y,draw:()=>{
    ellipse(g.p.x,g.p.y,29,8,'#14232c96');ctx.strokeStyle='#bda3ff9a';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(g.p.x,g.p.y,27,8,0,0,7);ctx.stroke()
    if(g.hurt>0 && Math.floor(t*15)%2 && !still) ctx.globalAlpha=.48
    const speed=g.running?20:g.moving?14:3.8,bob=Math.sin(t*speed)*(g.running?5:g.moving?3:1.5)
    sprite('hero',g.p.x,g.p.y+bob,88,g.face.x<-.1,g.cast?g.face.x*.23:Math.sin(t*speed)*(g.moving?.095:.018),save.outfit==='Moonweave'?'hue-rotate(50deg)':save.outfit==='Dawn Cloak'?'hue-rotate(122deg)':'none')
    ctx.globalAlpha=1
    if(g.cast) glow(g.p.x+g.face.x*28,g.p.y-48,37,'#ba95ffdb')
  }})
  entities.sort((a,b)=>a.y-b.y).forEach(e=>e.draw())
  for(const s of g.spells) {
    const x=s.x,y=s.y-25;glow(x,y,34,'#b357ffdc');ctx.strokeStyle='#cf9dff';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(x-s.vx*.056,y-s.vy*.056);ctx.lineTo(x,y);ctx.stroke();ellipse(x,y,7,7,'#fbecff')
  }
  for(const s of g.sparks) {ctx.globalAlpha=Math.min(1,s.life*3);ellipse(s.x,s.y,2.5,2.5,s.color)}
  ctx.globalAlpha=1
}
