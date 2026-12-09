import {projectedGroundY} from './routes.js';
import {PUSH, STEP} from './skate.js';

export const clamp = (x, a=0, b=1) => Math.max(a,Math.min(b,x));
export const mix = (a,b,t) => a+(b-a)*t;
export function ease(x) {
  const t=clamp(x);
  return t*t*(3-2*t);
}
export const angleDelta = (a,b) => Math.atan2(Math.sin(a-b),Math.cos(a-b));

export function makeRiderAnimation(p) {
  return {
    bend:0, lean:0, pitch:0, twist:0, roll:0, rough:0, air:0, skid:0,
    wheel:0, distance:0, handSide:1, lamp:null, releaseX:0, releaseY:0, gripWeight:0, releaseWeight:0,
    plantX:p.x, plantGround:projectedGroundY(p.x,p.y)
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
  if (p.events.push) {
    // Position the plant slightly forward of the board and beside the support foot.
    const forward=6+Math.min(10,p.speed*.045);
    const side=-12;
    a.plantX=p.x+Math.cos(p.heading)*forward-Math.sin(p.heading)*side;
    const plantY=p.y+Math.sin(p.heading)*forward+Math.cos(p.heading)*side;
    a.plantGround=projectedGroundY(a.plantX,plantY);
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

export function riderSkeleton(a,p,skew,finishTime=null,record=false,rolling=true) {
  const ground=projectedGroundY(p.x,p.y);
  const hx=Math.cos(p.heading), hy=Math.sin(p.heading);
  const dy=(projectedGroundY(p.x+12*hx,p.y+12*hy)-projectedGroundY(p.x-12*hx,p.y-12*hy))/24;
  const angle=Math.atan2(dy,hx+skew*dy);
  const dx=Math.cos(angle), forwardY=Math.sin(angle);
  const boardAngle=angle-Math.PI/2;
  const standing=finishTime===null ? 0 : ease(finishTime/.48);
  const pickup=finishTime===null ? 0 : ease((finishTime-.28)/.57);
  const push=finishTime===null ? p.pushTime : null;
  const preparation=push===null ? 0 : ease(push/PUSH.contact);
  const returning=push===null ? 0 : ease((push-PUSH.release)/(PUSH.duration-PUSH.release));
  const stride=preparation*(1-returning);
  const release=a.releaseWeight*(1-ease(p.sinceRelease/.27));
  const impact=p.impact*ease(p.sinceImpact/.042)*(1-ease((p.sinceImpact-.042)/.42));
  const grip=a.gripWeight;
  const load=grip*clamp(p.arcLoad/460);
  const bump=rolling ? Math.sin(a.distance*1.13)*a.rough*a.air : 0;
  const roll=rolling ? a.roll : 0;
  const hip=[(dx*(2+stride*4)+impact*3)*(1-standing),-27+7*a.bend+3*stride+4*impact+bump];
  hip[1]=Math.min(hip[1],-Math.abs(forwardY)*13*(1-standing)-12);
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
    const along=13*side;
    const across=side*3.8*Math.cos(roll);
    const foot=[mix(dx*along-forwardY*across,side*8.6,standing),
      mix(forwardY*along+dx*across+side*2*Math.sin(roll)-1,side*1.8,standing)];
    let planted=false;
    if (side<0 && push!==null) {
      const plantY=a.plantGround-ground;
      foot[0]=mix(foot[0],a.plantX-p.x+skew*plantY,stride);
      foot[1]=mix(foot[1],plantY,stride);
      if (p.pushPhase==='prepare') foot[1]-=4*Math.sin(Math.PI*push/PUSH.contact);
      if (p.pushPhase==='recover') foot[1]-=7*Math.sin(Math.PI*returning);
      planted=p.pushPhase==='contact';
    }
    // Hip sockets follow the deck axis, keeping each hip above its own boot
    // even when the deck turns through a half circle.
    const socket=[hip[0]+side*mix(dx*6-forwardY*2.8,5,standing),
      hip[1]+side*forwardY*5*(1-standing)];
    if (side<0 && push!==null) {
      const excess=Math.hypot(foot[0]-socket[0],foot[1]-3-socket[1])-32;
      // Lift an exhausted stroke before the IK clamp starts dragging the shoe.
      foot[1]-=clamp(excess*.75,0,8)*stride;
      planted=planted && excess<=0;
    }
    // Solve the bend in the plane facing the toes. Foreshorten its
    // displacement in the image when the toes point into the scene.
    const leg=solveLimb(socket,[foot[0],foot[1]-3],17.5,17.5,1,.30,3.09);
    const midX=(socket[0]+leg.end[0])/2, midY=(socket[1]+leg.end[1])/2;
    leg.anatomicalJoint=leg.joint;
    const toe=forwardY*.94-dx*.32;
    leg.joint=[midX+(leg.joint[0]-midX)*toe,
      midY+(leg.joint[1]-midY)*toe-(dx*.94+forwardY*.32)*3];
    legs.push({...leg,side,foot:[leg.end[0],leg.end[1]+3],planted:planted && leg.reachable});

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
    dx,lean,roll,boardAngle,pickup,standing};
}
