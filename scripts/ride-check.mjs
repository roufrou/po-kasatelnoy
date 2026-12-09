import {makeRider,skate,STEP} from '../skate.js';
import {route,canOccupy,advanceProgress,makeProgress} from '../routes.js';
const road=id=>route.roads.find(r=>r.id===id).points;
const serpent=road('serpentine').slice(1);
const finish=road('finish');
const runs={
  shortcut:[...serpent,...road('shortcut'),...finish],
  quarter:[...serpent,...road('old-town-top'),...road('old-town-east'),...road('old-town-bottom'),...finish],
  parkWest:[...road('park-west'),...road('shortcut'),...finish],
  parkEast:[...serpent.filter(p=>p.y<=330 && p.x<=755),...road('park-east'),...road('shortcut'),...finish],
  west:[...serpent,...road('west-quarter'),...finish.filter(p=>p.y>=2170)],
};
for(const [id,points] of Object.entries(runs)){
  const p=makeRider(), progress=makeProgress();
  let i=0,max=0,bumps=0,grabs=0,t100=null,done=false,t=0;
  for(;t<120*120 && !done;t++){
    while(i+1<points.length && Math.hypot(p.x-points[i].x,p.y-points[i].y)<48)i++;
    const prev={x:p.x,y:p.y};
    const e=skate(p,points[i],false,STEP,t%72===0);
    if(!canOccupy(p.x,p.y))throw Error('outside '+id);
    done=advanceProgress(progress,prev,p);
    max=Math.max(max,p.speed);
    if(t100===null && p.speed>=100)t100=+(t*STEP).toFixed(2);
    bumps+=Number(e==='bump');grabs+=Number(e==='grab');
  }
  console.log(id,done?(t*STEP).toFixed(2):'DNF',max.toFixed(1),t100,bumps,grabs);
}
