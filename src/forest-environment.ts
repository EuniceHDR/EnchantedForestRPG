// Coordinates match the original maps at 768 × 512 (the Woods is a 2× source).
type Light = readonly [x: number, y: number, radius: number, color: string, crystal?: boolean]
type Grass = readonly [x: number, y: number, width: number, height: number]
type Waterfall = readonly [topX: number, topY: number, footX: number, footY: number, width: number]
const pink = '#ff99df', violet = '#c4a0ff', blue = '#8eeeff'
const lights: readonly (readonly Light[])[] = [
  [[46,155,26,pink],[101,98,23,pink],[290,23,22,pink],[325,10,19,violet],[550,23,25,pink],
    [578,62,24,violet],[35,360,33,pink],[706,315,18,pink],[725,435,34,pink],
    [139,56,35,blue,true],[521,39,22,blue,true],[616,99,23,blue,true],[104,331,31,blue,true],
    [94,426,27,blue,true],[671,426,30,blue,true]],
  [[115,37,67,pink],[264,57,26,pink],[326,33,25,blue],[616,34,47,pink],[689,108,23,pink],
    [734,213,46,pink],[36,334,53,pink],[102,369,27,pink],[652,436,55,pink],[584,456,25,violet]],
  [[168,43,57,blue,true],[331,43,28,violet,true],[533,50,53,violet,true],[595,61,24,blue,true],
    [39,204,49,violet,true],[62,410,63,blue,true],[223,480,36,violet,true],
    [706,248,31,blue,true],[693,387,61,violet,true],[508,480,30,blue,true],[752,125,28,violet,true]],
  [[51,168,22,blue],[361,47,23,violet],[587,149,20,blue],[689,333,25,blue],[611,395,22,blue],
    [272,452,24,blue],[364,466,20,violet],[50,267,18,blue]],
  [],
]
const grasses: readonly (readonly Grass[])[] = [
  [[117,240,45,29],[148,298,41,23],[184,202,47,22],[222,365,49,30],[263,457,47,28],
    [470,397,45,26],[565,357,46,30],[602,276,43,24],[562,171,46,25],[319,121,48,24]],
  [[164,160,45,22],[177,323,49,22],[256,394,52,23],[332,315,47,21],[508,383,51,24],
    [629,350,49,22],[655,274,43,24],[591,178,44,24],[474,96,51,24]],
  [],
  [[97,209,47,22],[176,187,47,26],[233,396,45,23],[336,421,39,21],[423,393,49,22],[613,348,47,26],[530,176,42,24]],
  [[166,143,32,18],[191,286,44,21],[124,367,35,20],[426,417,38,18],[549,418,45,19],[626,210,32,20]],
]
const waterfalls: readonly (readonly Waterfall[])[] = [
  [[719,28,710,149,22]], [], [[51,31,62,104,17],[685,29,675,117,19]], [], [],
]
const butterflyHomes = [
  [[154,208],[615,336],[489,95]], [[155,201],[582,326],[523,133]], [], [[117,210],[620,365]], [],
]
const motes = [29,23,17,24,11]
const leafCounts = [11,13,0,8,4]
const leafColors = [['#b4c46d','#7ca96d','#d0bb76'],['#e7a459','#d47a4d','#f7cb73'],[],['#9387c6','#829ccf','#b3a4db'],['#bd9068','#a57f5c']]
const wingColors = [['#ffb3db','#c6b3fa','#fcdd91'],['#ffe698','#fca3d9','#f7b288'],[],['#b8ddff','#d4baff'],[]]
const cycle = (n: number) => n - Math.floor(n)
const TAU = Math.PI * 2

type Environment = {
  grass: HTMLCanvasElement[]; water: HTMLCanvasElement[]; glows: HTMLCanvasElement[];
  motes: HTMLCanvasElement[]; wings: HTMLCanvasElement[]; leaves: HTMLCanvasElement[];
}
const cache = new WeakMap<HTMLImageElement, Environment>()

function layer(scene: HTMLImageElement, width: number, height: number) {
  const canvas = scene.ownerDocument.createElement('canvas')
  canvas.width = width
  canvas.height = height
  return canvas
}

function stamp(scene: HTMLImageElement, color: string, size: number, core = false) {
  const canvas = layer(scene,size,size), ctx = canvas.getContext('2d')
  if(!ctx)return canvas
  const r = size/2, halo = ctx.createRadialGradient(r,r,0,r,r,r)
  halo.addColorStop(0,`${color}ec`)
  halo.addColorStop(.46,`${color}68`)
  halo.addColorStop(1,`${color}00`)
  ctx.fillStyle=halo
  ctx.fillRect(0,0,size,size)
  if(core){
    ctx.fillStyle='#fff6d9';ctx.beginPath();ctx.arc(r,r,1.05,0,TAU);ctx.fill()
  }
  return canvas
}

function wingStamp(scene: HTMLImageElement, color: string) {
  const canvas=layer(scene,24,32), ctx=canvas.getContext('2d')
  if(!ctx)return canvas
  ctx.scale(2,2);ctx.translate(0,8)
  ctx.fillStyle=color
  ctx.beginPath();ctx.moveTo(0,1);ctx.bezierCurveTo(2,-6,12,-8,10,-2)
  ctx.quadraticCurveTo(9,1,5,1);ctx.quadraticCurveTo(9,3,6,6)
  ctx.quadraticCurveTo(3,8,0,1);ctx.fill()
  ctx.fillStyle='#fff4ff';ctx.globalAlpha=.7
  ctx.beginPath();ctx.ellipse(6.1,-2.8,2.65,1,-.48,0,TAU);ctx.fill()
  return canvas
}

function leafStamp(scene: HTMLImageElement, color: string) {
  const canvas=layer(scene,24,20), ctx=canvas.getContext('2d')
  if(!ctx)return canvas
  ctx.scale(2,2);ctx.translate(6,5)
  ctx.fillStyle=color
  ctx.beginPath();ctx.moveTo(-4,2);ctx.quadraticCurveTo(-4,-3,4,-4);ctx.quadraticCurveTo(5,1,-2,2);ctx.closePath();ctx.fill()
  ctx.strokeStyle='#f5de9f';ctx.lineWidth=.45;ctx.beginPath();ctx.moveTo(-5,3);ctx.lineTo(2,-2);ctx.stroke()
  return canvas
}

function prepare(scene: HTMLImageElement, world: number): Environment {
  const found = cache.get(scene)
  if(found)return found
  const sx=scene.naturalWidth/768, sy=scene.naturalHeight/512
  const grass = grasses[world].map(([x,y,w,h])=>{
    const canvas = layer(scene,w,h), ctx=canvas.getContext('2d')
    if(!ctx)return canvas
    ctx.drawImage(scene,(x-w/2)*sx,(y-h/2)*sy,w*sx,h*sy,0,0,w,h)
    ctx.globalCompositeOperation='destination-in'
    ctx.save();ctx.translate(w/2,h/2);ctx.scale(w/2,h/2)
    const mask=ctx.createRadialGradient(0,0,.26,0,0,1)
    mask.addColorStop(0,'#000')
    mask.addColorStop(.62,'#000b')
    mask.addColorStop(1,'#0000')
    ctx.fillStyle=mask;ctx.fillRect(-1,-1,2,2);ctx.restore()
    return canvas
  })
  const falls=waterfalls[world].map(([topX,topY,footX,footY,width])=>{
    const w=width-2,h=32,x=topX+(footX-topX)*.45,y=topY+(footY-topY)*.45
    const canvas=layer(scene,w,h),ctx=canvas.getContext('2d')
    if(!ctx)return canvas
    ctx.drawImage(scene,(x-w/2)*sx,(y-h/2)*sy,w*sx,h*sy,0,0,w,h)
    ctx.globalCompositeOperation='destination-in'
    ctx.translate(w/2,h/2);ctx.scale(w/2,h/2)
    const mask=ctx.createRadialGradient(0,0,.23,0,0,1)
    mask.addColorStop(0,'#000');mask.addColorStop(1,'#0000')
    ctx.fillStyle=mask;ctx.fillRect(-1,-1,2,2)
    return canvas
  })
  const colors = new Map<string,HTMLCanvasElement>()
  const glows = lights[world].map(([, , , color])=>{
    const existing=colors.get(color)
    if(existing)return existing
    const glow=stamp(scene,color,64);colors.set(color,glow);return glow
  })
  const result={
    grass,water:falls,glows,motes:[stamp(scene,'#ffe58b',14,true),stamp(scene,'#9bf8f3',14,true)],
    wings:wingColors[world].map(color=>wingStamp(scene,color)),
    leaves:leafColors[world].map(color=>leafStamp(scene,color)),
  }
  cache.set(scene,result)
  return result
}

function water(ctx: CanvasRenderingContext2D, [topX,topY,footX,footY,width]: Waterfall, t: number, texture: HTMLCanvasElement) {
  const length=footY-topY
  // Clip the vertical streaks to the painted ribbon; splashes sit on the pool.
  ctx.save()
  ctx.beginPath();ctx.moveTo(topX-width*.52,topY+1);ctx.lineTo(topX+width*.49,topY-2)
  ctx.lineTo(footX+width*.54,footY+1);ctx.lineTo(footX-width*.53,footY+1);ctx.closePath();ctx.clip()
  // Move feathered samples of the painted waterfall underneath the faster foam.
  for(let i=0;i<4;i++){
    const p=cycle(t*.53+i*.25), slide=p*(length+42)-21
    const x=topX+(footX-topX)*slide/length-width*.46
    ctx.globalAlpha=.42*Math.sin(p*Math.PI)
    ctx.drawImage(texture,x,topY+slide-22,width*.92,44)
  }
  ctx.lineCap='round';ctx.strokeStyle='#c2f7ff';ctx.lineWidth=.95
  for(let i=0;i<12;i++){
    const p=cycle(t*(.72+(i%4)*.087)+i*.618), tail=7+i%5*3
    const y=topY+p*(length+32)-16
    const x=topX+(footX-topX)*(y-topY)/length+(cycle(i*.618)-.5)*width*.91
    ctx.globalAlpha=(.14+(i%4)*.09)*Math.sin(p*Math.PI)
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+(footX-topX)*tail/length,y+tail);ctx.stroke()
  }
  ctx.restore()
  ctx.strokeStyle='#b8effb';ctx.lineWidth=1
  for(let i=0;i<3;i++){
    const p=cycle(t*.57+i/3)
    ctx.globalAlpha=.57*(1-p)*Math.min(1,p*6)
    ctx.beginPath();ctx.ellipse(footX+1,footY+5+p*9,5+p*19,2+p*6,.12,.04,Math.PI*.95);ctx.stroke()
  }
  ctx.fillStyle='#bbf9ff'
  for(let i=0;i<7;i++){
    const p=cycle(t*1.21+i*.247)
    ctx.globalAlpha=(1-p)*.72
    ctx.beginPath();ctx.arc(footX+(i-3)*(2+p*1.8),footY-1-Math.sin(p*Math.PI)*(5+i%3*3),.65+i%3*.24,0,TAU);ctx.fill()
  }
}

function butterfly(ctx: CanvasRenderingContext2D, x: number, y: number, t: number, i: number, wing: HTMLCanvasElement) {
  const phase = t*(.69+i*.13)+i*3.8
  const flight = .5+.5*Math.sin(phase*.73)
  const flap = .28+.84*Math.abs(Math.cos(t*9+Math.sin(phase*.73)*2.2+i*4))
  ctx.save()
  ctx.translate(x+Math.sin(phase)*25+Math.sin(phase*1.7)*10, y+Math.cos(phase*1.27)*15+Math.sin(t*3+i)*2.2*flight)
  ctx.rotate(Math.cos(phase)*.58)
  ctx.globalAlpha=.87
  for(let side=-1;side<=1;side+=2){
    ctx.save();ctx.scale(side*flap,1)
    ctx.drawImage(wing,0,-8,12,16)
    ctx.restore()
  }
  ctx.fillStyle='#49364e';ctx.beginPath();ctx.ellipse(0,0,1,2.9,-.1,0,TAU);ctx.fill()
  ctx.restore()
}

/** Paint-only decoration behind entities. No inputs, collision or collectible state. */
export function paintEnvironment(ctx: CanvasRenderingContext2D, scene: HTMLImageElement, world: number, t: number, width: number, height: number, still: boolean) {
  if(still)return
  const layers=prepare(scene,world)
  ctx.save()
  ctx.scale(width/768,height/512)
  grasses[world].forEach(([x,y,w,h],i)=>{
    const gust=Math.sin(t*1.65+x*.035+y*.024)+.38*Math.sin(t*2.4+i)
    ctx.globalAlpha=.88
    ctx.save()
    // Shear around the base so the tops sway while the roots stay put.
    const shear=gust*.16
    ctx.transform(1,0,shear,1,x-w/2-shear*h,y-h/2)
    ctx.drawImage(layers.grass[i],0,0,w,h)
    ctx.restore()
  })
  waterfalls[world].forEach((fall,i)=>water(ctx,fall,t,layers.water[i]))
  lights[world].forEach(([x,y,r,color,crystal],i)=>{
    const pulse=.5+.5*Math.sin(t*(1+i%4*.19)+i*2.31)
    ctx.globalAlpha=.11+.30*pulse
    ctx.drawImage(layers.glows[i],x-r,y-r,r*2,r*2)
    if(crystal){
      // Short, staggered facet glints keep the crystals distinct from the cap glow.
      const flash=Math.max(0,(pulse-.78)/.22)
      if(flash>.02){
        const p=cycle(t*.43+i*.37), gx=x+(p-.5)*r*.21, gy=y-r*.34+p*r*.55
        ctx.globalAlpha=flash*.67;ctx.fillStyle=color
        ctx.beginPath();ctx.moveTo(gx,gy-4);ctx.lineTo(gx+1.2,gy);ctx.lineTo(gx,gy+4);ctx.lineTo(gx-1.2,gy);ctx.fill()
      }
    }
  })
  for(let i=0;i<motes[world];i++){
    const bank=i%2, seed=cycle(i*.618+world*.14), p=t*(.52+i%4*.13)+i*2.4
    const x=(bank?583:24)+seed*156+Math.sin(p)*16+Math.sin(p*.51)*10
    const y=42+cycle(i*.381+world*.26)*419+Math.cos(p*.74)*12+Math.sin(p*1.37)*5
    const blink=.5+.5*Math.sin(t*(1.4+i%5*.24)+i*7.1)
    ctx.globalAlpha=.13+.76*blink*blink
    const size=i%4===0?15:11
    ctx.drawImage(layers.motes[world===2||world===3||i%5===0?1:0],x-size/2,y-size/2,size,size)
  }
  butterflyHomes[world].forEach(([x,y],i)=>butterfly(ctx,x,y,t,i,layers.wings[i]))
  for(let i=0;i<leafCounts[world];i++){
    const p=cycle(t*(.061+i%5*.014)+i*.618), phase=t*(1.7+i%3*.25)+i*5
    const x=28+cycle(i*.381+world*.15)*680+Math.sin(phase*.59)*21+51*p+Math.sin(t*1.65+i)*5
    const y=p*456-8+Math.cos(phase)*9
    ctx.save()
    ctx.translate(x,y);ctx.rotate(phase*.42+Math.sin(phase)*.8);ctx.scale(.27+.73*Math.abs(Math.cos(phase)),1)
    ctx.globalAlpha=.73*Math.min(1,p*12,(1-p)*12)
    ctx.drawImage(layers.leaves[i%layers.leaves.length],-6,-5,12,10)
    ctx.restore()
  }
  ctx.restore()
}
