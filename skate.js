import { route, surfaceAt, canOccupy, clearanceAt, slopeAcceleration } from './routes.js';

const angleDistance = (a,b) => Math.atan2(Math.sin(a-b),Math.cos(a-b));
const clamp = (n,low,high) => Math.max(low,Math.min(high,n));
export const STEP = 1/120;
export const PUSH = {contact:.08, release:.26, duration:.56};
const MAX_ROLL_SPEED = 125;
const MAX_PUSH_SPEED = 190;

// World units and seconds. Grip is a lateral damping rate per second.
const tuning = { slowTurn:4.8, fastTurn:1.42, steeringResponse:16, pushForce:210,
  rolling:1.7, airDrag:.00019, grip:4.6, slideDrag:.22, surfaceTime:.15, captureTime:.12,
  surfaces:{asphalt:[1,1],stone:[1.05,.95],sand:[1.25,.85]} };

export function makeRider() {
  const {heading} = route.start;
  const speed = 59;
  return {...route.start, vx:speed*Math.cos(heading), vy:speed*Math.sin(heading),
    speed, desiredHeading:heading, angularVelocity:0, gripScale:1, dragScale:1, surface:"asphalt", buffered:false, contact:false, lastNormal:null, impact:0, impactLoss:0, sinceImpact:Infinity, sinceRelease:Infinity, slip:0, attached:null, blockedLamp:null, pushTime:null,
    forward:speed, lateral:0, travel:heading, normalizedSpeed:speed/MAX_PUSH_SPEED,
    forwardAcceleration:0, lateralAcceleration:0, arcLoad:0, pushPhase:'roll',
    events:{grab:null,release:null,collision:false,push:false}};
}

export function canGrab(p) {
  if (p.attached || p.speed<22) return null;
  let closest = null, nearest = Infinity;
  for (const lamp of route.lamps) {
    if (lamp===p.blockedLamp) continue;
    const x = p.x-lamp.x, y = p.y-lamp.y;
    const distance = Math.hypot(x,y);
    const tangent = (x*p.vy-y*p.vx)/(distance*p.speed);
    if (distance>=lamp.minRadius && distance<=lamp.reach && distance<nearest &&
        Math.abs(tangent)>=.55 && lamp.directions.includes(Math.sign(tangent))) {
      closest = lamp;
      nearest = distance;
    }
  }
  return closest;
}

export function canReleaseToRoad(p) {
  if (!p.attached || p.speed<1 || p.attached.capture>0) return false;
  const {lamp} = p.attached;
  const dx = p.vx/p.speed, dy = p.vy/p.speed;
  if (!lamp.exits.some(exit => dx*exit.dx+dy*exit.dy>=.93)) return false;
  for (let distance=12; distance<=108; distance+=12) {
    if (!canOccupy(p.x+dx*distance,p.y+dy*distance)) return false;
  }
  return true;
}

function endArc(p,reason) {
  const {lamp,radius} = p.attached;
  p.events.release = {lamp,radius,reason};
  p.blockedLamp = lamp;
  p.attached = null;
  p.angularVelocity = 0;
  p.sinceRelease = 0;
}

function move(p,vx,vy,dt,arcImpact=false) {
  const dx = vx*dt, dy = vy*dt;
  if (canOccupy(p.x+dx,p.y+dy)) {
    p.contact=false;
    p.x += dx;
    p.y += dy;
    return false;
  }

  // At this fixed time step a sweep is shorter than any solid feature.
  let low = 0, high = 1;
  for (let i=0;i<8;i++) {
    const t = (low+high)*.5;
    if (canOccupy(p.x+dx*t,p.y+dy*t)) low = t;
    else high = t;
  }
  p.x += dx*low;
  p.y += dy*low;
  const nx = clearanceAt(p.x+.5,p.y)-clearanceAt(p.x-.5,p.y);
  const ny = clearanceAt(p.x,p.y+.5)-clearanceAt(p.x,p.y-.5);
  const length = Math.hypot(nx,ny);
  if (!length) {
    p.vx = p.vy = 0;
    p.lastNormal=null;
    p.sinceImpact=0;
    p.impact=clamp(Math.hypot(vx,vy)/MAX_PUSH_SPEED,0,1);
    p.impactLoss=Math.hypot(vx,vy);
    p.contact=true;
    return true;
  }
  const impact = Math.min(0,(nx*vx+ny*vy)/length);
  p.lastNormal = {x:nx/length,y:ny/length};
  p.vx = vx-impact*nx/length;
  p.vy = vy-impact*ny/length;
  const slide = dt*(1-low);
  if (canOccupy(p.x+p.vx*slide,p.y+p.vy*slide)) {
    p.x += p.vx*slide;
    p.y += p.vy*slide;
  }
  const first = arcImpact || (!p.contact && impact < -23);
  p.contact = true;
  if (first) {
    p.sinceImpact=0;
    p.impact=-impact/MAX_PUSH_SPEED;
    p.impactLoss=Math.hypot(vx,vy)-Math.hypot(p.vx,p.vy);
  }
  return first;
}

function integrate(p, target, hold, dt, push) {
  if (p.blockedLamp && Math.hypot(p.x-p.blockedLamp.x,p.y-p.blockedLamp.y)>p.blockedLamp.reach+2)
    p.blockedLamp=null;
  if (target) p.desiredHeading = Math.atan2(target.y-p.y,target.x-p.x);
  if (!hold && p.attached) {
    // Releasing during capture removes the remaining radial velocity.
    const {angle,direction,tangentSpeed}=p.attached;
    const tangentHeading=angle+direction*Math.PI/2;
    p.speed=tangentSpeed;
    p.vx=Math.cos(tangentHeading)*p.speed;
    p.vy=Math.sin(tangentHeading)*p.speed;
    if (!target) p.desiredHeading=p.heading;
    endArc(p,'input');
    return 'release';
  }
  const lamp = hold && canGrab(p);
  if (lamp) {
    const x = p.x-lamp.x, y = p.y-lamp.y;
    const radius = Math.hypot(x,y);
    const tangent = (x*p.vy-y*p.vx)/radius;
    p.attached = {lamp,radius,angle:Math.atan2(y,x),direction:Math.sign(tangent),
      tangentSpeed:Math.abs(tangent), entryRadialSpeed:(x*p.vx+y*p.vy)/radius, capture:tuning.captureTime};
    p.events.grab=lamp;
    p.pushTime=null;
    p.buffered=false;
    p.contact=false;
    return 'grab';
  }
  if (p.attached) {
    const arc = p.attached;
    const slope = slopeAcceleration(p.x,p.y,arc.angle+arc.direction*Math.PI/2);
    const speed = clamp(arc.tangentSpeed*Math.exp(-.03*dt)+slope*dt,0,
      Math.max(MAX_ROLL_SPEED,arc.tangentSpeed));
    const angularSpeed = speed/arc.radius;
    const capture = Math.max(0,arc.capture-dt);
    // Ease into the circular constraint with zero radial acceleration at both ends.
    const radialSpeed = arc.entryRadialSpeed*(1-Math.cos(Math.PI*capture/tuning.captureTime))*.5;
    const radius = arc.radius+radialSpeed*dt;
    const angle = arc.angle+arc.direction*angularSpeed*dt;
    const x = arc.lamp.x+Math.cos(angle)*radius;
    const y = arc.lamp.y+Math.sin(angle)*radius;
    if (!canOccupy(x,y)) {
      endArc(p,'collision');
      p.events.collision=move(p,(x-p.x)/dt,(y-p.y)/dt,dt,true);
      p.speed=Math.hypot(p.vx,p.vy);
      if (!target) p.desiredHeading=p.heading;
      return 'bump';
    }
    arc.angle=angle;
    arc.radius=radius;
    arc.tangentSpeed=speed;
    arc.capture=capture;
    p.x=x;
    p.y=y;
    const tangentHeading=angle+arc.direction*Math.PI/2;
    const turn=angleDistance(tangentHeading,p.heading);
    const rate=Math.max(tuning.slowTurn,angularSpeed+tuning.slowTurn*.5);
    p.heading+=clamp(turn,-rate*dt,rate*dt);
    p.vx=Math.cos(tangentHeading)*speed+Math.cos(angle)*radialSpeed;
    p.vy=Math.sin(tangentHeading)*speed+Math.sin(angle)*radialSpeed;
    p.speed=Math.hypot(p.vx,p.vy);
    return;
  }

  let turn = angleDistance(p.desiredHeading,p.heading);
  if (Math.abs(turn)>Math.PI-.09 && Math.abs(p.angularVelocity)>.1)
    turn=Math.sign(p.angularVelocity)*Math.abs(turn);
  const fraction=clamp(p.speed/MAX_PUSH_SPEED,0,1);
  const rate=tuning.slowTurn+(tuning.fastTurn-tuning.slowTurn)*fraction;
  const requested=clamp(turn*9,-rate,rate);
  p.angularVelocity+=(requested-p.angularVelocity)*(-Math.expm1(-tuning.steeringResponse*dt));
  p.heading+=p.angularVelocity*dt;
  const cx=Math.cos(p.heading), cy=Math.sin(p.heading);
  let forward=p.vx*cx+p.vy*cy, lateral=-p.vx*cy+p.vy*cx;
  const [drag,grip]=tuning.surfaces[p.surface];
  const blend=-Math.expm1(-dt/tuning.surfaceTime);
  p.dragScale+=(drag-p.dragScale)*blend;
  p.gripScale+=(grip-p.gripScale)*blend;
  lateral*=Math.exp(-tuning.grip*p.gripScale*(1-.46*fraction)*dt);
  if (push && p.pushTime!==null && PUSH.duration-p.pushTime<.10) p.buffered=true;
  if ((push || p.buffered) && p.pushTime===null) {
    p.events.push=true;
    p.pushTime=0;
    p.buffered=false;
  }
  let thrust=0;
  if (p.pushTime!==null) {
    const next=p.pushTime+dt;
    const planted=Math.max(0,Math.min(next,PUSH.release)-Math.max(p.pushTime,PUSH.contact));
    thrust=tuning.pushForce*planted*(1-.8*fraction*fraction);
    p.pushTime=next<PUSH.duration ? next : null;
  }
  forward+=thrust;
  const vx=forward*cx-lateral*cy, vy=forward*cy+lateral*cx;
  const magnitude=Math.hypot(vx,vy);
  const direction=magnitude ? Math.atan2(vy,vx) : p.heading;
  const resistance=(tuning.rolling+tuning.airDrag*magnitude*magnitude)*p.dragScale+
    Math.abs(lateral)*tuning.slideDrag;
  const speed=clamp(magnitude+(slopeAcceleration(p.x,p.y,direction)-resistance)*dt,0,
    thrust ? MAX_PUSH_SPEED : Math.max(MAX_ROLL_SPEED,p.speed));
  p.vx=Math.cos(direction)*speed;
  p.vy=Math.sin(direction)*speed;
  const collision = move(p,p.vx,p.vy,dt);
  p.speed = Math.hypot(p.vx,p.vy);
  p.events.collision=collision;
  if (collision) {
    p.pushTime=null;
    p.buffered=false;
  }
  return collision ? 'bump' : undefined;
}

export function skate(p,target,hold,dt=STEP,push=false) {
  const vx=p.vx, vy=p.vy, heading=p.heading;
  p.events.grab=null;
  p.events.release=null;
  p.events.collision=false;
  p.events.push=false;
  p.sinceImpact+=dt;
  p.sinceRelease+=dt;
  const event=integrate(p,target,hold,dt,push);
  const cx=Math.cos(p.heading), cy=Math.sin(p.heading);
  p.forward=p.vx*cx+p.vy*cy;
  p.lateral=-p.vx*cy+p.vy*cx;
  p.slip=p.speed>1 ? p.lateral/p.speed : 0;
  p.travel=Math.atan2(p.vy,p.vx);
  p.normalizedSpeed=p.speed/MAX_PUSH_SPEED;
  p.forwardAcceleration=((p.vx-vx)*cx+(p.vy-vy)*cy)/dt;
  p.lateralAcceleration=(-(p.vx-vx)*cy+(p.vy-vy)*cx)/dt;
  if (p.attached && event!=='grab') p.angularVelocity=angleDistance(p.heading,heading)/dt;
  p.surface=surfaceAt(p.x,p.y);
  p.arcLoad=p.attached ? p.attached.tangentSpeed**2/p.attached.radius : 0;
  p.pushPhase=p.pushTime===null ? 'roll' : p.pushTime<PUSH.contact ? 'prepare' :
    p.pushTime<PUSH.release ? 'contact' : 'recover';
  return event;
}
