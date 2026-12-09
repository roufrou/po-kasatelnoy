const scale = 5;
const point = ([x,y]) => ({x:x*scale,y:y*scale});

function quadratic(start, control, end) {
  return Array.from({length:13}, (_,i) => {
    const t = i/12, u = 1-t;
    return start.map((value,axis) => u*u*value+2*u*t*control[axis]+t*t*end[axis]);
  });
}

function rounded(points,radius=12) {
  return [points[0],...points.slice(1,-1).flatMap((corner,i) => {
    const toward = next => {
      const dx = next[0]-corner[0], dy = next[1]-corner[1];
      const factor = Math.min(.48,radius/Math.hypot(dx,dy));
      return [corner[0]+dx*factor,corner[1]+dy*factor];
    };
    return quadratic(toward(points[i]),corner,toward(points[i+2]));
  }),points.at(-1)];
}

const street = (id, width, points, sidewalk=5.5) => ({
  id,width:width*scale,sidewalk:sidewalk*scale,points:points.map(point),
});

const start = [115,36];
const serpentine = [
  [115,6],...quadratic([115,46],[115,66],[140,66]),
  ...quadratic([175,66],[205,66],[205,96]),
  ...quadratic([205,96],[205,126],[175,126]).slice(1),
  ...quadratic([140,126],[110,126],[110,156]),[110,199],
];
const streets = [
  street('serpentine',28,serpentine),
  street('old-town-top',26,rounded([[110,199],[110,215],[250,215],[250,231]])),
  street('old-town-east',26,[[250,224],[250,312]]),
  street('old-town-bottom',26,rounded([[250,308],[250,325],[110,325],[110,341]])),
  street('finish',26,rounded([[110,333],[110,449],[250,449],[250,489]],16)),
];
const sideStreets = [
  street('shortcut',22,[[110,212],[110,331]]),
  street('square-entry',23,rounded([[110,215],[132,237],[148,258],[160,293]],8)),
  street('square-exit',22,rounded([[174,297],[220,299],[250,325]],8)),
  street('square-north',18,[[180,215],[180,240]],4),
  street('square-south',18,[[180,325],[180,297]],4),
  street('square-west',18,[[110,269],[150,269]],4),
  street('square-east',18,[[250,269],[210,269]],4),
  street('coast',26,[[250,310],...quadratic([250,325],[223,377],[237,425]),
    ...quadratic([237,425],[250,441],[250,459]).slice(1)]),
];
const parkRoads = [
  {...street('park-west',17,rounded([[115,45],[81,45],[64,72],[56,105],
    [69,139],[95,165],[110,179]],14),3.5),district:'park'},
  {...street('park-east',26,rounded([[151,66],[170,27],[201,19],[235,22],
    [271,49],[281,102],[253,150],[220,169],[149,170],[126,180],[110,196]],21)),district:'park'},
];

const westRoads = [
  {...street('west-quarter',21,rounded([[110,192],[74,192],[43,216],[43,258],
    [65,280],[67,344],[48,368],[30,385],[30,416],[53,434],[110,434]],14),4),district:'west'},
  {...street('west-market-link',18,[[43,235],[110,235]],3.5),district:'west'},
  {...street('west-square-link',18,[[66,325],[110,325]],3.5),district:'west'},
];
const roads = [...streets,...sideStreets,...parkRoads,...westRoads];
const ellipse = (x,y,rx,ry) => ({...point([x,y]),rx:rx*scale,ry:ry*scale});
const squares = [ellipse(181,269,51,39),ellipse(62,350,18,18)];
const planters = [{...ellipse(180,269,19,19),size:30,variant:1,fountain:true,circular:true},
  {...ellipse(52,350,3.8,5),size:25,variant:1}];
const gardenFountain = {...ellipse(235,90,9,7),size:22,variant:1,fountain:true};
const parkPavilion = {...point([232,111]),width:56,depth:39};

const gate = (x,y,dx,dy,halfWidth) => ({...point([x,y]),dx,dy,halfWidth:halfWidth*scale});
const diagonal = Math.SQRT1_2;
const common = [
  gate(110,175,0,1,63),
];
const branches = [
  {id:'quarter',gates:[gate(190,215,1,0,18),gate(250,264,0,1,18),gate(188,325,-1,0,18)]},
  {id:'shortcut',gates:[gate(110,270,0,1,16),gate(110,351,0,1,18)]},
  {id:'coast',gates:[gate(134,240,diagonal,diagonal,22),gate(235,383,0,1,19),gate(248,439,0,1,18)]},
];
const finish = gate(250,475,0,1,18.5);

const lamps = [
  {id:'serpentine',at:[181,96], reach:80, directions:[1], exit:{dx:-1,dy:0}},
  {id:'fork',at:[123,202],directions:[-1,1],exit:branches[0].gates[0]},
  {id:'east-top',at:[237,228],directions:[1],exit:branches[0].gates[1]},
  {id:'east-bottom',at:[237,311],directions:[1],exit:branches[0].gates[2]},
  {id:'west-bottom',at:[123,338],directions:[-1],exit:branches[1].gates[1]},
  {id:'park-west-entry',at:[84,56],reach:61,directions:[-1,1],exits:[[-1,0],[-.55,.835]]},
  {id:'park-west-return',at:[77,130],reach:60,directions:[-1,1],exits:[[.707,.707],[0,1]]},
  {id:'park-east-curve',at:[259,55],reach:77,directions:[-1,1],exits:[[.24,.971],[-.857,-.514]]},
  {id:'park-east-return',at:[250,139],reach:76,directions:[-1,1],exits:[[-.87,.493],[.54,-.84]]},
  {id:'west-market',at:[54,220],reach:70,directions:[-1,1],exits:[[0,1],[1,.12],[-.66,-.75]]},
  {id:'west-alley',at:[54,259],reach:62,directions:[-1,1],exits:[[.66,.75],[0,-1]]},
  {id:'west-plaza',at:[55,339],reach:66,directions:[-1,1],exits:[[-.65,.76],[1,0]]},
  {id:'west-turnout',at:[43,410],reach:65,directions:[-1,1],exits:[[1,0],[0,-1]]},
].map(({at,exit,exits,...lamp}) => ({
  type:'lamp',reach:72,minRadius:28,...point(at),...lamp,
  exits:exits ? exits.map(([x,y]) => {
    const length = Math.hypot(x,y);
    return {dx:x/length,dy:y/length};
  }) : [exit],
}));

const shore = quadratic([285,329],[245,380],[280,492]).map(point);
export function shoreX(y) {
  if (y<shore[0].y) return Infinity;
  for (let i=1;i<shore.length;i++) {
    const a=shore[i-1], b=shore[i];
    if (y<=b.y) return a.x+(b.x-a.x)*(y-a.y)/(b.y-a.y);
  }
  return shore.at(-1).x;
}

const segments = roads.flatMap(({id,district,points,width,sidewalk}) => points.slice(1).map((b,i) => {
  const a = points[i], dx = b.x-a.x, dy = b.y-a.y;
  return {surface:district==="park" ? "sand" : id.startsWith("square-") ? "stone" : "asphalt",a,dx,dy,lengthSquared:dx*dx+dy*dy,radius:width/2+sidewalk};
}));

export function surfaceAt(x,y) {
  const square = squares[0];
  if (Math.hypot((x-square.x)/square.rx,(y-square.y)/square.ry)<=1) return 'stone';
  let nearest = -Infinity, surface = 'asphalt';
  for (const segment of segments) {
    const {a,dx,dy,radius,lengthSquared} = segment;
    const px=x-a.x, py=y-a.y;
    if (Math.abs(px)>Math.abs(dx)+radius || Math.abs(py)>Math.abs(dy)+radius) continue;
    const t=Math.max(0,Math.min(1,(px*dx+py*dy)/lengthSquared));
    const clearance=radius-Math.hypot(px-t*dx,py-t*dy);
    if (clearance>nearest) {nearest=clearance; surface=segment.surface;}
  }
  return surface;
}

export function streetClearance(x,y) {
  let clearance = -Infinity;
  for (const {a,dx,dy,lengthSquared,radius} of segments) {
    const px=x-a.x, py=y-a.y;
    if (Math.abs(px)>Math.abs(dx)+radius+45 || Math.abs(py)>Math.abs(dy)+radius+45) continue;
    const t = Math.max(0,Math.min(1,(px*dx+py*dy)/lengthSquared));
    clearance = Math.max(clearance,radius-Math.hypot(px-t*dx,py-t*dy));
  }
  for (const square of squares) {
    const d = Math.hypot((x-square.x)/square.rx,(y-square.y)/square.ry);
    clearance = Math.max(clearance,(1-d)*Math.min(square.rx,square.ry));
  }
  return clearance;
}

const bounds = {left:-65,top:-140,right:scale*350,bottom:scale*504};
const buildings = [];
function fitsBuilding(x,y,width,depth,gap) {
  const centerX = x+width/2, centerY = y+depth/2;
  const padding = Math.hypot(width,depth)/2+gap;
  const nearRoad = segments.some(({a,dx,dy,lengthSquared,radius}) => {
    const px=centerX-a.x, py=centerY-a.y;
    const t = Math.max(0,Math.min(1,(px*dx+py*dy)/lengthSquared));
    return Math.hypot(px-t*dx,py-t*dy)<radius+padding;
  });
  return !nearRoad && !squares.some(s => Math.abs(centerX-s.x)<s.rx+padding &&
    Math.abs(centerY-s.y)<s.ry+padding) &&
    x+width+28<Math.min(shoreX(y),shoreX(y+depth));
}

for (let row=0,y=scale*126; y<scale*470; y+=126,row++) {
  for (let column=0,x=604; x<scale*340; x+=122,column++) {
    const variant = (row*17+column*31)%11;
    const width = 83+variant*2, depth = 98-variant*2;
    if (!fitsBuilding(x,y,width,depth,12) || (y>scale*325 && x+width/2>scale*245)) continue;
    buildings.push({x,y,width,depth,height:y>scale*325 ? 28+variant*4 : 45+variant*7,variant});
  }
}

const westernFronts = [
  [[6,177],[18,177],[30,177],[42,177],[53,172],[66,172],[78,168]],
  [[4,213],[16,210],[3,228],[15,227],[2,244],[14,244],[1,260],[14,260]],
  [[4,276],[17,273],[30,277],[8,292],[20,293],[32,296],[5,312],[19,310]],
  [[1,331],[14,329],[26,333],[0,347],[13,346],[1,361],[14,360]],
  [[-5,385],[4,388],[-8,402],[3,405],[-4,420],[4,438],[17,440],[32,449],[47,456],[62,458],[76,459]],
];
const widths = [49,38,53,49,44,55];
const westHeights = [47,70,69,55,94,42];
for (const [row,front] of westernFronts.entries()) {
  for (const [i,at] of front.entries()) {
    const {x,y} = point(at);
    const kind = row<2 && i%4===0 ? 3 : (row*3+i)%6;
    const width = widths[kind], depth = 44+(i%3)*7;
    const overlap = buildings.some(b => x<b.x+b.width+5 && x+width+5>b.x &&
      y<b.y+b.depth+5 && y+depth+5>b.y);
    if (!overlap && fitsBuilding(x,y,width,depth,2)) {
      buildings.push({x,y,width,depth,height:westHeights[kind]+i%3*3,variant:kind,district:'west'});
    }
  }
}

const westernInfill = [
  [370,1067,30,31,37,5],[410,1056,31,34,40,0],
  [352,1260,43,45,46,3],[402,1258,47,51,58,2],[384,1314,39,49,49,1],
  [420,1370,35,43,60,4],[419,1424,36,47,48,1],[419,1478,41,43,42,5],
];
for (const [x,y,width,depth,height,variant] of westernInfill) {
  buildings.push({x,y,width,depth,height,variant,district:'west'});
}

const objects = [
  {type:'ellipse',...gardenFountain},
  {type:'box',...parkPavilion},
  {type:'ellipse',...ellipse(38,344,2,2)},
];
const parkTrees = [
  [16,54,34,'pine'],[27,58,27,'pine'],[19,70,29,'olive'],[36,102,31,'pine'],
  [30,107,25,'cypress'],[31,125,26,'olive'],[17,139,28,'pine'],[40,153,26,'cypress'],
  [89,84,29,'olive'],[82,99,29,'pine'],[91,112,23,'olive'],
  [218,70,32,'pine'],[229,60,31,'cypress'],[240,57,29,'cypress'],[242,107,29,'olive'],
  [218,111,30,'pine'],[226,126,26,'olive'],[259,88,25,'cypress'],
  [301,53,35,'pine'],[302,79,31,'olive'],[307,92,32,'pine'],[298,117,28,'cypress'],
  [280,154,31,'pine'],[287,164,29,'olive'],[214,139,26,'cypress'],
].map(([x,y,size,kind]) => ({...point([x,y]),size,kind}))
  .filter(p => streetClearance(p.x,p.y)<-12);
const parkFlowerbeds = [[27,91],[39,137],[86,109],[223,78],[247,85],[245,121],[296,103]]
  .map(([x,y]) => ellipse(x,y,5,2.4)).filter(p => streetClearance(p.x,p.y)<-22);
const parkBenches = [[46,90],[80,118],[216,86],[235,103],[249,66],[291,96]]
  .map(point).filter(p => streetClearance(p.x+15,p.y)<-18);

export const route = {
  start:{...point(start),heading:Math.PI/2},
  startLine:gate(...start,0,1,13), bounds, streets, roads, squares, planters, buildings,
  lamps, common, branches, finish, shore, parkEnd:scale*125, parkPaintEnd:scale*173,
  objects, parkTrees, parkFlowerbeds, parkBenches, gardenFountain, parkPavilion,
  neighborhood:{cafe:point([43,359]),bicycle:point([48,298]),laundry:point([20,313])},
  arrows:[
    [157,66,0],[204,96,Math.PI/2],[155,126,Math.PI],[110,167,Math.PI/2],
    [168,215,0],[250,260,Math.PI/2],[194,325,Math.PI],
    [110,259,Math.PI/2,'shortcut'],[110,295,Math.PI/2,'shortcut'],
    [137,244,1.05,'coast'],[211,299,0,'coast'],[239,361,1.87,'coast'],
    [237,414,1.36,'coast'],[110,396,Math.PI/2],[165,449,0],[221,449,0],
  ].map(([x,y,heading,branch]) => ({...point([x,y]),heading,branch})),
  props:[
    [20,20,29,1],[72,59,32,1],[306,42,30,0],[38,92,34,0],[306,105,34,1],
    [78,124,27,1],[155,96,24,0],[224,137,27,1],[124,186,23,0],
    [211,251,23,1],[157,251,21,0],[267,362,30,0],[257,410,28,1],[270,462,29,0],
  ].map(([x,y,size,variant]) => ({...point([x,y]),size,variant})),
  fork:point([110,215]), catBench:point([62,29]), signs:[[133,203],[265,340]].map(point),
};

export function isOnSquare(x,y) {
  return squares.some(s => Math.hypot((x-s.x)/s.rx,(y-s.y)/s.ry)<=1);
}

export function makeProgress() {
  return {common:0, branches:branches.map(() => 0)};
}

export function advanceProgress(progress,from,to) {
  if (progress.common<common.length) {
    if (crossesGate(from,to,common[progress.common])) progress.common++;
    return false;
  }
  for (const [i,branch] of branches.entries()) {
    const index = progress.branches[i];
    if (index<branch.gates.length && crossesGate(from,to,branch.gates[index])) progress.branches[i]++;
  }
  return crossesGate(from,to,finish);
}

export function clearanceAt(x,y,margin=9) {
  let clearance = Math.min(x-bounds.left,bounds.right-x,y-bounds.top,bounds.bottom-y,
    streetClearance(x,y))-margin;
  for (const p of planters) {
    const distance = Math.hypot((x-p.x)/(p.rx+margin),(y-p.y)/(p.ry+margin));
    clearance = Math.min(clearance,(distance-1)*Math.min(p.rx,p.ry));
  }
  for (const object of objects) {
    if (object.type==='ellipse') {
      const d = Math.hypot((x-object.x)/(object.rx+margin),(y-object.y)/(object.ry+margin));
      clearance = Math.min(clearance,(d-1)*Math.min(object.rx,object.ry));
    } else {
      const dx = Math.max(object.x-x,x-object.x-object.width);
      const dy = Math.max(object.y-y,y-object.y-object.depth);
      const signed = Math.hypot(Math.max(0,dx),Math.max(0,dy))+Math.min(0,Math.max(dx,dy));
      clearance = Math.min(clearance,signed-margin);
    }
  }
  for (const p of lamps) clearance = Math.min(clearance,Math.hypot(x-p.x,y-p.y)-12-margin);
  return clearance;
}

export function canOccupy(x,y) {
  return clearanceAt(x,y)>=0;
}

export function crossesGate(from,to,gate) {
  const ax = from.x-gate.x, ay = from.y-gate.y;
  const bx = to.x-gate.x, by = to.y-gate.y;
  const before = ax*gate.dx+ay*gate.dy, after = bx*gate.dx+by*gate.dy;
  if (before>=0 || after<0) return false;
  const t = before/(before-after);
  const x = ax+(bx-ax)*t, y = ay+(by-ay)*t;
  return Math.abs(y*gate.dx-x*gate.dy)<=gate.halfWidth;
}

export function traceStreet(ctx,street) {
  const [start,...rest] = street.points;
  ctx.beginPath();
  ctx.moveTo(start.x,start.y);
  for (const {x,y} of rest) ctx.lineTo(x,y);
}

export function traceEllipse(ctx, {x,y,rx,ry}) {
  ctx.beginPath();
  ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);
}

function easedBetween(start,end,value) {
  const t = Math.max(0,Math.min(1,(value-start)/(end-start)));
  return t*t*(3-2*t);
}

function terrainBump(x,y,cx,cy,rx,ry) {
  const d = Math.max(0,1-((x-cx)/rx)**2-((y-cy)/ry)**2);
  return d*d;
}

const terrainLevels = {start:129, junction:68, plaza:39, coast:6};
const junctionStart = 875;
const junctionEnd = 1075;

export function terrainHeight(x,y) {
  const {start,junction,plaza,coast} = terrainLevels;
  if (y<junctionStart) return start+(junction-start)*easedBetween(-45,junctionStart,y);
  if (y<=junctionEnd) return junction;

  const downhill = junction-coast;
  const coastward = junction-downhill*(.47*easedBetween(junctionEnd,1740,y)+
    .53*easedBetween(1750,2310,y));
  // Both ridges rise from the same terrace, then taper back into the coastal descent.
  const westHill = 27*terrainBump(x,y,285,1220,355,375)*easedBetween(junctionEnd,1180,y);
  const eastHill = 15*terrainBump(x,y,1260,1400,275,365)*easedBetween(junctionEnd,1220,y);
  const outerHeight = coastward+westHill+eastHill;

  const square = squares[0];
  const distance = Math.hypot((x-square.x)/square.rx,(y-square.y)/square.ry);
  // Keep the entire plaza flat; only its approaches interpolate to the surrounding streets.
  const plazaWeight = 1-easedBetween(1.02,1.38,distance);
  const basin = outerHeight+(plaza-outerHeight)*plazaWeight;

  // Carry the straight north street across the approach with an even cross-section.
  const northStreet = easedBetween(555,610,x)*(1-easedBetween(1190,1245,x))*
    (1-easedBetween(1140,1225,y));
  const northGrade = junction+(plaza-junction)*easedBetween(junctionEnd,1146,y);
  return basin+(northGrade-basin)*northStreet;
}

export function projectedGroundY(x,y) {
  const plazaPlane = easedBetween(355,510,x)*(1-easedBetween(1335,1510,x))*
    easedBetween(735,980,y)*(1-easedBetween(1660,1905,y));
  const top = terrainHeight(x,y);
  return y-1.08*(top+(50-top)*plazaPlane);
}

export function unprojectGroundY(x,projectedY) {
  let low = projectedY, high = projectedY+1.08*terrainLevels.start;
  for (let i=0;i<18;i++) {
    const y = (low+high)/2;
    if (projectedGroundY(x,y)<projectedY) low = y;
    else high = y;
  }
  return (low+high)/2;
}

export function slopeAcceleration(x,y,heading) {
  const dx = Math.cos(heading)*4, dy = Math.sin(heading)*4;
  const grade = (terrainHeight(x+dx,y+dy)-terrainHeight(x-dx,y-dy))/8;
  return Math.max(-13,Math.min(15,-69*grade));
}
