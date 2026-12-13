import { useEffect, useRef } from 'react'
import type { SandboxState } from '../../game/sandbox'
import { HOUSING_STYLES } from '../../game/collegeTimeline'
import { sceneFromRun } from '../../game/forks/scene'
export { sceneFromRun }


type ForkScene = ReturnType<typeof sceneFromRun>

export function ForkIsland(props: {run:SandboxState} | {scene:ForkScene}) {
  const ref = useRef<HTMLCanvasElement>(null)
  const scene = 'run' in props ? sceneFromRun(props.run) : props.scene
  useEffect(()=>{ if(ref.current) paint(ref.current,scene) },[scene.car,scene.housing,scene.laptop])
  const home=scene.housing ? HOUSING_STYLES[scene.housing].label : 'Fernwood'
  return <canvas ref={ref} width={176} height={82} role="img"
    style={{display:'block',width:'100%',imageRendering:'pixelated'}}
    aria-label={home + ' · ' + (scene.car || 'No car')} />
}

function paint(canvas: HTMLCanvasElement, scene: ForkScene){
 const i=scene.car
 if(!canvas.getContext('2d')) return
 const c=canvas.getContext('2d')!,r=(x:number,y:number,w:number,h:number,col:string)=>{c.fillStyle=col;c.fillRect(x,y,w,h)}
 const ink='#273245',cream='#fff2c9',brown='#764631'
 const line=(x:number,y:number,a:number,b:number,color:string,size=1)=>{let n=Math.max(Math.abs(x-a),Math.abs(y-b),1);for(let j=0;j<=n;j++)r(Math.round(x+(a-x)*j/n),Math.round(y+(b-y)*j/n),size,size,color)}
 const dot=(x:number,y:number,z:number,color:string)=>{for(let v=-z;v<=z;v++){const w=Math.round(Math.sqrt(z*z-v*v));r(x-w,y+v,w*2+1,1,color)}}
 for(let j=0;j<82;j++)r(0,j,176,1,['#4db2ed','#60bff2','#79cef8','#98dbf9','#b2e6fa','#c2ecf7'][Math.floor(j/14)])
 dot(146,15,11,'#81d3f4');dot(146,15,9,'#ffe687');dot(146,15,7,'#fff6b1')
 function cloud(x:number,y:number,k:number){
  r(x,y,17*k,2*k,'#d3e9fd');r(x+2*k,y-2*k,13*k,3*k,'#fffcf1');r(x+5*k,y-4*k,6*k,2*k,'#fffef8')
 }
 cloud(-6,23,2);cloud(18,25,1);cloud(101,12,1);cloud(156,29,2);cloud(33,8,1)
 for(let k=0;k<23;k++){let y=58-Math.floor(9*Math.sin(k*.61)+4*Math.cos(k*1.76));r(k*8,y,8,82-y,'#91c5de');r(k*8,y,8,2,'#b6dcec')}
 cloud(2,67,2);cloud(139,64,2);cloud(126,74,1)
 for(let x=-64;x<=64;x++){
  let y=Math.floor(Math.abs(x)*.32), z=17-Math.floor(Math.abs(x)*.15)+(Math.floor((x+64)/8)%3)
  r(88+x,62-y,1,z,x<0?'#85503c':'#613b35')
  r(88+x,62-y,1,Math.floor(z*.69),x<0?'#ae6543':'#8f4c37')
  r(88+x,61-y,1,5,x<0?'#559747':'#33764a')
  for(let yy=21+y;yy<=62-y;yy++){
   let a=(x+3*(yy-42)+190)/16|0,b=(x-3*(yy-42)+190)/16|0
   r(x+88,yy,1,1,(Math.abs(x+3*(yy-43))<9||Math.abs(x-3*(yy-43))<9)?((a+b)%2?'#eac17c':'#ffdb94'):((a+b)%2?'#85c949':'#a1d953'))
  }
 }
 function tree(x:number,y:number,k:number){
  r(x-k,y-2,k*3,3,'#4a9849');r(x-2,y-12,5,13,'#75422e');r(x-2,y-10,2,9,'#b67137')
  for(let j=0;j<3;j++){let w=k-j*2,t=y-9-j*5;r(x-w,t-5,2*w,8,'#216551');r(x-w,t-5,w+2,6,'#2f9f57');r(x-w,t-6,w*2,2,'#67bc4a');r(x-w+2,t-7,w*2-4,2,'#a4dc4f')}
 }
 tree(95,33,8);tree(108,31,6);tree(127,43,10)
 r(44,41,42,4,'#50893f');r(51,22,28,19,brown);r(79,23,9,17,'#804931');r(53,24,24,15,'#ffe5a1');r(79,25,7,13,'#d19255')
 r(61,30,8,11,'#71412b');r(62,31,6,9,'#246072');r(66,36,1,1,'#ffd26c')
 for(let x of [54,70,80]){r(x,30,6,7,'#764d32');r(x+1,31,4,4,'#58a6bc');r(x+1,31,2,2,'#c3fafa');r(x,36,6,1,'#b47138')}
 r(74,7,5,12,brown);r(73,6,7,3,'#be7651')
 for(let j=0;j<10;j++){r(59-j,13+j*1.3|0,20+2*j,4,'#762e39');r(58-j,12+j*1.3|0,20+2*j,3,scene.housing==='shared_apt'?'#346eaa':scene.housing==='commuter'?'#27856d':j%3?'#d7473c':'#f96647');r(77+j,14+j*1.3|0,3,4,'#912c38')}
 r(47,27,43,2,'#7c3033');r(48,26,41,2,'#ff8456');r(59,41,12,2,'#b18154');r(58,43,14,2,'#f2be7c')
 tree(40,44,7)
 for(let x=0;x<4;x++){let xx=48+x*7, yy=47+x*2;r(xx,yy,8,2,brown);r(xx,yy-3,2,8,'#ab6933');r(xx,yy-3,2,1,cream)}
 for(let [x,y] of [[77,53],[45,40],[128,48],[92,59],[56,43],[121,45],[137,41]]){r(x,y,3,2,'#418d43');r(x,y-2,2,2,x%2?'#fff7a1':'#fb6055')}
 r(84,47,9,2,'#a97f4f');r(85,43,7,5,ink);r(88,46,1,2,'#d5bf7a');r(84,37,9,7,'#236977');r(85,38,6,4,'#3fa98e');r(84,30,9,8,'#dc9b62');r(83,29,10,4,'#54322b');r(84,28,7,1,'#462b21');r(83,33,3,3,'#54322b');r(88,34,1,1,ink);r(91,34,1,1,ink)
 r(94,52,23,2,'#548b3c')
 if(scene.laptop && !i){
  r(97,46,19,5,brown);r(99,51,2,3,brown);r(112,51,2,3,brown)
  r(98,35,16,12,ink);r(99,36,14,10,scene.laptop==='refurbished'?'#49669a':'#178c97');r(97,47,19,2,'#dfecf7');r(104,40,5,4,cream);r(105,39,3,1,cream)
  if(scene.laptop==="refurbished"){r(108,36,4,2,'#ffba51');r(101,43,2,2,'#f4b792')}
 }else if(i){
  r(91,43,30,8,ink);r(96,36,17,11,ink);r(95,38,20,6,'#af2737');r(97,37,15,7,'#f55b48');r(98,38,13,5,'#316089');r(98,38,5,2,'#b0e1f3');r(104,38,2,5,ink)
  r(92,43,28,7,'#c52c46');r(92,43,27,4,'#f94a3e');r(94,43,24,1,'#fd8874');r(116,45,4,2,'#fff6b0');r(91,45,2,2,'#ffd253');r(116,49,5,2,'#c4c7ce')
  for(let x of [98,113]){dot(x,50,4,ink);dot(x,50,2,'#caccdf');r(x,50,1,1,ink)}
 }else{
  for(let x of [98,114]){dot(x,48,5,ink);dot(x,48,3,'#a3d956');r(x,48,1,1,ink)}
  line(98,48,103,41,ink,2);line(103,41,106,48,ink,2);line(98,48,106,48,ink,2);line(106,48,111,41,ink,2);line(103,41,111,41,ink,2);line(110,38,114,48,ink,2)
  line(98,48,103,41,'#ffe958');line(103,41,106,48,'#ffe958');line(98,48,106,48,'#ffe958');line(106,48,111,41,'#ffe958');line(103,41,111,41,'#ffe958');r(100,39,5,2,brown);r(109,37,5,2,ink)
 }
}
