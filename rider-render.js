import {route, projectedGroundY} from './routes.js';
import {angleDelta,riderSkeleton} from './rider-animation.js';

const ink='#37354b';

function shape(ctx, points, fill, stroke, width = 2) {
  ctx.beginPath();
  points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = width; ctx.stroke(); }
}

function line(ctx, points, color, width = 2) {
  ctx.beginPath();
  points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
  ctx.lineWidth = width;
  ctx.strokeStyle = color;
  ctx.stroke();
}

function oval(ctx, x, y, rx, ry, fill, stroke) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 2; ctx.stroke(); }
}

function limb(ctx, start, joint, end, widths, color) {
  function offset(point, from, to, width) {
    const dx = to[0]-from[0], dy = to[1]-from[1];
    const length = Math.hypot(dx,dy) || 1;
    return [point[0]-dy/length*width,point[1]+dx/length*width];
  }
  const a = offset(start,start,joint,widths[0]);
  const b = offset(joint,start,end,widths[1]);
  const c = offset(end,joint,end,widths[2]);
  const d = offset(end,joint,end,-widths[2]);
  const e = offset(joint,start,end,-widths[1]);
  const f = offset(start,start,joint,-widths[0]);
  ctx.beginPath();
  ctx.moveTo(...a);
  ctx.quadraticCurveTo(...b,...c);
  ctx.lineTo(...d);
  ctx.quadraticCurveTo(...e,...f);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.strokeStyle = ink;
  ctx.lineWidth = 1.65;
  ctx.stroke();
}

function drawSkateboard(ctx, x, y, angle, roll=0, wheel=0) {
  ctx.save();
  ctx.translate(x,y);
  ctx.rotate(angle);
  ctx.scale(Math.cos(roll),1);
  for (const truck of [-15,15]) {
    line(ctx,[[-10,truck],[10,truck]],ink,4);
    for (const side of [-1,1]) {
      const x=side*9;
      oval(ctx,x,truck,3.5,4.4,'#f1cb85',ink);
      line(ctx,[[x,truck],[x+2*Math.cos(wheel),truck+2.6*Math.sin(wheel)]],'#a06f57',.9);
    }
  }
  shape(ctx,[[-5,-26],[4,-27],[8,-22],[8,21],[4,26],[-4,27],[-8,22],[-8,-21]],'#edaf6e',ink,2.4);
  shape(ctx,[[-4,-23],[4,-24],[6,-19],[6,19],[3,23],[-4,23],[-6,19],[-6,-19]],'#2f354d');
  line(ctx,[[-2,-21],[3,-17]],'#db7954',2.2);
  line(ctx,[[-2,19],[3,15]],'#ceccaa',2.2);
  ctx.restore();
}

function paintSleeve(ctx, shoulder, elbow, wrist, color) {
  limb(ctx,shoulder,elbow,wrist,[5.8,5.25,4.05],color);
  line(ctx,[[wrist[0]+(elbow[0]-wrist[0])*.13,wrist[1]+(elbow[1]-wrist[1])*.13],wrist],'#25334f',2.2);
  oval(ctx,wrist[0],wrist[1]+.5,2.9,2.5,'#db9d7e',ink);
}

function drawSkaterHead(ctx, x, y, facing, air) {
  oval(ctx,x,y+5.8,3.5,3.2,'#b97d65',ink);
  ctx.beginPath();
  ctx.moveTo(x-6,y+7);
  ctx.quadraticCurveTo(x,y+15,x+6,y+7);
  ctx.strokeStyle = '#30364b';
  ctx.lineWidth = 2.4;
  ctx.stroke();
  for (const side of [-1,1]) {
    const earcup = x+side*6.2;
    oval(ctx,earcup,y+8.3,2.35,3.25,'#b9bec6',ink);
    line(ctx,[[earcup-.5,y+7],[earcup-.5,y+9]],'#ece5da',.85);
  }

  ctx.save();
  ctx.translate(x,y);
  ctx.scale(facing < 0 ? -1 : 1,1);
  shape(ctx,[[-7,-6],[5,-7],[7,-3],[8,-1],[6,0],[5,4],[1,6],[-4,4],[-7,0]],
    '#e2a584',ink,1.35);
  shape(ctx,[[-8,-7],[5,-7],[6,-4],[2,-3],[0,-1],[-1,-3],[-3,1],
    [-4,3],[-6,1],[-9-air*3,5-air],[-8-air*2,1],[-10-air*3,2]],'#603e34',ink,1.3);
  line(ctx,[[-8,-2],[-7,-4],[-4,-5]],'#a16c4e',1);
  line(ctx,[[2,-1],[3.3,-1.25]],'#4b3540',1.25);
  line(ctx,[[4,2.6],[5.3,2.3]],'#94605e',.8);
  ctx.beginPath();
  ctx.moveTo(-8,-5);
  ctx.bezierCurveTo(-9,-16,3,-17,7,-9);
  ctx.lineTo(7,-6);
  ctx.quadraticCurveTo(-1,-5,-8,-5);
  ctx.closePath();
  ctx.fillStyle = '#263856';
  ctx.fill();
  ctx.strokeStyle = ink;
  ctx.lineWidth = 1.4;
  ctx.stroke();
  line(ctx,[[-6,-9],[-3,-12],[1,-12]],'#526988',1.15);
  shape(ctx,[[-2,-6],[7,-8],[13,-5],[8,-3],[1,-4]],'#3a5374',ink,1.2);
  ctx.restore();
}

export function drawRider(ctx,p,state,animation,finish,skew,rolling,debug=false) {
  const time=finish ? animation-finish.started : null;
  const coast=finish ? 22*(1-(1-Math.min(1,time/.36))**2) : 0;
  const x=p.x+coast*route.finish.dx;
  const y=projectedGroundY(x,p.y+coast*route.finish.dy);
  const s=riderSkeleton(state,p,skew,time,finish?.record,rolling);
  const far=s.near===1 ? 0 : 1;
  const near=1-far;
  const [cx,cy]=s.chest, [px,py]=s.hip;
  const left=s.arms[0].start, right=s.arms[1].start;
  const hemY=py+3;
  oval(ctx,x+9,y+8,25,11,'#35375f65');
  ctx.save();
  ctx.translate(x,y);
  ctx.transform(1,0,-skew,1,0,0);
  if (s.pickup<.24) drawSkateboard(ctx,0,0,s.boardAngle,s.roll,state.wheel);
  const arm=(index,color)=>{
    const {start,joint,end}=s.arms[index];
    paintSleeve(ctx,start,joint,end,color);
  };
  const leg=index=>{
    const {start,joint,end,foot,side}=s.legs[index];
    const denim=side>0 ? '#344864' : '#283a55';
    limb(ctx,start,joint,end,[7.15,6.65,5.1],denim);
    line(ctx,[[start[0]+2,start[1]+5],[joint[0]+2,joint[1]],[end[0]+2,end[1]-1]],'#607691',.9);
    ctx.save();
    ctx.translate(...foot);
    const shoeAngle=s.boardAngle+Math.PI;
    ctx.rotate(shoeAngle+angleDelta(-.18*side,shoeAngle)*s.standing);
    shape(ctx,[[-4.5,-2.8],[3.5,-3.15],[6.3,-3.8],[8.5,-3.2],
      [9.2,-1.7],[9.2,1.7],[8.5,3.2],[6.3,3.8],[-4.5,2.8]],'#fff9ee',ink,.8);
    ctx.restore();
  };
  arm(far,'#2c3b57');
  leg(far);
  leg(near);

  const fabric=-s.dx*state.air*3;
  ctx.beginPath();
  ctx.moveTo(left[0]-4,left[1]);
  ctx.quadraticCurveTo(cx,cy-3,right[0]+4,right[1]-1);
  ctx.lineTo(right[0]+2,right[1]+7);
  ctx.quadraticCurveTo(px+7,hemY-5,px+9+fabric,hemY);
  ctx.quadraticCurveTo(px+fabric,hemY+2,px-9+fabric,hemY);
  ctx.quadraticCurveTo(px-8,hemY-5,left[0]-2,left[1]+7);
  ctx.closePath();
  ctx.fillStyle='#a9adb5';
  ctx.fill();
  ctx.strokeStyle=ink;
  ctx.lineWidth=1.55;
  ctx.stroke();
  line(ctx,[[left[0]+4,left[1]+7],[px-5,hemY-4],[px-3+fabric,hemY-1]],'#777f90',1.2);
  line(ctx,[[right[0]-4,right[1]+7],[px+5+fabric,hemY-4]],'#c5c6c8',1.25);
  if (s.pickup>=.24) {
    const wrist=s.arms[1].end;
    drawSkateboard(ctx,wrist[0]+5,wrist[1],s.boardAngle+angleDelta(-1.98,s.boardAngle)*s.pickup);
  }
  arm(near,'#364c6e');
  line(ctx,[s.chest,s.neck],'#b97d65',5);
  drawSkaterHead(ctx,...s.head,Math.abs(s.dx)<.17 ? 1 : s.dx,state.air);
  if (debug) {
    line(ctx,[s.hip,s.chest,s.neck,s.head],'#9deff7',1);
    for (const {start,joint,end} of [...s.legs,...s.arms]) {
      line(ctx,[start,joint,end],'#9deff7',1);
      for (const point of [start,joint,end]) oval(ctx,...point,1.6,1.6,'#caffff');
    }
    for (const leg of s.legs) oval(ctx,...leg.foot,2.3,2.3,leg.planted ? '#ffb372' : '#a6f6a2');
    if (p.attached) {
      oval(ctx,...s.contact,2,2,'#ffb372');
      line(ctx,[s.arms[state.handSide<0 ? 0 : 1].end,s.contact],'#ffb372',1);
    }
    ctx.font='8px monospace';
    ctx.fillStyle='#fff4d7';
    ctx.strokeStyle=ink;
    ctx.lineWidth=2;
    const line1=`${p.pushPhase}  lean ${(s.lean*180/Math.PI).toFixed(0)}°  grip ${s.grip.toFixed(2)}`;
    const line2=`push ${s.stride.toFixed(2)}  hit ${s.impact.toFixed(2)}  release ${s.release.toFixed(2)}`;
    const line3=`hit ${p.sinceImpact.toFixed(2)}s  release ${p.sinceRelease.toFixed(2)}s`;
    [line1,line2,line3].forEach((label,i)=>{
      ctx.strokeText(label,24,-51+i*9);
      ctx.fillText(label,24,-51+i*9);
    });
  }
  ctx.restore();
}
