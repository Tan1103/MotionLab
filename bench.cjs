// Run inside motion-lab. Pass the old index.ux as the first argument for comparison.
const fs=require('node:fs')
const assert=require('node:assert/strict')
const current='src/pages/index/index.ux'
const files=process.argv[2]?[process.argv[2],current]:[current]
const frames=10000
const scenarios={
  steady:()=>({x:0,y:9,z:0}),
  noise:i=>({x:0,y:9+0.0001*Math.sin(i),z:0}),
  motion:i=>({x:3*Math.sin(i*.4),y:2*Math.cos(i*.6),z:9+2*Math.sin(i*.5)+Math.cos(i*.8)})
}
function load(file){
  const script=fs.readFileSync(file,'utf8').split('<script>')[1].split('</script>')[0]
    .replace("import sensor from '@system.sensor'",'').replace('export default','return')
  let now=0,receive,tick
  const sensor={subscribeAccelerometer(o){receive=o.callback},unsubscribeAccelerometer(){}}
  const page=new Function('sensor','Date','setInterval','clearInterval',script)(
    sensor,{now:()=>now},fn=>{tick=fn;return 1},()=>{})
  Object.assign(page,page.private)
  page.onShow()
  for(let i=0;i<11;i++){now+=60;receive({x:0,y:0,z:9.80665});tick()}
  page.reset()
  now+=2000
  return {page,step(data,dt=200){now+=dt;receive(data);tick()}}
}
for(const [name,make] of Object.entries(scenarios)){
  const rows=Array.from({length:frames},(_,i)=>make(i))
  for(const file of files){
    const {page,step}=load(file)
    const times=[]
    for(let round=-2;round<7;round++){
      const start=performance.now()
      for(const data of rows){
        step(data)
      }
      if(round>=0)times.push(performance.now()-start)
    }
    console.log(file,name,frames,'frames, median ms',times.sort((a,b)=>a-b)[3].toFixed(2))
  }
}
if(files.length===2){
 const [a,b]=files.map(load)
 let oldWrites=0, newWrites=0
 const previous=b.page.slots.map(s=>s.src)
 for(let i=0;i<3000;i++){
   const row=i%400<150?scenarios.steady():scenarios.motion(i)
   const dt=[190,210,200,200,200,200,200,200,185,215,200,200,200,200,200,200,200,200,200,200,200,200,200,200,200,200,200,200,200,200,440,520][i%32]
   for(const app of [a,b]){
     if(i%177===0)app.page.select(Math.floor(i/177)%4)
     app.step(row,dt)
   }
   for(const key of ['value','low','high','tip'])assert.equal(a.page[key],b.page[key])
   for(const [j,slot] of b.page.slots.entries()){
     if(previous[j]!==slot.src)newWrites++
     previous[j]=slot.src
   }
   if(i===0) a.previous=[]
   a.page.slots.forEach((offset,j)=>{
     if(a.previous[j]!==a.page.trace[offset])oldWrites++
     a.previous[j]=a.page.trace[offset]
   })
 }
 console.log('3000 matching readouts, extrema and endpoints. Changed image sources:',oldWrites,'->',newWrites)
}
