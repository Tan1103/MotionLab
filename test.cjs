const assert = require('node:assert/strict')
const script = require('node:fs').readFileSync('src/pages/index/index.ux','utf8')
  .split('<script>')[1].split('</script>')[0]
  .replace("import sensor from '@system.sensor'",'').replace('export default','return')
let now = 0, tick, listener, active, period
function subscribe(type,opts) {
  assert.equal(active,undefined)
  active = type
  listener = opts
}
function stop(type) {
  assert.equal(active,type)
  active = undefined
}
const sensor = {
  subscribeAccelerometer:opts=>subscribe('a',opts),
  unsubscribeAccelerometer:()=>stop('a'),

}
const page = new Function('sensor','Date','setInterval','clearInterval',script)(
  sensor,{now:()=>now},(fn,ms)=>{tick=fn;period=ms;return 1},()=>{tick=null})
Object.assign(page,page.private)
function step(data,ms=200){
  now+=ms
  if(data) listener.callback(data)
  tick()
}
function calibrate(unit=9.80665,axis='z'){
  for(let i=0;i<11;i++)step({x:0,y:0,z:0,[axis]:unit},60)
  assert(page.calibrated)
  assert(Math.abs(Number(page.reference)-unit)<0.000051)
}
function segments(){
  return page.slots.map(({src,w,h,y,on},i)=>({
    src,w,h,y,on,x:((i+page.shift)%60)*5+4-w
  })).filter(s=>s.on).sort((a,b)=>a.x-b.x)
}
assert.doesNotMatch(script,/pressure|demo/i)
page.onShow()
calibrate()
const first = listener
// Stationary on the Z axis, then a signed impulse perpendicular to gravity.
step({x:0,y:0,z:9.80665})
assert.equal(page.value,'0.00')
assert.equal(page.needle,0)
assert.equal(listener.interval,'ui')
assert.equal(period,100)
assert.equal(page.tip,44)
step({x:3,y:-4,z:9.80665})
assert.equal(page.value,(5*Math.exp(-.25)).toFixed(2))
page.select(2)
assert.equal(page.value,(-4*Math.exp(-.25)).toFixed(2))
step({x:NaN,y:1,z:2})
assert.equal(page.value,'-3.12')
step({x:3,y:-4,z:9.80665},100)
assert.equal(page.value,(-4*Math.exp(-500/800)).toFixed(2))
// Rotation can cause a transient, but the stationary value must settle.
for(let i=0;i<75;i++) step({x:0,y:9.80665,z:0})
assert.equal(page.value,'0.00')
page.select(0)
assert.equal(page.value,'0.00')
page.select(2)
assert.equal(segments().length,60)
assert(segments().every(s=>s.y>=0 && s.y+s.h<=100 && s.x>=0 && s.x+s.w<=300))
step({x:0,y:-20,z:0})
assert.equal(page.needle,0)
assert.equal(page.tip,82)
step({x:0,y:74,z:0})
assert.equal(page.needle,288)
assert.equal(page.tip,6)
assert.equal(segments().at(-1).src,'/common/s-76.png')
const frozen=page.value
const paths=new Function(script.split('return {')[0]+'return paths')()
assert.equal(new Set(paths).size,27)
for(let d=-76;d<=76;d++){
  const path=paths[d+76]
  const data=require('node:fs').readFileSync('src'+path)
  const slope=Number(path.match(/s(-?\d+)\.png/)[1])
  assert.equal(Math.sign(slope),Math.sign(d))
  assert.equal(data.readUInt32BE(16),9)
  assert.equal(data.readUInt32BE(20),4+Math.abs(slope))
  assert(Math.abs(slope)>=Math.abs(d) && Math.abs(slope)<=Math.abs(d)*1.5)
}
page.toggle()
assert.equal(tick,null)
first.callback({x:1,y:1,z:1})
page.select(2)
assert.equal(page.value,frozen)
page.toggle()
step({x:1,y:1,z:1},13000)
assert.equal(segments().length,1)
assert.equal(page.value,'0.00')
page.reset()
assert.equal(segments().length,0)
now = Math.floor(now/200)*200
step({x:0,y:0,z:9},190)
step({x:0,y:4,z:9},220)
assert.equal(segments().length,3)
assert.equal(segments()[1].h,42)
assert.equal(segments()[2].h,42)
step(null,5100)
assert(page.failed && !active)
page.toggle()
listener.fail()
assert(page.failed)
page.toggle()
page.onHide()
assert(!tick && !active)
page.onShow()
assert.equal(active,'a')
page.onDestroy()
assert(!tick && !active)
console.log('PASS: axes, window, pause, timeout, retry and lifecycle')

page.onShow()
calibrate()
page.reset()
page.select(1)
now+=2000; for(let i=0;i<60;i++) step({x:2,y:i,z:3})
const flat=segments(), slots=page.slots
for(let i=60;i<1060;i++) step({x:2,y:i,z:3})
assert.deepEqual(segments(),flat)
assert.equal(page.slots,slots)
page.select(2)
assert.equal(page.value,(1/(Math.exp(.25)-1)).toFixed(2))
assert.equal(page.low,page.high)
assert.equal(page.slots,slots)
page.select(1)
step({x:3,y:0,z:3})
assert.notDeepEqual(segments(),flat)
assert.equal(page.value,Math.exp(-.25).toFixed(2))
assert.equal(page.slots,slots)
step({x:3,y:0,z:3},800)
assert.equal(segments().length,60)
assert(segments().slice(1).every(s=>s.w===9))
step({x:3,y:0,z:3},1600)
assert.equal(segments().at(-1).src,'/common/point.png')
assert.equal(page.value,'0.00')
assert.equal(page.slots.length,60)
page.reset()
assert.equal(segments().length,0)
page.onDestroy()
// Direct response ahead of the next chart timer. Same value gives the same
// needle position before and after a large peak expires from the 12 s window.
page.onShow()
calibrate(9.80665,"y")
page.select(0)
step({x:0,y:9.80665,z:0})
now+=60
listener.callback({x:1,y:9.80665,z:0})
assert.equal(page.value,'0.93')
assert.equal(page.needle,27)
// Out-of-range movement clamps only the pointer.
step({x:20,y:9,z:0},60)
assert(+page.value>10)
assert.equal(page.needle,288)
page.select(1)
step({x:-20,y:9,z:0},60)
assert(+page.value < -10)
assert.equal(page.needle,0)
page.select(0)
for(let i=0;i<400;i++){
  step({x:0,y:9,z:0},60)
  if(page.value==='0.00') assert.equal(page.needle,0)
}
page.select(1)
assert.equal(page.needle,144)
page.select(0)
assert.equal(page.needle,0)
page.onDestroy()
const icon=require('pngjs').PNG.sync.read(require('node:fs').readFileSync('src/common/icon.png'))
assert.equal(icon.width,144)
assert.equal(icon.height,144)
for(let y=0;y<144;y++)for(let x=0;x<144;x++){
  const r=Math.hypot(x-71.5,y-71.5)
  const alpha=icon.data[(y*144+x)*4+3]
  if(r<71)assert.equal(alpha,255)
  if(r>73)assert.equal(alpha,0)
}
console.log('PASS: steady channel, slot reuse, hidden axes, clear and circular alpha')

// More than 500 full windows. Delayed callbacks must not make holes, even
// when the oldest measured point ages out during a multi-bucket segment.
page.onShow()
calibrate()
page.reset()
const fixedSlots=page.slots
let elapsed=0, frames=0, seed=7
while(elapsed<7200000){
  seed=seed*16807%2147483647
  const dt=seed%37===0 ? 560+seed%900 : 52+seed%18
  elapsed+=dt
  if(frames%823===0)page.select((page.axis+1)%4)
  step({x:3*Math.sin(elapsed/323),y:Math.cos(elapsed/200),z:9+Math.sin(elapsed/252)},dt)
  assert.equal(page.slots,fixedSlots)
  if(elapsed>14000){
    let points=0
    for(let j=0;j<60;j++){
      const s=page.slots[(j+60-page.shift)%60]
      assert.equal(s.on,1)
      assert(s.y>=0 && s.y+s.h<=100)
      if(s.w===4)points++
      assert.equal(s.w,j===0?4:9)
    }
    assert.equal(points,1)
  }
  frames++
}
step({x:1,y:0,z:9},2200)
assert(segments().length<60)
assert.equal(segments().at(-1).w,4)
page.toggle()
const pausedGraph=segments()
now+=1000
page.toggle()
step({x:0,y:9,z:0},60)
assert.notDeepEqual(segments(),pausedGraph)
assert.equal(segments().at(-1).w,4)
page.onDestroy()
console.log('PASS: 2-hour replay,',frames,'samples, jitter, wrap-around, interruptions')

for (const g of [1,9.80665,1000,16384]) {
  page.onShow()
  page.reset()
  page.select(0)
  for(let i=0;i<15;i++)step({x:0,y:0,z:0},60)
  for(let i=0;i<15;i++)step({x:i%2?g:-g,y:0,z:g},60)
  assert(!page.calibrated && !page.hasData)
  calibrate(g)
  page.showReference()
  assert(page.inspect)
  step({x:g,y:0,z:g},200)
  assert.equal(page.value,(9.80665*Math.exp(-0.25)).toFixed(2))
  page.onDestroy()
}
console.log('PASS: calibration, motion rejection and common scale conversion')
