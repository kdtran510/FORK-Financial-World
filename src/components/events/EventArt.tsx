import { useEffect, useRef } from 'react'

// A 96 × 64 pixel print for each card, drawn at native resolution and enlarged
// with nearest-neighbor scaling. One palette per chapter of the collection.
const palettes = [
  ['#253956','#495784','#ec7552'], ['#522e44','#af5b54','#ec9b43'],
  ['#233957','#376d94','#77d3cf'], ['#15415a','#24746c','#7ec879'],
  ['#492e64','#965192','#f27892'],
]
const ink='#212840', paper='#fff2ca', gold='#ffc64b', red='#e34d43', blue='#57bada', leaf='#5dbf73', shadow='#814632'

function paint(c: CanvasRenderingContext2D, index: number) {
  const [sky, haze, accent] = palettes[Math.floor(index / 5)] ?? palettes[0]
  const r = (x:number,y:number,w:number,h:number,color:string) => {
    c.fillStyle=color
    c.fillRect(x,y,w,h)
  }
  function box(x:number,y:number,w:number,h:number,color:string) {
    r(x,y,w,h,ink)
    r(x+2,y+2,w-4,h-4,color)
    r(x+2,y+2,w-4,1,'#ffffff77')
    r(x+2,y+h-4,w-4,2,'#35182944')
  }
  function disc(x:number,y:number,radius:number,color:string) {
    for(let dy=-radius;dy<=radius;dy++){
      const w=Math.round(Math.sqrt(radius*radius-dy*dy))
      r(x-w,y+dy,2*w+1,1,color)
    }
  }
  function star(x:number,y:number) {
    r(x-2,y,5,1,gold); r(x,y-2,1,5,paper)
  }
  function coin(x:number,y:number) {
    disc(x,y,8,ink); disc(x,y,6,gold);disc(x,y,4,'#da7a24')
    r(x-1,y-3,2,7,paper);r(x-2,y-2,2,1,paper)
  }
  function letter(x:number,y:number) {
    box(x,y,34,22,paper)
    for(let n=0;n<8;n++)for(const px of [x+2+n*2,x+29-n*2])r(px,y+3+n,3,2,shadow)
    disc(x+17,y+12,4,red)
  }
  function home(x:number,y:number) {
    box(x,y,32,23,paper);box(x+11,y+7,10,16,shadow)
    for(const dx of [3,22])box(x+dx,y+6,7,9,blue)
    for(let n=0;n<8;n++){
      r(x-4+n*2,y-2*n,40-4*n,3,ink)
      r(x-1+n*2,y-2*n,34-4*n,2,red)
    }
  }
  function book(y:number,color:string) {
    box(29,y,38,9,color);r(35,y+2,29,5,paper);r(36,y+5,28,1,'#d19965')
  }
  function bill(x:number,y:number){
    box(x,y,35,20,leaf);disc(x+17,y+10,7,'#20644f');r(x+16,y+5,3,11,paper)
    r(x+5,y+8,3,4,paper);r(x+27,y+8,3,4,paper)
  }
  function arrow(up:boolean){
    const color=up?leaf:red
    for(let i=0;i<6;i++)r(62-i,up?10+i*2:33-i*2,3+i*2,2,color)
    r(61,up?21:11,5,13,color)
  }
  r(0,0,96,64,sky);r(0,23,96,28,haze)
  for(let x=0;x<96;x+=5){
    const h=(x*7+index*13)%14
    r(x,24-h,5,h+3,haze);r(x,47-h,5,h,sky)
  }
  r(0,47,96,17,shadow);r(0,47,96,3,accent)
  for(let n=0;n<9;n++)r(n*13%94,52+n*7%11,9,1,'#ad6350')
  r(19,52,59,3,'#512e36')
  star(11,15);star(81,25);star(73,8);star(17,36)
  switch(index){
    case 0:
      box(25,14,46,34,'#accadc');r(29,18,38,25,'#285278')
      for(const x of [37,54])for(let i=0;i<5;i++){r(x+i,25+i,2,1,paper);r(x+4-i,25+i,2,1,paper)}
      r(44,35,8,2,paper);r(42,37,2,2,paper);r(52,37,2,2,paper)
      box(18,46,60,8,'#bde2de');r(42,48,12,2,haze)
      for(let i=0;i<4;i++)r(46-i%3*3,12-i*3,5+i,3,'#b7d8dc')
      box(75,39,12,13,gold);r(86,42,4,6,gold);r(77,41,8,2,shadow)
      break
    case 1:
      box(25,22,36,21,blue);r(43,24,3,14,ink);box(16,34,62,15,red)
      for(const x of [27,64]){disc(x,48,7,ink);disc(x,48,3,paper);disc(x+5,10,4,'#b2bed1')}
      r(69,36,7,4,gold);r(70,16,4,14,paper);r(70,31,4,2,paper)
      break
    case 2:
      disc(40,27,13,paper);disc(55,27,13,paper);r(30,29,36,10,paper)
      for(let i=0;i<7;i++){r(32+i,39+i*2,12-i,2,paper);r(52,39+i*2,12-i,2,paper)}
      r(45,15,6,8,'#c9c6c0');star(63,13);break
    case 3:
      for(const x of [29,66]){disc(x,41,13,ink);disc(x,41,10,sky);disc(x,41,2,paper)}
      for(let i=0;i<18;i++){r(28+i,40-i,3,3,gold);r(64-(i>>1),40-i,3,3,gold);r(46+(i>>1),40-i,3,3,gold)}
      r(28,40,20,3,gold);r(43,22,16,3,gold);r(39,19,10,3,ink);r(56,17,9,3,paper);break
    case 4: case 14:
      box(37,14,21,15,paper);box(23,23,50,30,index===4?shadow:blue)
      for(const x of [31,60])r(x,25,4,26,gold)
      if(index===14){disc(47,37,9,ink);disc(47,37,7,blue);r(42,33,7,5,leaf);r(47,37,4,6,leaf)}
      else{r(41,35,12,4,paper);r(45,31,4,12,paper)}
      break
    case 5: case 6: case 8:
      home(24,30)
      if(index===6){box(58,35,20,18,'#cb8956');r(65,37,5,8,paper);r(60,44,16,1,shadow)}
      else arrow(index===5)
      break
    case 7:
      box(30,10,36,44,paper);r(34,15,28,6,haze)
      for(let i=0;i<9;i++)r(47-i,23+i*2,10,2,gold)
      for(let i=0;i<9;i++)r(46-i,32+i*2,12-i,2,red)
      break
    case 9:
      box(34,14,12,27,blue);disc(56,24,9,red);r(56,11,5,6,leaf)
      for(let i=0;i<3;i++)disc(28+i*5,24+i%2*5,6,leaf)
      box(24,27,45,26,'#e09b56');r(27,30,39,4,gold);break
    case 10: case 11: case 12:
      book(44,red);book(36,leaf);book(28,blue)
      if(index===11){box(33,11,26,17,paper);r(45,12,2,14,shadow);r(51,18,4,13,red)}
      else{coin(42,17);arrow(index===10)}
      break
    case 13: case 18: case 19:
      if(index===13){box(35,13,25,34,paper);r(39,19,17,2,haze);r(39,24,13,2,haze);coin(58,37)}
      else bill(37,14)
      letter(28,31);if(index===19)star(49,8);break
    case 15:
      box(40,17,16,13,gold);box(23,24,50,29,shadow);r(25,36,46,3,ink);box(43,33,10,10,gold);coin(71,44);break
    case 16: case 17:
      bill(21,30);coin(42,21);arrow(index===16);break
    case 20:
      disc(57,23,13,gold);r(0,35,96,12,blue);r(42,39,23,2,paper);r(49,43,10,1,paper)
      for(let n=0;n<9;n++)r(28+n,20+n*4,4,4,shadow)
      for(const x of [14,27,37]){r(x,15,13,5,leaf);r(x-2,19,8,5,leaf)}
      break
    case 21:
      box(34,8,28,46,ink);r(37,12,22,36,blue);r(39,14,18,15,haze);star(48,21);r(46,49,4,2,paper)
      for(let x=39;x<56;x+=7)r(x,35,4,4,gold)
      break
    case 22:
      box(19,25,57,25,'#fcab86');r(23,29,46,3,paper)
      for(let i=0;i<5;i++)r(61,27+i*4,2,2,ink)
      for(let x=29;x<=43;x+=14){disc(x,42,4,ink);r(x+3,31,2,12,ink)}
      r(32,31,15,3,ink);break
    case 23:
      box(25,13,44,39,paper);r(27,15,40,9,red)
      for(let i=0;i<12;i++)r(31+i%4*9,28+Math.floor(i/4)*7,5,4,haze)
      coin(65,44);break
    case 24:
      box(32,26,32,19,ink)
      for(let i=0;i<11;i++)r(19+Math.abs(5-i)*5,14+i*2,58-Math.abs(5-i)*10,2,'#364563')
      r(46,23,26,2,gold);r(70,23,2,18,gold);r(68,37,6,8,gold);box(24,45,40,9,paper);r(40,46,7,7,red);break
    default: letter(31,24);star(48,16)
  }
}

export function EventArt({index}: {index:number}) {
  const canvas=useRef<HTMLCanvasElement>(null)
  useEffect(()=>{
    const ctx=canvas.current?.getContext('2d')
    if(ctx)paint(ctx,index)
  },[index])
  return <canvas aria-hidden="true" width={96} height={64} ref={canvas} style={{width:'100%',display:'block',imageRendering:'pixelated'}} />
}
