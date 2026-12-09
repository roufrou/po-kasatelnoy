import assert from 'node:assert/strict';
import {makeRider,skate,STEP} from '../skate.js';
import {route} from '../routes.js';
import {deck,makeRiderAnimation,updateRiderAnimation,riderSkeleton} from '../rider-animation.js';

const skew=.23;
const length=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
function checkSkeleton(s) {
  for (const [limbs,size] of [[s.arms,14],[s.legs,21.5]]) {
    for (const limb of limbs) {
      const {start,joint,end}=limb.local ?? limb;
      assert.ok(Math.abs(length(start,joint)-size)<1e-8);
      assert.ok(Math.abs(length(joint,end)-size)<1e-8);
    }
  }
  assert.ok(Math.abs(s.roll)<=.21);
  assert.ok(Math.abs(s.lean)<=.61);
}

const rider=makeRider();
const resetPose=makeRiderAnimation(rider);
for(let reset=0;reset<10;reset++){
  const p=makeRider();
  const a=makeRiderAnimation(p);
  assert.deepEqual(a,resetPose);
  for(let i=0;i<240;i++){
    const radians=i*Math.PI/120;
    skate(p,{x:p.x+Math.cos(radians)*100,y:p.y+Math.sin(radians)*100},false,STEP,i%72===0);
    const frozen=structuredClone(p);
    updateRiderAnimation(a,p,STEP,skew);
    checkSkeleton(riderSkeleton(a,p,skew));
    assert.deepEqual(p,frozen);
  }
}

for (const speed of [0,59,190]) {
  for(let i=0;i<72;i++){
    const p=makeRider();
    Object.assign(p,{heading:i*Math.PI/36,speed,normalizedSpeed:speed/190,
      slip:Math.sin(i),angularVelocity:i%2 ? 6 : -6,surface:i%2 ? 'sand' : 'stone'});
    const a=makeRiderAnimation(p);
    for(let tick=0;tick<120;tick++) updateRiderAnimation(a,p,STEP,skew);
    const s=riderSkeleton(a,p,skew);
    checkSkeleton(s);
    assert.ok(s.legs.every(l=>l.yaw===Math.PI/2 && l.point[2]===deck.height));
    assert.ok(s.legs.every(l=>l.reachable),JSON.stringify({speed,i,legs:s.legs}));
  }
}

const push=makeRider();
const a=makeRiderAnimation(push);
let planted=0;
let anchor;
for(let i=0;i<70;i++){
  skate(push,null,false,STEP,i===0);
  updateRiderAnimation(a,push,STEP,skew);
  const s=riderSkeleton(a,push,skew);
  checkSkeleton(s);
  assert.ok(s.legs[1].reachable,'support foot must stay on deck');
  if(s.legs[0].planted){
    planted++;
    assert.ok(s.legs[0].point[1]>deck.halfWidth+4);
    assert.equal(s.legs[0].point[2],0);
    const x=s.legs[0].foot[0]-skew*s.legs[0].foot[1]+push.x;
    anchor??=x;
    assert.ok(Math.abs(x-anchor)<1e-8);
  }
}
assert.ok(planted>5);
for (const id of ['east-bottom','serpentine']) {
  const lamp=route.lamps.find(l=>l.id===id);
  const r=(lamp.minRadius+lamp.reach)/2;
  const p=Object.assign(makeRider(),{x:lamp.x+r,y:lamp.y,vx:0,vy:165,speed:165,
    heading:Math.PI/2,desiredHeading:Math.PI/2,normalizedSpeed:165/190});
  const a=makeRiderAnimation(p);
  let release;
  let peak=0;
  for(let i=0;i<250;i++){
    skate(p,null,i<240,STEP);
    updateRiderAnimation(a,p,STEP,skew);
    const s=riderSkeleton(a,p,skew);
    checkSkeleton(s);
    assert.ok(s.legs.every(l=>l.reachable));
    peak=Math.max(peak,s.grip);
    if(p.events.release) {
      release=p.events.release.reason;
      assert.equal(a.lamp,null);
      assert.equal(s.grip,0);
      assert.equal(s.release,1);
      if(release==='collision') {
        skate(p,null,true,STEP);
        updateRiderAnimation(a,p,STEP,skew);
        assert.ok(riderSkeleton(a,p,skew).impact>0);
      }
      break;
    }
  }
  assert.equal(peak,1);
  assert.equal(release,id==='serpentine' ? 'collision' : 'input');
}
console.log('Fixed IK segments and board contacts, world-space plant, release/impact, read-only physics, ten resets');
