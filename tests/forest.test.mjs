import test from 'node:test'
import assert from 'node:assert/strict'
import { act, createGame, dayKey, dist, freshSave, load, progress, refreshDay, step, worlds } from '../src/forest.ts'

const still={x:0,y:0}
function tick(game, frames, direction=still, emit=()=>{}, power=1, run=false) {
  for(let n=0;n<frames;n++) step(game,1/60,direction,run,power,emit)
}
function walkTo(game, target, emit) {
  for(let n=0;n<180&&dist(game.p,target)>8;n++) {
    const angle=Math.atan2(target.y-game.p.y,target.x-game.p.x)
    const offset=[0,.6,-.6,1.3,-1.3,1.8,-1.8,2.2,-2.2].find(turn=>{
      const p={x:game.p.x+Math.cos(angle+turn)*8,y:game.p.y+Math.sin(angle+turn)*8}
      return game.obstacles.every(o=>dist(p,o)>o.r+11)
    })??0
    tick(game,1,{x:Math.cos(angle+offset),y:Math.sin(angle+offset)},emit)
  }
  assert.ok(dist(game.p,target)<10,`Could not reach ${JSON.stringify(target)}`)
}

test('movement activates the tutorial, a run is faster, obstacles block, and Ember follows',()=>{
  const walking=createGame(1), running=createGame(1)
  const initial=dist(walking.p,walking.pet)
  tick(walking,26,{x:1,y:0});tick(running,26,{x:1,y:0},undefined,1,true)
  assert.ok(running.p.x>walking.p.x)
  assert.ok(walking.moved&&walking.started&&running.running)
  assert.ok(dist(walking.p,walking.pet)<initial)
  walking.enemies=[]
  const rock=walking.obstacles[0]
  walking.p={x:rock.x-70,y:rock.y}
  tick(walking,60,{x:1,y:0})
  assert.ok(walking.p.x<rock.x)
  assert.ok(dist(walking.p,rock)>=rock.r+10)
  tick(walking,250,{x:-1,y:0})
  assert.ok(walking.p.x>=185)
})

test('a player can walk Level 1, cast spells, find the key, open treasure, and win',()=>{
  const g=createGame(1), events=[]
  const emit=event=>events.push(event)
  const enemy=[...g.enemies].sort((a,b)=>dist(a,g.p)-dist(b,g.p))[0]
  act(g,'attack',1,emit)
  tick(g,45,still,emit)
  assert.ok(enemy.hp<=0,'the targeted enemy should be defeated by a spell')
  for(const i of g.items.filter(i=>i.kind==='fly')) walkTo(g,i,emit)
  assert.equal(progress(g,g.goals[0]),5)
  const gold=g.items.find(i=>i.kind==='key')
  walkTo(g,g.chest,emit)
  assert.equal(g.opened,false)
  walkTo(g,gold,emit)
  assert.equal(g.key,true)
  walkTo(g,g.chest,emit)
  assert.equal(g.opened,true)
  assert.equal(g.key,false)
  tick(g,60,still,emit)
  assert.equal(g.status,'won')
  assert.equal(events.filter(e=>e==='win').length,1)
  assert.equal(events.filter(e=>e==='fly').length,5)
  assert.ok(events.includes('chest'))
})

test('chasing, invulnerability, healing, dashing and game over work',()=>{
  const g=createGame(1), events=[], emit=e=>events.push(e)
  g.enemies=g.enemies.slice(0,1)
  const enemy=g.enemies[0], initial=dist(enemy,g.p)
  tick(g,10,{x:1,y:0},emit);tick(g,120,still,emit)
  assert.ok(dist(enemy,g.p)<initial)
  enemy.x=g.p.x;enemy.y=g.p.y
  tick(g,1,still,emit);assert.equal(g.hp,4)
  tick(g,30,still,emit);assert.equal(g.hp,4)
  assert.ok(act(g,'heal',1,emit));assert.equal(g.hp,5)
  assert.equal(act(g,'heal',1,emit),false)
  const before={...g.p}
  assert.ok(act(g,'dash',1,emit));assert.ok(dist(g.p,before)>24)
  assert.equal(act(g,'dash',1,emit),false)
  enemy.x=g.p.x;enemy.y=g.p.y
  tick(g,600,still,emit)
  assert.equal(g.hp,0);assert.equal(g.status,'lost')
  assert.equal(events.filter(e=>e==='lose').length,1)
  assert.equal(act(g,'attack',1,emit),false)
})

test('all 50 levels have attainable goals and five progressively stronger bosses',()=>{
  for(let level=1;level<=50;level++){
    const g=createGame(level)
    assert.equal(g.world,Math.floor((level-1)/10))
    assert.ok(worlds[g.world])
    assert.equal(g.enemies.some(e=>e.boss),level%10===0)
    assert.ok(g.items.some(i=>i.kind==='key'))
    for(const goal of g.goals) {
      if(goal.kind==='fly'||goal.kind==='gem')assert.ok(g.items.filter(i=>i.kind===goal.kind).length>=goal.target)
      if(goal.kind==='kill')assert.ok(g.enemies.length>=goal.target)
      assert.equal(progress(g,goal),0)
    }
    for(const i of g.items) assert.ok(g.obstacles.every(o=>dist(o,i)>o.r+10))
  }
  assert.ok(createGame(50).enemies[0].max>createGame(10).enemies[0].max)
  const g=createGame(10), boss=g.enemies[0], events=[],emit=e=>events.push(e)
  assert.equal(g.goals[0].kind,'boss')
  g.enemies=[boss];g.key=true;g.p={...g.chest}
  boss.x=g.p.x-85;boss.y=g.p.y+18
  tick(g,1,still,emit);assert.equal(g.opened,false)
  g.started=true;g.bossTimer=.01
  tick(g,1,still,emit)
  assert.equal(g.hazards.length,1)
  act(g,'attack',5,emit);tick(g,38,still,emit,5)
  act(g,'attack',5,emit);tick(g,80,still,emit,5)
  assert.equal(g.bossDown,true)
  assert.equal(g.status,'won')
})

test('saved inventory and unlocks survive load; daily rollover preserves the wallet and progress',()=>{
  const old=globalThis.localStorage
  const save={...freshSave(),unlocked:11,level:11,coins:312,cleared:[1,2],day:'2000-1-1',dayFlies:8,daily:['fire']}
  globalThis.localStorage={getItem:()=>JSON.stringify(save)}
  try {
    const restored=load()
    assert.equal(restored.level,11)
    assert.equal(restored.unlocked,11)
    assert.equal(restored.coins,312)
    assert.deepEqual(restored.cleared,[1,2])
    assert.equal(restored.day,dayKey())
    assert.equal(restored.dayFlies,0)
    assert.deepEqual(restored.daily,[])
    assert.equal(refreshDay(restored),restored)
  } finally {
    if(old)globalThis.localStorage=old
    else delete globalThis.localStorage
  }
})
