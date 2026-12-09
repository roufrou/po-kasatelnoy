import {route,projectedGroundY} from '../routes.js';
import {STEP,makeRider,skate} from '../skate.js';
import {deck,riderSkeleton,makeRiderAnimation,updateRiderAnimation} from '../rider-animation.js';
import {drawRider} from '../rider-render.js';
import {drawLamp} from '../city.js';

const skew=.23;
const canvas=document.querySelector('canvas');
const ctx=canvas.getContext('2d');
const select=document.querySelector('#scene');
const slider=document.querySelector('#position');
const slow=document.querySelector('#slow');
const debug=document.querySelector('#debug');
const button=document.querySelector('#play');
let running=true, time=0, previous=0, frames=[];

function sample(scene) {
  const p=makeRider();
  const lamp=scene==='grab' ? route.lamps.find(l=>l.id==='east-bottom') :
    scene==='hit' ? route.lamps.find(l=>l.id==='serpentine') : null;
  if (lamp) {
    const radius=(lamp.minRadius+lamp.reach)/2;
    Object.assign(p,{x:lamp.x+radius,y:lamp.y,vx:0,vy:165,speed:165,
      heading:Math.PI/2,desiredHeading:Math.PI/2,normalizedSpeed:165/190});
  }
  const animation=makeRiderAnimation(p);
  return Array.from({length:scene==='grab' ? 220 : 150},(_,tick)=>{
    const target=scene==='turn' && tick>=42 ? {x:p.x+90,y:p.y+8} : null;
    skate(p,target,Boolean(lamp && tick<(scene==='grab' ? 124 : 150)),STEP,scene==='push' && tick===20);
    updateRiderAnimation(animation,p,STEP,skew);
    return {p:{...p,attached:p.attached && {...p.attached}},animation:{...animation},lamp};
  });
}

const angleInput=document.querySelector('#angle');
const speedInput=document.querySelector('#speed');
const turnInput=document.querySelector('#turn');

const topView=document.querySelector('#top-view');

function drawTop(p,animation,index) {
  const view=riderSkeleton(animation,p,skew);
  ctx.save();
  ctx.translate(295,238);
  ctx.scale(5,5);
  ctx.fillStyle='#34374b';
  ctx.fillRect(-deck.halfWidth,-deck.halfLength,2*deck.halfWidth,2*deck.halfLength);
  ctx.fillStyle='#b68763';
  ctx.fillRect(10,-deck.halfLength,23,2*deck.halfLength);
  ctx.setLineDash([2,2]);
  ctx.beginPath();
  ctx.moveTo(0,-33);ctx.lineTo(0,33);
  ctx.moveTo(-15,0);ctx.lineTo(33,0);
  ctx.strokeStyle='#fff1c9';
  ctx.lineWidth=.4;
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle='#e5ad81';
  ctx.beginPath();
  const history=frames.slice(0,index+1).filter(frame=>frame.p.pushTime!==null);
  history.forEach((frame,i)=>{
    const [along,across]=riderSkeleton(frame.animation,frame.p,skew).legs[0].point;
    if(i===0) ctx.moveTo(across,-along);
    else ctx.lineTo(across,-along);
  });
  ctx.stroke();
  for (const leg of view.legs) {
    const [along,across]=leg.point;
    ctx.save();
    ctx.translate(across,-along);
    ctx.rotate(leg.yaw-Math.PI/2);
    ctx.fillStyle=leg.planted ? '#ffb372' : '#ece8dc';
    ctx.beginPath();
    ctx.roundRect(-4,-2.9,12,5.8,2.5);
    ctx.fill();
    ctx.strokeStyle='#4a5958';
    ctx.beginPath();
    ctx.moveTo(-2,0);ctx.lineTo(7,0);
    ctx.lineTo(5,-1.1);
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
  ctx.fillStyle='#fff0d7';
  ctx.font='17px system-ui';
  const [back,front]=view.legs;
  ['Продольная ось ↑ · поперечная ось →',
   'Угол стоп к деке',
   `Передняя ${Math.round(front.yaw*180/Math.PI)}° · задняя ${Math.round(back.yaw*180/Math.PI)}°`,
   `Высота задней стопы ${back.point[2].toFixed(1)}`,
   back.planted ? 'Опора на дороге' : 'Траектория задней стопы выделена линией'
  ].forEach((line,i)=>ctx.fillText(line,488,145+i*37));
}

function draw(index) {
  const frame=frames[index];
  const angle=+angleInput.value*Math.PI/180;
  const p={...frame.p,heading:frame.p.heading+angle};
  const animation={...frame.animation};
  const rotate=(x,y)=>[p.x+(x-p.x)*Math.cos(angle)-(y-p.y)*Math.sin(angle),
    p.y+(x-p.x)*Math.sin(angle)+(y-p.y)*Math.cos(angle)];
  let lamp=frame.lamp;
  if(lamp){
    const [x,y]=rotate(lamp.x,lamp.y);
    lamp={...lamp,x,y};
    if(p.attached) p.attached={...p.attached,lamp};
    if(p.sinceRelease<.27){
      const gy=projectedGroundY(lamp.x,lamp.y)-projectedGroundY(p.x,p.y);
      animation.releaseX=lamp.x-p.x+skew*gy;
      animation.releaseY=gy;
    }
  }
  const [px,py]=rotate(animation.plantX,animation.plantY);
  animation.plantX=px;
  animation.plantY=py;
  animation.bend=+speedInput.value/100;
  animation.air=animation.bend;
  animation.lean+=+turnInput.value*.0035;
  animation.twist+=+turnInput.value*.002;
  if(select.value==='slide') animation.skid=.85;
  const ground=projectedGroundY(p.x,p.y);
  ctx.resetTransform();
  ctx.fillStyle='#aa7d75';
  ctx.fillRect(0,0,840,460);
  if(topView.checked) {drawTop(p,animation,index);return;}
  ctx.translate(415,294);
  ctx.scale(3,3);
  ctx.transform(1,0,skew,1,0,0);
  ctx.translate(-p.x,-ground);
  ctx.fillStyle='#796872';
  ctx.fillRect(p.x-180,ground-100,360,210);
  ctx.strokeStyle='#887583';
  ctx.lineWidth=.6;
  for (let x=Math.floor(p.x/22)*22-176;x<p.x+176;x+=22) {
    ctx.beginPath();
    ctx.moveTo(x,ground-100);
    ctx.lineTo(x,ground+105);
    ctx.stroke();
  }
  for (let y=Math.floor(ground/20)*20-100;y<ground+100;y+=20) {
    ctx.beginPath();
    ctx.moveTo(p.x-180,y);
    ctx.lineTo(p.x+180,y);
    ctx.stroke();
  }
  if (lamp && projectedGroundY(lamp.x,lamp.y)<ground)
    drawLamp(ctx,lamp,false,Boolean(p.attached),index*STEP);
  drawRider(ctx,p,animation,index*STEP,null,skew,true,debug.checked);
  if (lamp && projectedGroundY(lamp.x,lamp.y)>=ground)
    drawLamp(ctx,lamp,false,Boolean(p.attached),index*STEP);
}

function choose() {
  time=0;
  const presets={fast:['roll',70,95,0],prepare:['push',26,35,0],stroke:['push',43,40,0],
    left:['roll',75,65,-75],right:['roll',75,65,75],slide:['turn',83,80,90],
    release:['grab',131,72,0],grab:['grab',73,70,0],hit:['hit',60,65,0]};
  const preset=presets[select.value];
  frames=sample(preset?.[0] ?? select.value);
  speedInput.value=preset?.[2] ?? 35;
  turnInput.value=preset?.[3] ?? 0;
  time=(preset?.[1] ?? 0)*STEP;
  slider.max=frames.length-1;
  slider.value=Math.round(time/STEP);
  draw(+slider.value);
}
function setRunning(value) {
  running=value;
  button.textContent=running ? 'Пауза' : 'Продолжить';
}
function frame(now) {
  if (running && previous) {
    time=(time+Math.min(.065,(now-previous)/1000)*(slow.checked ? .35 : 1))%(frames.length*STEP);
    slider.value=Math.floor(time/STEP);
    draw(+slider.value);
  }
  previous=now;
  requestAnimationFrame(frame);
}
select.addEventListener('change',choose);
button.addEventListener('click',()=>setRunning(!running));
slider.addEventListener('input',()=>{
  setRunning(false);
  time=+slider.value*STEP;
  draw(+slider.value);
});
topView.addEventListener('change',()=>draw(+slider.value));
debug.addEventListener('change',()=>draw(+slider.value));
for(const control of [angleInput,speedInput,turnInput]) control.addEventListener('input',()=>draw(+slider.value));
choose();
requestAnimationFrame(frame);
