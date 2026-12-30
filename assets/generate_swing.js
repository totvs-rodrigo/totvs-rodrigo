// Gera uma animação original em estilo de grade de contribuições.
const fs = require('fs');

const W = 700, H = 116, FRAMES = 42;
const palette = [
  [10, 16, 35], [29, 65, 56], [39, 120, 75], [65, 190, 105],
  [170, 235, 255], [224, 42, 62], [38, 104, 190], [255, 255, 255],
];

function put(buf, x, y, color) {
  x = Math.round(x); y = Math.round(y);
  if (x >= 0 && x < W && y >= 0 && y < H) buf[y * W + x] = color;
}
function line(buf, x0, y0, x1, y1, color, width = 1) {
  x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
  let dx = Math.abs(x1-x0), sx = x0 < x1 ? 1 : -1;
  let dy = -Math.abs(y1-y0), sy = y0 < y1 ? 1 : -1, err = dx + dy;
  while (true) {
    for (let yy = -Math.floor(width/2); yy <= Math.floor(width/2); yy++)
      for (let xx = -Math.floor(width/2); xx <= Math.floor(width/2); xx++) put(buf, x0+xx, y0+yy, color);
    if (x0 === x1 && y0 === y1) break;
    const e2 = 2*err;
    if (e2 >= dy) { err += dy; x0 += sx; }
    if (e2 <= dx) { err += dx; y0 += sy; }
  }
}
function circle(buf, cx, cy, radius, color) {
  for (let y=-radius; y<=radius; y++) for (let x=-radius; x<=radius; x++)
    if (x*x+y*y <= radius*radius) put(buf,cx+x,cy+y,color);
}
function lzw(pixels) {
  // Clear before each literal keeps this tiny, dependency-free encoder valid.
  const codes=[];
  for (const pixel of pixels) codes.push(8,pixel);
  codes.push(9);
  const bytes=[]; let acc=0, bits=0;
  for (const code of codes) {
    acc |= code << bits; bits += 4;
    while (bits >= 8) { bytes.push(acc & 255); acc >>>= 8; bits -= 8; }
  }
  if (bits) bytes.push(acc & 255);
  const out=[3];
  for (let i=0;i<bytes.length;i+=255) {
    const block=bytes.slice(i,i+255); out.push(block.length,...block);
  }
  out.push(0);
  return out;
}
const u16 = n => [n & 255, (n >> 8) & 255];
const out=[0x47,0x49,0x46,0x38,0x39,0x61,...u16(W),...u16(H),0xf2,0,0];
for (const rgb of palette) out.push(...rgb);
out.push(0x21,0xff,0x0b,...Buffer.from('NETSCAPE2.0'),3,1,0,0,0);

const cols=53, rows=7, cell=10, pitch=13, left=30, top=18;
const path=[];
// A continuous snake path, starting at the lower left and crossing all 53 columns.
for (let row=rows-1; row>=0; row--) {
  const order=(row%2===0)
    ? Array.from({length:cols},(_,i)=>i)
    : Array.from({length:cols},(_,i)=>cols-1-i);
  for (const col of order) path.push([col,row]);
}

for (let frame=0; frame<FRAMES; frame++) {
  const pixels=new Uint8Array(W*H);
  const step=Math.round(frame/(FRAMES-1)*(path.length-1));
  const visited=new Set(path.slice(0,step+1).map(([c,r])=>`${c},${r}`));

  // Contribution squares with varied green activity levels.
  for (let row=0; row<rows; row++) for (let col=0; col<cols; col++) {
    const seed=(col*37+row*53+col*row*11)%17;
    const activity=seed<5?1:(seed<12?2:3);
    const color=visited.has(`${col},${row}`)?5:activity;
    const x=left+col*pitch, y=top+row*pitch;
    for (let yy=0; yy<cell; yy++) for (let xx=0; xx<cell; xx++) put(pixels,x+xx,y+yy,color);
  }

  // The web thread grows from the first square toward the current square.
  for (let i=1; i<=step; i++) {
    const [c0,r0]=path[i-1], [c1,r1]=path[i];
    const x0=left+c0*pitch+cell/2, y0=top+r0*pitch+cell/2;
    const x1=left+c1*pitch+cell/2, y1=top+r1*pitch+cell/2;
    line(pixels,x0,y0,x1,y1,4,2);
  }

  const [col,row]=path[step];
  const cx=left+col*pitch+cell/2, cy=top+row*pitch+cell/2;
  // Tiny masked hero crawling along the web trail.
  circle(pixels,cx,cy-6,5,5);
  line(pixels,cx-2,cy-7,cx+2,cy-6,7,1);
  line(pixels,cx-2,cy-5,cx+2,cy-4,7,1);
  line(pixels,cx,cy-1,cx,cy+6,6,3);
  line(pixels,cx,cy+1,cx-6,cy-2,5,2); line(pixels,cx,cy+1,cx+6,cy-2,5,2);
  line(pixels,cx,cy+5,cx-5,cy+9,6,2); line(pixels,cx,cy+5,cx+5,cy+9,6,2);

  out.push(0x21,0xf9,4,0,5,0,0,0);
  out.push(0x2c,0,0,0,0,...u16(W),...u16(H),0);
  out.push(...lzw(pixels));
}
out.push(0x3b);
fs.writeFileSync('assets/swing.gif',Buffer.from(out));
