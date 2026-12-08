import { route, canOccupy, clearanceAt, slopeAcceleration } from './routes.js';

const angleDistance = (a,b) => Math.atan2(Math.sin(a-b),Math.cos(a-b));
const clamp = (n,low,high) => Math.max(low,Math.min(high,n));
export const STEP = 1/120;
export const PUSH = {contact:.14, release:.32, duration:.56};
const MAX_ROLL_SPEED = 125;
const MAX_PUSH_SPEED = 190;

export function makeRider() {
  const {heading} = route.start;
  const speed = 59;
  return {...route.start, vx:speed*Math.cos(heading), vy:speed*Math.sin(heading),
    speed, slip:0, attached:null, blocked:false, pushTime:null};
}

export function canGrab(p) {
  if (p.attached || p.blocked || p.speed<22) return null;
  let closest = null, nearest = Infinity;
  for (const lamp of route.lamps) {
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
  if (!p.attached) return false;
  const {lamp} = p.attached;
  const dx = p.vx/p.speed, dy = p.vy/p.speed;
  if (!lamp.exits.some(exit => dx*exit.dx+dy*exit.dy>=.93)) return false;
  for (let distance=12; distance<=108; distance+=12) {
    if (!canOccupy(p.x+dx*distance,p.y+dy*distance)) return false;
  }
  return true;
}

function endArc(p) {
  // While attached, velocity already tracks the tangent at the current position.
  p.attached = null;
  p.blocked = true;
}

function move(p,vx,vy,dt) {
  const dx = vx*dt, dy = vy*dt;
  if (canOccupy(p.x+dx,p.y+dy)) {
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
    return true;
  }
  const impact = Math.min(0,(nx*vx+ny*vy)/length);
  p.vx = (vx-impact*nx/length)*.98;
  p.vy = (vy-impact*ny/length)*.98;
  const slide = dt*(1-low);
  if (canOccupy(p.x+p.vx*slide,p.y+p.vy*slide)) {
    p.x += p.vx*slide;
    p.y += p.vy*slide;
  }
  return impact < -23;
}

export function skate(p, target, hold, dt = STEP, push = false) {
  if (!hold) {
    p.blocked = false;
    if (p.attached) {
      endArc(p);
      p.blocked = false;
      return 'release';
    }
  }
  const lamp = hold && canGrab(p);
  if (lamp) {
    const x = p.x-lamp.x, y = p.y-lamp.y;
    const radius = Math.hypot(x,y);
    const tangent = (x*p.vy-y*p.vx)/radius;
    const direction = Math.sign(tangent);
    const angle = Math.atan2(y,x);
    p.attached = {lamp,radius,angle,direction};
    p.pushTime = null;
    p.speed = Math.abs(tangent);
    p.heading = angle+direction*Math.PI/2;
    p.vx = Math.cos(p.heading)*p.speed;
    p.vy = Math.sin(p.heading)*p.speed;
    return 'grab';
  }
  if (p.attached) {
    const arc = p.attached;
    const rolling = p.speed*Math.exp(-.03*dt);
    const slope = slopeAcceleration(p.x,p.y,p.heading);
    const speed = clamp(rolling+slope*dt,0,Math.max(MAX_ROLL_SPEED,p.speed));
    const angle = arc.angle+arc.direction*speed/arc.radius*dt;
    const x = arc.lamp.x+Math.cos(angle)*arc.radius;
    const y = arc.lamp.y+Math.sin(angle)*arc.radius;
    if (canOccupy(x,y)) {
      arc.angle = angle;
      p.x = x;
      p.y = y;
      p.heading = angle+arc.direction*Math.PI/2;
      p.speed = speed;
      p.vx = Math.cos(p.heading)*speed;
      p.vy = Math.sin(p.heading)*speed;
      p.slip *= Math.exp(-8*dt);
      return;
    }
    endArc(p);
  }

  if (target) {
    const dx = target.x-p.x, dy = target.y-p.y;
    if (Math.hypot(dx,dy)>14) {
      const turn = angleDistance(Math.atan2(dy,dx),p.heading);
      p.heading += clamp(turn,-4.8*dt,4.8*dt);
    }
  }
  const travel = p.speed<8 ? p.heading : Math.atan2(p.vy,p.vx);
  const mismatch = angleDistance(p.heading,travel);
  p.slip = Math.sin(mismatch);
  const traction = 6.1-p.speed*.031;
  const direction = travel+clamp(mismatch,-traction*dt,traction*dt);
  const slope = slopeAcceleration(p.x,p.y,direction);
  if (push && p.pushTime===null) p.pushTime = 0;
  let thrust = 0;
  if (p.pushTime!==null) {
    const next = p.pushTime+dt;
    const planted = Math.max(0,Math.min(next,PUSH.release)-Math.max(p.pushTime,PUSH.contact));
    thrust = 148.5*planted*Math.max(0,Math.cos(mismatch));
    p.pushTime = next<PUSH.duration ? next : null;
  }
  const rollingLimit = Math.max(MAX_ROLL_SPEED,p.speed);
  const limit = thrust>0 ? MAX_PUSH_SPEED : rollingLimit;
  const speed = clamp(p.speed+(18+slope-.165*p.speed-Math.abs(p.slip)*p.speed*.27)*dt+thrust,0,limit);
  p.vx = Math.cos(direction)*speed;
  p.vy = Math.sin(direction)*speed;
  const collision = move(p,p.vx,p.vy,dt);
  p.speed = Math.hypot(p.vx,p.vy);
  if (collision) p.pushTime = null;
  return collision ? 'bump' : undefined;
}
