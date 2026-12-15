import test from 'node:test'
import assert from 'node:assert/strict'
import { paintEnvironment } from '../src/forest-environment.ts'

function canvasContext() {
  const calls=[], stack=[]
  const ctx=new Proxy({globalAlpha:1}, {
    get(target, key) {
      if (key in target) return target[key]
      return (...args)=>{
        for (const value of args) if(typeof value==='number') assert.ok(Number.isFinite(value))
        calls.push([key,...args.map(value=>typeof value==='object'?'image':value)])
        if(key==='save')stack.push(ctx.globalAlpha)
        if(key==='restore'){
          assert.ok(stack.length,'canvas restore must match a save')
          ctx.globalAlpha=stack.pop()
        }
        if(key==='createRadialGradient')return {addColorStop(){}}
      }
    },
  })
  return {ctx,calls,stack}
}

function mapImage(w,h) {
  let preparations=0
  const image={naturalWidth:w,naturalHeight:h,ownerDocument:{createElement(tag) {
    assert.equal(tag,'canvas')
    preparations++
    return {getContext:()=>canvasContext().ctx}
  }}}
  return {image,preparations:()=>preparations}
}

test('each world animates with bounded draw work and cached artwork patches',()=>{
  for(let i=0;i<5;i++){
    const art=mapImage(i===0?1536:768,i===0?1024:512)
    const {ctx,calls,stack}=canvasContext()
    paintEnvironment(ctx,art.image,i,0,1000,550,false)
    const first=calls.splice(0), prepared=art.preparations()
    assert.ok(prepared>0)
    assert.ok(first.some(([method])=>method==='drawImage'))
    assert.equal(first.some(([method])=>method==='clip'),i===0||i===2)
    paintEnvironment(ctx,art.image,i,.53,1000,550,false)
    assert.equal(art.preparations(),prepared)
    assert.notDeepEqual(calls,first)
    assert.ok(calls.length<500)
    assert.equal(stack.length,0)
    assert.equal(ctx.globalAlpha,1)
  }
})

test('reduced motion leaves the original map unaltered',()=>{
  const art=mapImage(1536,1024)
  const {ctx,calls}=canvasContext()
  paintEnvironment(ctx,art.image,0,3,1000,550,true)
  assert.equal(art.preparations(),0)
  assert.deepEqual(calls,[])
})
