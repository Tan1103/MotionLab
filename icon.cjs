const { PNG } = require('pngjs')
const fs = require('node:fs')
const orange = 0xf2541a, black = 0x252826, paper = 0xf7f4eb
function paint(name,width,height,pixel){
  const image = new PNG({width,height})
  for(let y=0;y<height;y++) for(let x=0;x<width;x++){
    let r=0,g=0,b=0,n=0
    for(let j=0;j<4;j++) for(let i=0;i<4;i++){
      const c=pixel(x+(i+.5)/4,y+(j+.5)/4)
      if(c===undefined) continue
      r+=c>>16; g+=(c>>8)&255; b+=c&255; n++
    }
    image.data.set([r/n,g/n,b/n,Math.round(255*n/16)],4*(y*width+x))
  }
  fs.writeFileSync('src/common/'+name+'.png',PNG.sync.write(image,{filterType:0,deflateStrategy:0}))
}
function stroke(x,y,a,b,u,v,r){
  const t=Math.max(0,Math.min(1,((x-a)*u+(y-b)*v)/(u*u+v*v)))
  return Math.hypot(x-a-t*u,y-b-t*v)<r
}
// Keep in sync with slopes in index.ux.
for(let d=-76;d<=76;d++){
  if (![0,1,2,3,4,5,7,10,14,20,28,40,56,76].includes(Math.abs(d))) continue
  paint('s'+d,9,4+Math.abs(d),(x,y)=>{
    if(stroke(x,y,2,2+Math.max(-d,0),5,d,1.55))return orange
  })
}
paint('tip',12,12,(x,y)=>Math.hypot(x-6,y-6)<5.5?orange:undefined)
paint('point',4,4,(x,y)=>Math.hypot(x-2,y-2)<1.6?orange:undefined)
paint('grid',300,100,(x,y)=>{
  if(y<1||y>=99||y%25<1||x<1||x>=299||x%75<1)return 0xd5d1c6
  if(x%12.5<1)return 0xe4e0d6
  return paper
})
paint('ticks',300,36,(x,y)=>{
  const i=Math.round((x-6)/6)
  if(y<31&&i>=0&&i<=48&&y>=(i%6?20:9)&&Math.abs(x-6-i*6)<(i%6?.6:1.1))return 0x565851
})
paint('needle',12,36,(x,y)=>{
  if((y<9&&Math.abs(x-6)<6-y*.65)||(y<35&&Math.abs(x-6)<1.6))return orange
})
paint('clear',30,30,(x,y)=>{
  if((Math.abs(Math.hypot(x-15,y-15)-10)<1.65&&!(x<12&&y>10&&y<19))||
    stroke(x,y,4,3,0,9,1.6)||stroke(x,y,4,12,9,0,1.6))return black
})
paint('pause',22,22,(x,y)=>{
  if(y>=3&&y<=19&&Math.abs(x-11)>2&&Math.abs(x-11)<7)return paper
})
paint('play',22,22,(x,y)=>x>=5&&Math.abs(y-11)<(20-x)*.62?paper:undefined)
// Round launcher badge with radial ticks, warm enamel and a bold pulse.
const pulse=[[22,83],[41,83],[57,53],[80,106],[98,69],[108,83],[121,83]]
paint('icon',144,144,(x,y)=>{
  const r=Math.hypot(x-72,y-72)
  if(r>72)return
  const a=Math.atan2(x-72,72-y)
  const tick=Math.round(a*12/Math.PI)
  if(Math.abs(tick)<=4 && r<58 && r>(tick%2?51:47) &&
      Math.abs(a-tick*Math.PI/12)*r<2.6)return 0xfff5dd
  for(let i=1;i<pulse.length;i++){
    const [a,b]=pulse[i-1]
    if(stroke(x,y,a,b,pulse[i][0]-a,pulse[i][1]-b,5.8))return 0xffffff
  }
  const t=Math.round(40*Math.min(1,(y+0.15*x)/156))/40
  return (Math.round(255-21*t*t)<<16)|(Math.round(145-88*t)<<8)|Math.round(46-31*t)
})
