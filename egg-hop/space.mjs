// Local illustrations and a low-resolution animated mosaic, with no external dependencies.
const tau=Math.PI*2, sin=Math.sin, cos=Math.cos;
function random(seed){
  return ()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
}
function stops(g,colors){
  colors.forEach((c,i)=>g.addColorStop(i/(colors.length-1),c));
  return g;
}
function halo(c,x,y,r,col,scale=1){
  c.save();c.translate(x,y);c.scale(1,scale);
  const g=c.createRadialGradient(0,0,0,0,0,r);
  g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+'00');
  c.fillStyle=g;c.fillRect(-r,-r,r*2,r*2);c.restore();
}
function sparkle(c,x,y,r,color){
  halo(c,x,y,r*2.4,color+'72');
  c.save();c.translate(x,y);c.scale(.74,1);
  c.fillStyle=color;
  c.beginPath();c.moveTo(0,-r);
  for(let i=0;i<4;i++){c.quadraticCurveTo(r*.09,-r*.09,r,0);c.rotate(tau/4)}
  c.fill();c.restore();
}
function stars(c,rng,w,h,n){
  c.save();
  for(let i=0;i<n;i++){
    const x=rng()*w,y=rng()*h,s=rng()**5;
    c.globalAlpha=.25+rng()*.75;
    const color=['#e1e7ff','#a7c9ff','#d4bfff','#ffffff'][i%4];
    if(s>.961)sparkle(c,x,y,1.8+rng()*4.2,color);
    else{c.fillStyle=color;c.beginPath();c.arc(x,y,.35+s*.85,0,tau);c.fill()}
  }
  c.restore();
}
// One output pixel per tile. A smaller offscreen image supplies the light
// field, then the browser scales it under a stationary 4px screen.
function mosaic(canvas){
  const ctx=canvas.getContext('2d',{alpha:false});
  const field=document.createElement('canvas');
  const brush=field.getContext('2d',{alpha:false});
  if(!ctx||!brush)return;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const pitch=4, interval=1000/24;
  const ramp=brush.createLinearGradient(0,0,256,0);
  ['#080a16','#191338','#362483','#5234c5','#6051ef','#7e6aff','#839afd','#7dcaff']
    .forEach((color,i)=>ramp.addColorStop(i/7,color));
  field.width=256;field.height=1;
  brush.fillStyle=ramp;brush.fillRect(0,0,256,1);
  const palette=new Uint32Array(brush.getImageData(0,0,256,1).data.buffer);
  let pixels,colors,step,frame=0,phase=4.42,previous=0;
  function draw(){
    const {width:w,height:h}=field;
    let k=0;
    const t=phase;
    for(let j=0;j<h;j++){
      const y=(j+.5-h*.5)*step;
      const drift=sin(3*y+t*.83),fold=cos(6.6*y-t*.47);
      for(let i=0;i<w;i++){
        const x=(i+.5-w*.5)*step;
        // Nested warps make the illuminated ridges curl and split as they pass.
        const u=x+.165*drift+.098*sin(3.1*x+5.1*y+t*.84)+.03*fold;
        const v=y+.17*cos(3.4*u-t*.63)+.058*sin(7.3*u+4.1*y+t*.76);
        const a=sin(5.9*u+3.6*v+t*.57+.86*sin(5.1*v-1.5*u-t*.46));
        const b=cos(6.75*v-2.52*u-t*.76+.86*cos(4.8*u+1.8*v+t*.49));
        const c=sin(7.4*u+8.8*v+t*.83);
        const light=Math.min(1,Math.max(0,.465+.295*a+.259*b+.084*c));
        const ridge=light*light*(1.48-.48*light);
        colors[k++]=palette[Math.min(255,Math.round(273*ridge))];
      }
    }
    brush.putImageData(pixels,0,0);
    ctx.drawImage(field,0,0,canvas.width,canvas.height);
  }
  function resize(){
    const {clientWidth:w,clientHeight:h}=canvas.parentElement;
    if(!w||!h)return;
    const cols=Math.ceil(w/pitch),rows=Math.ceil(h/pitch);
    if(pixels&&cols===canvas.width&&rows===canvas.height)return;
    canvas.width=cols;canvas.height=rows;
    canvas.style.width=canvas.width*pitch+'px';
    canvas.style.height=canvas.height*pitch+'px';
    const stride=Math.max(2,Math.sqrt(canvas.width*canvas.height/8200));
    field.width=Math.ceil(canvas.width/stride);
    field.height=Math.ceil(canvas.height/stride);
    step=1.46/Math.max(field.height,field.width*.61);
    pixels=brush.createImageData(field.width,field.height);
    colors=new Uint32Array(pixels.data.buffer);
    draw();
  }
  function animate(ms){
    frame=requestAnimationFrame(animate);
    if(!previous)previous=ms;
    if(ms-previous<interval-1)return;
    phase+=Math.min(100,ms-previous)*.00034;
    previous=ms;
    if(pixels)draw();
  }
  function playback(){
    document.documentElement.classList.toggle('paused',document.hidden);
    cancelAnimationFrame(frame);
    previous=0;
    if(!document.hidden&&!reduced.matches)frame=requestAnimationFrame(animate);
  }
  resize();
  new ResizeObserver(resize).observe(canvas.parentElement);
  document.addEventListener('visibilitychange',playback);
  reduced.addEventListener('change',playback);
  playback();
}
function ellipse(c,rx,ry,y,angle,color,size,front=false){
  c.beginPath();c.ellipse(0,y,rx,ry,angle,0,front?Math.PI:tau);
  c.strokeStyle=color;c.lineWidth=size;c.stroke();
}
function orbit(c,front){
  const g=stops(c.createLinearGradient(-189,53,185,-53),['#4044ee55','#ae66ff','#ffe5ff','#a7fbff','#4283ff']);
  c.save();c.globalCompositeOperation='lighter';
  for(const [size,a] of [[18,.04],[11,.09],[6,.18],[3,.3],[1.3,.88]]){
    c.globalAlpha=a;ellipse(c,169,39,10,-.29,g,size,front);
  }
  c.globalAlpha=.65;ellipse(c,156,36,10,-.29,g,.75,front);
  c.globalAlpha=.4;ellipse(c,184,46,10,-.29,g,.5,front);
  c.restore();
}
function gem(canvas){
  const c=canvas.getContext('2d'),rng=random(9426);
  c.scale(2,2);c.translate(235,140);
  c.globalCompositeOperation='lighter';
  halo(c,0,-6,145,'#5737ffca');halo(c,-45,52,97,'#9d2ef562');
  ellipse(c,211,59,4,-.31,'#a596fe65',.6);
  ellipse(c,182,59,0,.21,'#c9b8ff40',.7);
  orbit(c,false);
  for(let i=0;i<630;i++){
    const t=rng()*tau,d=143+rng()*53;
    const x=d*cos(t),y=d*.24*sin(t);
    c.fillStyle=i%2?'#b6a7ffac':'#e3edffba';const s=rng()**4*1.5+.4;
    c.fillRect(.958*x+.286*y,10+.958*y-.286*x,s,s);
  }
  c.globalCompositeOperation='source-over';
  c.save();c.rotate(.17);c.translate(0,-1);
  const shape=new Path2D('M0 -106 C-39 -106 -81 -26 -81 23 C-81 74 -45 101 0 101 C45 101 81 74 81 23 C81 -26 39 -106 0 -106Z');
  c.save();c.clip(shape);
  c.fillStyle=stops(c.createLinearGradient(-65,-80,70,85),['#e9fdff','#8595f9','#5227ce','#241167','#6151f9','#edd8ff']);c.fillRect(-90,-112,180,225);
  c.globalCompositeOperation='screen';
  halo(c,-52,-53,85,'#56ddffff');halo(c,52,15,83,'#2f55e9d1');
  halo(c,-51,63,81,'#fc53f9d3');halo(c,15,109,55,'#ffb68eff');
  // Iridescent curved reflections, denser at grazing angles.
  for(let j=0;j<3;j++){
    const grad=stops(c.createLinearGradient(-90,10,90,-5),[
      ['#8cd6ff','#8c8aff','#ce9bff','#64f3ff','#c6faff'],
      ['#ff9af0','#d388ff','#834aff','#5f7cff','#4bffff'],
      ['#f982ff','#8f6ffc','#a6eaff','#ffa7ef','#b475ff']][j]);
    c.strokeStyle=grad;
    for(let i=0;i<240;i++){
      const d=(i/240)**2;
      c.lineWidth=i%9?.56:1.25;
      c.globalAlpha=(.045+.37*rng()**7)*(1-.73*d);
      c.beginPath();
      for(let x=-91;x<=91;x+=2){
        const y=-41+j*49+76*d-32*sin(x/44+d*1.8+j)-.52*x+9*sin(x/20+j*1.5+d*3);
        c.lineTo(x,y);
      }
      c.stroke();
    }
  }
  c.globalAlpha=1;
  c.save();c.translate(-84,-108);stars(c,rng,170,210,315);c.restore();
  c.globalCompositeOperation='source-over';
  const rim=stops(c.createLinearGradient(-70,-89,73,88),['#d1ffff','#81e6ff','#b697ff','#ee92fb','#fff3cc']);
  for(const [size,a] of [[24,.09],[13,.16],[6,.28],[3,.62],[1.4,.95]]){
    c.strokeStyle=rim;c.lineWidth=size;c.globalAlpha=a;c.stroke(shape);
  }
  c.globalAlpha=1;c.globalCompositeOperation='screen';
  const shine=stops(c.createLinearGradient(-40,-94,1,-35),['#f1fffff0','#c8f5ff6a','#9bbfff00']);
  c.fillStyle=shine;c.fill(new Path2D('M-68 -3 C-59 -63 -17 -120 14 -99 C36 -85 -22 -67 -42 -19 Q-65 15 -68 -3'));
  c.fillStyle='#f3ffffcf';c.fill(new Path2D('M-49 -54 Q-21 -110 6 -102 Q-20 -100 -49 -54'));
  c.fillStyle='#8aebff7f';c.fill(new Path2D('M29 -88 Q94 0 70 50 Q84 0 29 -88'));
  c.fillStyle='#ffdcffcd';c.fill(new Path2D('M-75 36 Q-60 112 25 96 Q-51 107 -75 36'));
  sparkle(c,-38,-48,10,'#ffffff');sparkle(c,43,-16,5,'#dcffff');
  sparkle(c,-29,62,4,'#ffdbfd');sparkle(c,-4,11,8,'#e9efff');
  c.restore();c.restore();
  orbit(c,true);
  sparkle(c,-91,70,8,'#fff9ff');sparkle(c,105,9,7,'#ecffff');
  sparkle(c,-134,-22,4,'#dac4ff');sparkle(c,65,-83,6,'#afdcff');
}

// Small worlds differentiate otherwise identical rooms. Their colors have
// no relationship to region, availability or player status.
const palettes=[
 ['#fff0ff','#d6abff','#8253ff','#351679','#b384ff'],
 ['#ddffff','#75f5ff','#167fe8','#052469','#4daaff'],
 ['#ffeccc','#ffb6b4','#e65b8d','#670f69','#ff8ab7'],
 ['#e0fff2','#62f4bd','#048a9d','#033751','#28ebcb'],
 ['#fff8c2','#ffcc73','#f9783a','#8c174a','#ffb461'],
 ['#e9f0ff','#a5b3ff','#5861eb','#20156b','#a3adff'],
 ['#ffddfc','#eb88fe','#b13cdc','#45105b','#e597ff'],
 ['#e0ffff','#a4ecff','#2788cd','#132469','#86d2ff'],
 ['#fffcdd','#eba6ff','#7352ee','#300551','#bc91ff']
];
function world(el,seed,index){
  const c=el.getContext('2d'),rng=random(seed);
  const [a,b,m,f,glow]=palettes[index],ring=seed%3!==0;
  const r=ring?25:28;
  c.scale(2,2);c.translate(42,42);
  c.rotate((seed%2?1:-1)*(.2+rng()*.27));
  halo(c,0,0,42,glow+'70');
  function band(front){
    const g=stops(c.createLinearGradient(-39,0,39,0),[m,b,a,glow,b]);
    ellipse(c,39,9,2,0,g,2.7,front);ellipse(c,36,8,2,0,b+'c0',.65,front);
    ellipse(c,41,10.2,2,0,glow+'a0',.6,front);
  }
  if(ring)band(false);
  c.save();c.beginPath();c.arc(0,0,r,0,tau);c.clip();
  c.fillStyle=stops(c.createLinearGradient(-11,-r,9,r),[a,b,m,m,f]);
  c.fillRect(-r,-r,r*2,r*2);
  const phase=rng()*5;
  for(let i=-r*3;i<=r*3;i++){
    const y=i/3;
    c.beginPath();
    for(let x=-r;x<=r;x++){
      const l=x+y*.42,v=sin(l*.14+phase+y*.07)*1.7+sin(l*.33+y*.4)*.55;
      c.lineTo(x,y+v-3*x*x/(r*r));
    }
    c.lineWidth=.43+rng()*.55;c.globalAlpha=.12+.2*rng();
    c.strokeStyle=[a,m,f,b][Math.floor(2+sin(y*.65+phase)+sin(y*.27)*.98)];
    c.stroke();
  }
  c.globalAlpha=1;
  const dark=c.createRadialGradient(-12,-17,0,-16,-19,48);
  dark.addColorStop(0,'#ffffff42');dark.addColorStop(.45,'#1b0a4400');dark.addColorStop(.82,'#09042674');dark.addColorStop(1,'#020314cf');
  c.fillStyle=dark;c.fillRect(-r,-r,2*r,2*r);
  const edge=c.createRadialGradient(0,0,r*.79,0,0,r);
  edge.addColorStop(0,b+'00');edge.addColorStop(.86,b+'47');edge.addColorStop(1,a+'b0');
  c.fillStyle=edge;c.fillRect(-r,-r,2*r,2*r);
  c.restore();
  if(ring)band(true);
  sparkle(c,21,-23,3.3,a);sparkle(c,-26,17,2,b);
  if(!ring){
    c.fillStyle=b;c.beginPath();c.arc(23,21,3.4,0,tau);c.fill();
    c.fillStyle=a;c.beginPath();c.arc(-29,-9,1.35,0,tau);c.fill();
  }
}
// Keep at most two pages of planet thumbnails, independent of the room data.
const worlds=new Map();
function paintRooms(){
  const used=new Set();
  const items=Array.from(document.querySelectorAll('.planet'));
  const paint=(el,i)=>{
    const key=el.dataset.key;
    let cached=worlds.get(key);
    if(!cached||cached.index!==i){
      const image=document.createElement('canvas');
      image.width=el.width;image.height=el.height;
      world(image,parseInt(key,16)||1,i);
      cached={index:i,image};
    }
    worlds.delete(key);worlds.set(key,cached);
    el.getContext('2d').drawImage(cached.image,0,0);
    el.parentElement.style.setProperty('--tint',palettes[i][4]);
    used.add(i);
  };
  const missing=items.filter(el=>{
    const cached=worlds.get(el.dataset.key);
    if(!cached||used.has(cached.index))return true;
    paint(el,cached.index);return false;
  });
  for(const el of missing){
    let i=(parseInt(el.dataset.key,16)||1)%palettes.length;
    if(used.size===palettes.length)used.clear();
    while(used.has(i))i=(i+1)%palettes.length;
    paint(el,i);
  }
  while(worlds.size>18)worlds.delete(worlds.keys().next().value);
}
export function initSpace(){
  gem(document.querySelector('#jewel'));
  mosaic(document.querySelector('#sky'));
  return paintRooms;
}


export function paintPreview(){gem(document.querySelector("#jewel"));paintRooms()}
