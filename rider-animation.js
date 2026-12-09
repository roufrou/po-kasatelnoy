import {projectedGroundY} from './routes.js';
import {PUSH, STEP} from './skate.js';

export const clamp = (x, a=0, b=1) => Math.max(a,Math.min(b,x));
export const mix = (a,b,t) => a+(b-a)*t;
export function ease(x) {
  const t=clamp(x);
  return t*t*(3-2*t);
}
export const angleDelta = (a,b) => Math.atan2(Math.sin(a-b),Math.cos(a-b));

export const deck = {halfLength:27,halfWidth:8,height:4};
const roadSide=13;
const plantSide=17;
const ankleHeight=3;
const deckFeet=[[-11.5,0,deck.height],[11.5,0,deck.height]];

export function makeRiderAnimation(p) {
  return {
    bend:0, lean:0, pitch:0, twist:0, roll:0, rough:0, air:0, skid:0,
    wheel:0, distance:0, handSide:1, lamp:null, releaseX:0, releaseY:0, gripWeight:0, releaseWeight:0,
    plantX:p.x, plantY:p.y, plantedAtContact:false
  };
}

// The animation observes the fixed simulation tick. The rider is read-only.
export function updateRiderAnimation(a,p,dt=STEP,skew=0) {
  const speed=clamp(p.normalizedSpeed);
  const weight=-Math.expm1(-14*dt);
  const steer=clamp(p.angularVelocity*.16+p.lateralAcceleration*.002,-1,1)*speed;
  const skid=clamp(p.slip,-1,1);
  a.bend=mix(a.bend,ease(speed),weight);
  a.lean=mix(a.lean,clamp(steer*.38-skid*.22,-.55,.55),weight);
  a.pitch=mix(a.pitch,clamp(p.forwardAcceleration*.003,-.22,.26),weight);
  a.twist=mix(a.twist,clamp(steer*.37-skid*.18,-.43,.43),weight);
  a.roll=mix(a.roll,clamp(steer*.21-skid*.14,-.21,.21),weight);
  a.skid=mix(a.skid,skid,weight);
  a.rough=mix(a.rough,p.surface==='sand' ? 1 : p.surface==='stone' ? .44 : .13,weight);
  a.air=mix(a.air,speed,weight);
  a.distance=(a.distance+p.speed*dt)%628.3185307179587;
  a.wheel=(a.wheel+p.speed*dt/3.5)%(2*Math.PI);
  if (p.events.push) a.plantedAtContact=false;
  if (p.pushPhase==='contact' && !a.plantedAtContact) {
    // Position the plant slightly forward of the board and beside the support foot.
    const forward=-3;
    const side=plantSide;
    a.plantedAtContact=true;
    a.plantX=p.x+Math.cos(p.heading)*forward-Math.sin(p.heading)*side;
    a.plantY=p.y+Math.sin(p.heading)*forward+Math.cos(p.heading)*side;
  }
  if (p.events.grab) {
    a.lamp=p.events.grab;
    const dy=projectedGroundY(a.lamp.x,a.lamp.y)-projectedGroundY(p.x,p.y);
    a.handSide=Math.sign(a.lamp.x-p.x+skew*dy) || 1;
  }
  if (p.events.release) {
    if (a.lamp) {
      const dy=projectedGroundY(a.lamp.x,a.lamp.y)-projectedGroundY(p.x,p.y);
      a.releaseX=a.lamp.x-p.x+skew*dy;
      a.releaseY=dy;
    }
    a.releaseWeight=a.gripWeight;
    a.lamp=null;
  }
  a.gripWeight=p.attached ? ease(1-p.attached.capture/.12) : 0;
}

// Fixed segment lengths. Limits are expressed as the angle inside the joint.
export function solveLimb(start,target,upper,lower,side,minAngle,maxAngle) {
  const dx=target[0]-start[0], dy=target[1]-start[1];
  const length=Math.hypot(dx,dy);
  const ux=length>1e-6 ? dx/length : 0;
  const uy=length>1e-6 ? dy/length : 1;
  const at=angle=>Math.sqrt(upper*upper+lower*lower-2*upper*lower*Math.cos(angle));
  const reach=clamp(length,at(minAngle),at(maxAngle));
  const along=(upper*upper-lower*lower+reach*reach)/(2*reach);
  const bend=Math.sqrt(Math.max(0,upper*upper-along*along))*side;
  return {start,joint:[start[0]+ux*along-uy*bend,start[1]+uy*along+ux*bend],
    end:[start[0]+ux*reach,start[1]+uy*reach], reachable:Math.abs(length-reach)<.01};
}

// Hands in shoulder-local coordinates, in drawing units. The leading arm
// stays closer to the ribs until it is needed for balance.
const stanceHands={
  cruise:[[-3,26],[7,24]],
  descent:[[-8,23],[13,19]],
  carve:[[-15,17],[17,13]],
  slide:[[-21,11],[20,8]]
};

// Board space uses along-deck, across-deck and height coordinates.
function footPose(a,p,side,push,stride) {
  const [along,across,z]=deckFeet[side>0 ? 1 : 0];
  if (push===null || side>0)
    return {point:[along,across,z],yaw:Math.PI/2-stride*1.04,planted:false};

  const hx=Math.cos(p.heading), hy=Math.sin(p.heading);
  const dx=a.plantX-p.x, dy=a.plantY-p.y;
  const preparing=push<PUSH.contact;
  const rawAlong=preparing ? -3 : dx*hx+dy*hy;
  const rawAcross=preparing ? plantSide : -dx*hy+dy*hx;
  const lift=ease((-rawAlong-14)/13)+ease((roadSide-rawAcross)/6);
  const road=[clamp(rawAlong,-22,13),clamp(rawAcross,roadSide,22),clamp(lift)*8];
  if (push<PUSH.contact) {
    const phase=push/PUSH.contact;
    const travel=ease((phase-.12)/.64);
    const height=mix(z,11,ease(phase/.25))*(1-ease((phase-.77)/.23))+road[2]*ease((phase-.77)/.23);
    return {point:[mix(along,road[0],travel),mix(across,road[1],travel),height],
      yaw:Math.PI/2*(1-travel),planted:false};
  }
  if (push<PUSH.release)
    return {point:road,yaw:0,planted:road[2]<.01 && rawAcross>=roadSide && rawAcross<=22 && rawAlong>=-22 && rawAlong<=13};

  const phase=(push-PUSH.release)/(PUSH.duration-PUSH.release);
  const travel=ease((phase-.19)/.61);
  const elevation=mix(road[2],12,ease(phase/.24));
  return {point:[mix(road[0],along,travel),mix(road[1],across,travel),
    mix(elevation,z,ease((phase-.78)/.22))],yaw:Math.PI/2*travel,planted:false};
}

function legInBoardSpace(socket,ankle,yaw) {
  const length=21.5;
  const delta=ankle.map((v,i)=>v-socket[i]);
  const distance=Math.hypot(...delta);
  const axis=delta.map(v=>v/distance);
  const reach=Math.min(distance,2*length-.05);
  const end=axis.map((v,i)=>socket[i]+v*reach);
  const toe=[Math.cos(yaw),Math.sin(yaw),0];
  const dot=axis.reduce((sum,v,i)=>sum+v*toe[i],0);
  const bend=toe.map((v,i)=>v-dot*axis[i]);
  const amplitude=Math.sqrt(length**2-(reach/2)**2)/Math.hypot(...bend);
  const joint=end.map((v,i)=>(v+socket[i])/2+bend[i]*amplitude);
  return {start:socket,joint,end,reachable:distance<=reach+.01};
}

export function riderSkeleton(a,p,skew,finishTime=null,record=false,rolling=true) {
  const ground=projectedGroundY(p.x,p.y);
  const hx=Math.cos(p.heading), hy=Math.sin(p.heading);
  const dy=(projectedGroundY(p.x+12*hx,p.y+12*hy)-projectedGroundY(p.x-12*hx,p.y-12*hy))/24;
  const angle=Math.atan2(dy,hx+skew*dy);
  const dx=Math.cos(angle), forwardY=Math.sin(angle);
  const boardAngle=angle-Math.PI/2;
  const sideDepth=(projectedGroundY(p.x-12*hy,p.y+12*hx)-projectedGroundY(p.x+12*hy,p.y-12*hx))/24;
  const boardBasis=[-hy+skew*sideDepth,sideDepth-Math.sin(a.roll),-(hx+skew*dy),-dy];
  const standing=finishTime===null ? 0 : ease(finishTime/.48);
  const pickup=finishTime===null ? 0 : ease((finishTime-.28)/.57);
  const push=finishTime===null ? p.pushTime : null;
  const preparation=push===null ? 0 : ease(push/PUSH.contact);
  const returning=push===null ? 0 : ease((push-PUSH.release)/(PUSH.duration-PUSH.release));
  const stride=preparation*(1-returning);
  const stanceLift=5*(1-stride)*(1-standing);
  const release=a.releaseWeight*(1-ease(p.sinceRelease/.27));
  const impact=p.impact*ease(p.sinceImpact/.042)*(1-ease((p.sinceImpact-.042)/.42));
  const grip=a.gripWeight;
  const load=grip*clamp(p.arcLoad/460);
  const bump=rolling ? Math.sin(a.distance*1.13)*a.rough*a.air : 0;
  const roll=rolling ? a.roll : 0;
  const hip=[(dx*(2+stride*4)+impact*3)*(1-standing),-27+4*a.bend+3*stride+3*impact+bump-stanceLift];
  const lean=clamp(a.lean+a.pitch*dx+a.handSide*load*.24+impact*.31,-.61,.61)*(1-standing);
  const toward=p.attached ? p.attached.lamp.x-p.x+skew*(projectedGroundY(p.attached.lamp.x,p.attached.lamp.y)-ground) : 0;
  const reachShift=clamp(toward/36,-1,1)*load;
  const chest=[hip[0]+Math.sin(lean)*18+reachShift*6+dx*(2+3*a.bend),
    hip[1]-Math.cos(lean)*20+2*a.bend];
  const shoulders=a.twist*(1-standing);
  const neck=[chest[0]+dx,chest[1]-5];
  const head=[neck[0]+dx*(2+2*shoulders),neck[1]-4];
  const gripY=p.attached ? projectedGroundY(p.attached.lamp.x,p.attached.lamp.y)-ground : a.releaseY;
  const gripX=p.attached ? p.attached.lamp.x-p.x+skew*gripY : a.releaseX;
  const contact=[gripX-a.handSide*3,gripY-34];
  const legs=[], arms=[];
  for (const side of [-1,1]) {
    const pose=footPose(a,p,side,push,stride);
    const deckHeight=pose.point[2];
    if (side>0 || push===null) pose.point[2]+=pose.point[1]*Math.sin(roll);
    const project=([along,across,z])=>{
      const x=p.x+hx*along-hy*across, y=p.y+hy*along+hx*across;
      const depth=projectedGroundY(x,y)-ground;
      return [x-p.x+skew*depth,depth-z];
    };
    const foot=pose.point;
    const hipLocal=[side*6+stride*4,-3-stride*2,28-3*a.bend-3*impact+stanceLift];
    if (standing>0) {
      foot[0]*=1-standing*.55;
      foot[2]*=1-standing;
    }
    const ankle=[foot[0],foot[1],foot[2]+ankleHeight];
    const leg=legInBoardSpace(hipLocal,ankle,pose.yaw);
    const sole=[leg.end[0],leg.end[1],leg.end[2]-ankleHeight];
    const shoeToe=project([sole[0]+Math.cos(pose.yaw),sole[1]+Math.sin(pose.yaw),sole[2]]);
    const shoe=project(sole);
    legs.push({start:project(leg.start),joint:project(leg.joint),end:project(leg.end),
      local:leg,foot:shoe,point:pose.point,yaw:pose.yaw,reachable:leg.reachable,
      shoeAngle:Math.atan2(shoeToe[1]-shoe[1],shoeToe[0]-shoe[0]),
      depth:shoe[1]+sole[2],side,planted:pose.planted && leg.reachable && deckHeight===0});

    const shoulder=[chest[0]+side*7*Math.cos(shoulders),chest[1]+5+side*(forwardY*2+shoulders*7)];
    const index=side<0 ? 0 : 1;
    const hand=stanceHands.cruise[index].map((value,axis)=>{
      let offset=mix(value,stanceHands.descent[index][axis],a.bend);
      offset=mix(offset,stanceHands.carve[index][axis],clamp(Math.abs(a.lean)*2));
      return mix(offset,stanceHands.slide[index][axis],Math.abs(a.skid));
    });
    const target=[shoulder[0]+hand[0]+side*(impact*8+load*8)+dx*stride*side*4,
      shoulder[1]+hand[1]+side*stride*4-impact*13-load*6];
    if (side===a.handSide && finishTime===null) {
      const reach=p.attached ? grip : release;
      target[0]=mix(target[0],contact[0]+(p.attached ? 0 : dx*12*ease(p.sinceRelease/.15)),reach);
      target[1]=mix(target[1],contact[1],reach);
    }
    if (finishTime!==null) {
      if (side>0) {
        target[0]=mix(target[0],-pickup,ease((finishTime-.1)/.31));
        target[1]=mix(target[1],-20*pickup,ease((finishTime-.1)/.31));
      } else if (record) target[1]-=36*ease((finishTime-.73)/.34);
    }
    arms.push({...solveLimb(shoulder,target,14,14,-side,.5,3.05),side});
  }
  // Depth order uses ground projection, while bend signs remain fixed across views.
  const near=forwardY<0 ? -1 : 1;
  return {hip,chest,neck,head,legs,arms,near,contact,grip,release,impact,stride,
    dx,lean,roll,boardAngle,boardBasis,pickup,standing};
}
