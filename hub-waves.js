/* Egg Hop mosaic, independent of the server finder and its network requests. */
// One output pixel per tile. A smaller offscreen image supplies the light
// field, then the browser scales it under a stationary 4px screen.
function mosaic(canvas){
  const {sin,cos}=Math;
  const ctx=canvas.getContext('2d',{alpha:false});
  const field=document.createElement('canvas');
  const brush=field.getContext('2d',{alpha:false});
  if(!ctx||!brush)return;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const pitch=4, interval=1000/20;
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
    phase+=Math.min(100,ms-previous)*.00029;
    previous=ms;
    if(pixels)draw();
  }
  function playback(){
    cancelAnimationFrame(frame);
    previous=0;
    if(!document.hidden&&!reduced.matches)frame=requestAnimationFrame(animate);
  }
  resize();
  if ('ResizeObserver' in window) new ResizeObserver(resize).observe(canvas.parentElement);
  else window.addEventListener('resize',resize);
  document.addEventListener('visibilitychange',playback);
  reduced.addEventListener('change',playback);
  playback();
}
mosaic(document.querySelector(".hub-waves canvas"));
