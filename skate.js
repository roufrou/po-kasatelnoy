import { route } from './city.js';

const angleDistance = (a,b) => Math.atan2(Math.sin(a-b),Math.cos(a-b));
const clamp = (n,low,high) => Math.max(low,Math.min(high,n));
export const STEP = 1/120;
export const REACH = 68;
export const STEP_MARGIN = 11;
const lamp = route.lamp;

export function makeRider() {
  return {...route.start, heading: Math.PI/2, vx: 0, vy: 59, speed: 59, slip: 0,
    attached: null, blocked: false, hitLamp: false};
}

export function canGrab(p) {
  const d = Math.hypot(p.x-lamp.x,p.y-lamp.y);
  return !p.attached && !p.blocked && d <= REACH && d >= 13;
}

export function canReleaseToAlley(p) {
  if (!p.attached) return false;
  const { angle, direction } = p.attached;
  const forward = -Math.sin(angle)*direction;
  if (forward < .95) return false;
  const side = Math.cos(angle)*direction;
  const entryY = p.y + side*(route.east+65-p.x)/forward;
  return entryY >= route.turn+STEP_MARGIN+8 && entryY <= (route.turn+route.south)/2;
}

function endArc(p) {
  const { angle, direction } = p.attached;
  p.vx = -Math.sin(angle)*p.speed*direction;
  p.vy = Math.cos(angle)*p.speed*direction;
  p.heading = Math.atan2(p.vy,p.vx);
  p.attached = null;
  p.blocked = true;
}

function onStreet(x,y) {
  return x >= route.west+STEP_MARGIN && x <= route.end-STEP_MARGIN &&
    y >= route.north+STEP_MARGIN && y <= route.south-STEP_MARGIN &&
    (x <= route.east-STEP_MARGIN || y >= route.turn+STEP_MARGIN) &&
    !route.planters.some(({x: centerX, y: centerY, rx, ry}) => {
      const dx = (x-centerX)/(rx+STEP_MARGIN);
      const dy = (y-centerY)/(ry+STEP_MARGIN);
      return dx*dx+dy*dy < 1;
    });
}

export function skate(p, target, hold, dt = STEP) {
  if (!hold) p.blocked = false;
  if (p.attached && !hold) {
    endArc(p);
    p.blocked = false;
    return 'release';
  }
  if (hold && canGrab(p)) {
    const x = p.x-lamp.x, y = p.y-lamp.y;
    const cross = x*p.vy-y*p.vx;
    p.attached = { radius: Math.hypot(x,y), angle: Math.atan2(y,x),
      direction: Math.sign(cross) || -1 };
    return 'grab';
  }
  if (p.attached) {
    const arc = p.attached;
    p.speed *= Math.exp(-.03*dt);
    arc.angle += arc.direction*p.speed/arc.radius*dt;
    p.x = lamp.x+Math.cos(arc.angle)*arc.radius;
    p.y = lamp.y+Math.sin(arc.angle)*arc.radius;
    p.heading = arc.angle + arc.direction*Math.PI/2;
    p.slip *= Math.exp(-8*dt);
    return;
  }
  const dx = (target?.x ?? p.x)-p.x;
  const dy = (target?.y ?? p.y+100)-p.y;
  if (Math.hypot(dx,dy) > 14) {
    const turn = angleDistance(Math.atan2(dy,dx),p.heading);
    p.heading += clamp(turn,-4.8*dt,4.8*dt);
  }
  const travel = Math.atan2(p.vy,p.vx);
  const mismatch = angleDistance(p.heading,travel);
  p.slip = Math.sin(mismatch);
  const traction = 6.1-p.speed*.031;
  const direction = travel+clamp(mismatch,-traction*dt,traction*dt);
  const slope = p.y < 724 && direction > 0 && direction < Math.PI ? 7 : 0;
  let speed = p.speed+(18+slope-.165*p.speed-Math.abs(p.slip)*p.speed*.27)*dt;
  speed = clamp(speed,24,125);
  let vx = Math.cos(direction)*speed;
  let vy = Math.sin(direction)*speed;
  let collision = false;
  if (onStreet(p.x,p.y+vy*dt)) p.y += vy*dt;
  else {
    collision ||= Math.abs(vy) > 23;
    vy *= -.25;
    vx *= .76;
  }
  if (onStreet(p.x+vx*dt,p.y)) p.x += vx*dt;
  else {
    collision ||= Math.abs(vx) > 23;
    vx *= -.25;
    vy *= .76;
  }
  const distance = Math.hypot(p.x-lamp.x,p.y-lamp.y);
  if (distance < 12 && !p.hitLamp && distance > .001) {
    const nx = (p.x-lamp.x)/distance;
    const ny = (p.y-lamp.y)/distance;
    const inward = Math.min(0,nx*vx+ny*vy);
    p.x = lamp.x+nx*12;
    p.y = lamp.y+ny*12;
    vx = (vx-inward*nx*1.35)*.6;
    vy = (vy-inward*ny*1.35)*.6;
    p.hitLamp = true;
    collision = true;
  }
  if (distance > 16) p.hitLamp = false;
  p.vx = vx;
  p.vy = vy;
  p.speed = Math.hypot(vx,vy);
  return collision ? 'bump' : undefined;
}
