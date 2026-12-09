import assert from 'node:assert/strict';
import {makeRider,skate,STEP,canGrab} from '../skate.js';
import {route,canOccupy,advanceProgress,makeProgress} from '../routes.js';
const road=id=>route.roads.find(r=>r.id===id).points;
const serpent=road('serpentine').slice(1);
const finish=road('finish');
const runs={
  shortcut:[...serpent,...road('shortcut'),...finish],
  quarter:[...serpent,...road('old-town-top'),...road('old-town-east'),...road('old-town-bottom'),...finish],
  parkWest:[...road('park-west'),...road('shortcut'),...finish],
  parkEast:[...serpent.filter(p=>p.y<=330 && p.x<=755),...road('park-east'),...road('shortcut'),...finish],
  coast:[...serpent,...road('square-entry'),{x:790,y:1460},{x:875,y:1485},
    ...road('square-exit'),...road('coast'),{x:1250,y:2420}],
  west:[...serpent,...road('west-quarter'),...finish.filter(p=>p.y>=2170)],
};
function ride(points, fps=120, holdSteps=0) {
  const p=makeRider(), progress=makeProgress();
  let i=0,max=0,bumps=0,grabs=0,t100=null,done=false,t=0,hold=false,until=0;
  const lamps=new Set();
  for(let frame=1;frame<=120*fps && !done;frame++){
    while(t<Math.floor(frame*120/fps) && !done){
      while(i+1<points.length && Math.hypot(p.x-points[i].x,p.y-points[i].y)<48)i++;
      const prev={x:p.x,y:p.y};
      if (holdSteps && !hold) {
        const candidate=canGrab(p);
        if (candidate && !lamps.has(candidate)) {
          hold=true;
          until=t+holdSteps;
          lamps.add(candidate);
        }
      }
      if (t>=until) hold=false;
      const e=skate(p,points[i],hold,STEP,t%72===0);
      if(!canOccupy(p.x,p.y))throw Error('Rider outside road');
      done=advanceProgress(progress,prev,p);
      max=Math.max(max,p.speed);
      if(t100===null && p.speed>=100)t100=+(t*STEP).toFixed(2);
      bumps+=Number(e==='bump');grabs+=Number(e==='grab');
      t++;
    }
  }
  return {done,time:+(t*STEP).toFixed(2),max:+max.toFixed(1),t100,bumps,grabs,
    gates:progress.branches, x:p.x,y:p.y,speed:p.speed,heading:p.heading};
}

for (const [id,points] of Object.entries(runs)) {
  const run=ride(points);
  // The west fork needs a wider arc before aiming for the next waypoint.
  const holds=ride(points,120,id==='west' ? 32 : 24);
  console.log(id,run.done ? run.time : 'DNF',run.max,run.t100,run.bumps,run.grabs,
    'gates',run.gates,'with holds',holds.done ? holds.time : 'DNF',holds.bumps,holds.grabs);
  if (!process.argv.includes('--baseline')) {
    assert.ok(run.done,id);
    assert.ok(holds.done && holds.grabs>=2,id);
    if (id!=='west') {
      const expected=id==='quarter' ? [3,0,0] : id==='coast' ? [0,0,3] : [0,2,0];
      assert.deepEqual(run.gates,expected,id);
      assert.deepEqual(holds.gates,expected,id);
    }
  }
}
if (process.argv.includes('--baseline')) process.exit(0);

const reference=ride(runs.quarter,120,24);
for (const fps of [30,60,144]) assert.deepEqual(ride(runs.quarter,fps,24),reference);
console.log('Fixed-step results identical at 30/60/120/144 FPS');

function approach(lamp, angle, radius, speed, obliquity=0) {
  const p=makeRider();
  const heading=angle+lamp.directions[0]*Math.PI/2+obliquity;
  return Object.assign(p,{x:lamp.x+radius*Math.cos(angle),y:lamp.y+radius*Math.sin(angle),
    speed,heading,desiredHeading:heading,vx:speed*Math.cos(heading),vy:speed*Math.sin(heading)});
}

const getLamp=id=>route.lamps.find(l=>l.id===id);
const orbitLamp=getLamp('east-bottom');
const orbitRadius=(orbitLamp.reach+orbitLamp.minRadius)/2;
const turnBetween=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));

for (const speed of [30,165]) {
  const p=approach(orbitLamp,0,orbitRadius,speed,.65);
  const before={...p};
  assert.equal(skate(p,null,true),'grab');
  assert.equal(p.events.grab,orbitLamp);
  for (const key of ['x','y','heading','speed','vx','vy']) assert.equal(p[key],before[key],key);
  let angleJump=0, speedJump=0;
  for(let i=0;i<15;i++){
    const heading=p.heading, oldSpeed=p.speed;
    skate(p,null,true);
    assert.ok(p.attached);
    assert.equal(p.events.grab,null);
    angleJump=Math.max(angleJump,Math.abs(turnBetween(p.heading,heading)));
    speedJump=Math.max(speedJump,Math.abs(oldSpeed-p.speed));
  }
  assert.ok(angleJump<.06 && speedJump<speed*.09,`capture step ${angleJump}, ${speedJump} at ${speed}`);
  assert.equal(p.attached.capture,0);
  console.log('Oblique capture',speed,'max step',+(angleJump*180/Math.PI).toFixed(2),'deg',
    +speedJump.toFixed(2),'speed units');
}

for (const steps of [2,100,240]) {
  const p=approach(orbitLamp,0,orbitRadius,165);
  assert.equal(skate(p,null,true),'grab');
  const initialAngle=p.attached.angle;
  for(let i=0;i<steps;i++){
    skate(p,null,true);
    assert.equal(p.attached?.lamp,orbitLamp);
    assert.ok(Math.abs(Math.hypot(p.x-orbitLamp.x,p.y-orbitLamp.y)-orbitRadius)<1e-8);
    assert.ok(Math.abs(p.arcLoad-p.attached.tangentSpeed**2/orbitRadius)<1e-8);
  }
  if (steps===240) assert.ok(Math.abs(p.attached.angle-initialAngle)>=2*Math.PI);
  const {angle,tangentSpeed}=p.attached;
  const heading=p.heading;
  assert.equal(skate(p,null,false),'release');
  assert.deepEqual(p.events.release,{lamp:orbitLamp,radius:orbitRadius,reason:'input'});
  assert.equal(p.angularVelocity,0);
  assert.equal(p.sinceRelease,0);
  assert.equal(p.arcLoad,0);
  assert.equal(p.speed,tangentSpeed);
  assert.ok(Math.abs(turnBetween(p.travel,angle+Math.PI/2))<1e-8);
  assert.equal(canGrab(p),null);
  skate(p,null,true);
  assert.equal(p.events.release,null);
  assert.ok(Math.abs(turnBetween(p.heading,heading))<1e-8);
}
console.log('Early and late tangent releases, full orbit, and no immediate re-grab');

const serpentine=getLamp('serpentine');
const p=approach(serpentine,0,(serpentine.reach+serpentine.minRadius)/2,165);
assert.equal(skate(p,null,true),'grab');
let collision;
for(let i=0;i<200 && p.attached;i++) collision=skate(p,null,true);
assert.equal(collision,'bump');
assert.equal(p.events.release?.reason,'collision');
assert.equal(p.events.release?.lamp,serpentine);
assert.ok(p.events.collision && p.lastNormal && canOccupy(p.x,p.y));
assert.equal(p.sinceImpact,0);
assert.equal(p.sinceRelease,0);
assert.equal(p.angularVelocity,0);
assert.ok(p.impactLoss>=0 && p.impact>0);
skate(p,null,true);
assert.equal(p.events.release,null);
assert.equal(p.events.collision,false);

const second=approach(orbitLamp,0,orbitRadius,165);
second.blockedLamp=serpentine;
assert.equal(canGrab(second),orbitLamp);
assert.equal(skate(second,null,true),'grab');

const rolling=makeRider();
for(let i=0;i<10;i++){
  skate(rolling,null,false,STEP,i===0);
  assert.equal(rolling.events.push,i===0);
  assert.equal(rolling.pushPhase,i===9 ? 'contact' : 'prepare');
  for(const key of ['forwardAcceleration','lateralAcceleration','travel','normalizedSpeed','slip'])
    assert.ok(Number.isFinite(rolling[key]),key);
  assert.ok(Math.abs(Math.hypot(rolling.forward,rolling.lateral)-rolling.speed)<1e-8);
}
console.log('Impact release emits two events once, other lamp remains available, push telemetry coherent');
