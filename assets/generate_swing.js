// Gera um GIF original de um herói aracnídeo atravessando o espaço em uma teia.
const fs = require('fs');

const W=700, H=170, FRAMES=48;
const palette=[
  [9,4,17], [48,24,66], [132,100,168], [230,238,255],
  [166,220,255], [225,38,61], [35,91,206], [255,255,255],
];

function put(p,x,y,c) {
  x=Math.round(x); y=Math.round(y);
  if(x>=0&&x<W&&y>=0&&y<H) p[y*W+x]=c;
}
function line(p,x0,y0,x1,y1,c,w=1) {
  x0=Math.round(x0); y0=Math.round(y0); x1=Math.round(x1); y1=Math.round(y1);
  let dx=Math.abs(x1-x0), sx=x0<x1?1:-1;
  let dy=-Math.abs(y1-y0), sy=y0<y1?1:-1, err=dx+dy;
  while(true) {
    for(let yy=-Math.floor(w/2);yy<=Math.floor(w/2);yy++)
      for(let xx=-Math.floor(w/2);xx<=Math.floor(w/2);xx++) put(p,x0+xx,y0+yy,c);
    if(x0===x1&&y0===y1) break;
    const e=2*err;
    if(e>=dy){err+=dy;x0+=sx;}
    if(e<=dx){err+=dx;y0+=sy;}
  }
}
function circle(p,cx,cy,r,c) {
  for(let y=-r;y<=r;y++) for(let x=-r;x<=r;x++) if(x*x+y*y<=r*r) put(p,cx+x,cy+y,c);
}
function lzw(pixels) {
  // Clear before every palette index keeps this small encoder valid and dependency-free.
  const codes=[];
  for(const pixel of pixels) codes.push(8,pixel);
  codes.push(9);
  const bytes=[]; let acc=0,bits=0;
  for(const code of codes) {
    acc|=code<<bits; bits+=4;
    while(bits>=8){bytes.push(acc&255);acc>>>=8;bits-=8;}
  }
  if(bits) bytes.push(acc&255);
  const blocks=[3];
  for(let i=0;i<bytes.length;i+=255){const b=bytes.slice(i,i+255);blocks.push(b.length,...b);}
  blocks.push(0); return blocks;
}
const u16=n=>[n&255,(n>>8)&255];
const out=[0x47,0x49,0x46,0x38,0x39,0x61,...u16(W),...u16(H),0xf2,0,0];
for(const color of palette) out.push(...color);
out.push(0x21,0xff,0x0b,...Buffer.from('NETSCAPE2.0'),3,1,0,0,0);

for(let frame=0;frame<FRAMES;frame++) {
  const p=new Uint8Array(W*H), t=frame/(FRAMES-1);
  // Deep space with parallax stars and soft nebula clouds.
  circle(p,155,90,48,1); circle(p,540,112,40,1);
  for(let i=0;i<105;i++) {
    const x=(i*83+frame*(i%4+1)*2)%W;
    const y=(i*47+19)%H;
    const twinkle=(i+frame)%5===0;
    put(p,x,y,twinkle?3:2);
    if(i%19===0){put(p,x+1,y,2);put(p,x,y+1,2);}
  }
  for(let i=0;i<14;i++) {
    const x=(i*59+frame*5)%W, y=16+(i*31)%135;
    line(p,x,y,x+7,y-2,1,1);
  }

  // The hero travels from the left edge to the right in one broad swing.
  const cx=34+632*t;
  const cy=111-42*Math.sin(Math.PI*t)+3*Math.sin(t*Math.PI*2);
  const anchorX=Math.min(W-20,cx+138), anchorY=5;
  const handX=cx+18, handY=cy-34;
  line(p,anchorX,anchorY,handX,handY,4,2);
  // A small web fan at the moving anchor makes the strand read clearly in space.
  for(let i=-2;i<=2;i++) line(p,anchorX,anchorY,anchorX+i*15,anchorY+29,2,1);
  for(let r=10;r<=28;r+=9) {
    const pts=[];
    for(let i=0;i<=8;i++) {
      const a=Math.PI*0.22+i*(Math.PI*0.56/8);
      pts.push([anchorX+Math.cos(a)*r,anchorY+Math.sin(a)*r]);
    }
    for(let i=1;i<pts.length;i++) line(p,...pts[i-1],...pts[i],2,1);
  }

  // Speed streaks stay behind the figure as it crosses the frame.
  const drift=5+3*Math.sin(t*Math.PI*2);
  line(p,cx-28,cy-16,cx-50-drift,cy-20,1,2);
  line(p,cx-26,cy-4,cx-55-drift,cy-3,2,1);
  line(p,cx-20,cy+10,cx-42-drift,cy+15,1,1);

  // Original red-and-blue masked web-slinger pose, hand reaching for the web.
  const lean=3*Math.sin(t*Math.PI*2);
  circle(p,cx-8,cy-25,10,5);
  line(p,cx-12,cy-27,cx-5,cy-29,7,2);
  line(p,cx-12,cy-23,cx-5,cy-24,7,2);
  line(p,cx-6,cy-15,cx+7,cy+4,6,9);
  line(p,cx-5,cy-14,cx+4,cy+1,5,5);
  // Raised web arm.
  line(p,cx-5,cy-12,cx+8,cy-19,6,6);
  line(p,cx+8,cy-19,handX,handY,5,4);
  // Trailing arm.
  line(p,cx-3,cy-10,cx-21,cy-4+lean,6,5);
  line(p,cx-21,cy-4+lean,cx-31,cy+3+lean,5,3);
  // Bent legs in a forward swinging pose.
  line(p,cx+5,cy+2,cx+21,cy+13,5,6);
  line(p,cx+21,cy+13,cx+16,cy+29,6,5);
  line(p,cx+16,cy+29,cx+27,cy+33,5,3);
  line(p,cx+1,cy+3,cx-11,cy+17,6,6);
  line(p,cx-11,cy+17,cx-25,cy+22,5,5);
  line(p,cx-25,cy+22,cx-32,cy+18,6,3);
  // Web pattern accents on the red mask and chest.
  line(p,cx-10,cy-30,cx-5,cy-22,6,1);
  line(p,cx-14,cy-25,cx-2,cy-27,6,1);
  line(p,cx-4,cy-10,cx+4,cy-3,6,1);

  out.push(0x21,0xf9,4,0,4,0,0,0);
  out.push(0x2c,0,0,0,0,...u16(W),...u16(H),0);
  out.push(...lzw(p));
}
out.push(0x3b);
fs.writeFileSync('assets/swing.gif',Buffer.from(out));
