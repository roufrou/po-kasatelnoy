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
  street('coast',26,[[250,310],...quadratic([250,325],[223,377],[237,425]),
    ...quadratic([237,425],[250,441],[250,459]).slice(1)]),
];
const roads = [...streets,...sideStreets];
const ellipse = (x,y,rx,ry) => ({...point([x,y]),rx:rx*scale,ry:ry*scale});
const squares = [ellipse(181,269,51,39)];
const planters = [{...ellipse(180,269,24,16),size:30,variant:1,fountain:true}];

const gate = (x,y,dx,dy,halfWidth) => ({...point([x,y]),dx,dy,halfWidth:halfWidth*scale});
const diagonal = Math.SQRT1_2;
const common = [
  gate(157,66,1,0,18),gate(155,126,-1,0,18),gate(110,174,0,1,18),
];
const branches = [
  {id:'quarter',gates:[gate(190,215,1,0,18),gate(250,264,0,1,18),gate(188,325,-1,0,18)]},
  {id:'shortcut',gates:[gate(110,270,0,1,16),gate(110,351,0,1,18)]},
  {id:'coast',gates:[gate(134,240,diagonal,diagonal,22),gate(235,383,0,1,19),gate(248,439,0,1,18)]},
];
const finish = gate(250,475,0,1,18.5);

const lamps = [
  {id:'serpentine',at:[181,96], reach:80, directions:[1], exit:common[1]},
  {id:'fork',at:[123,202],directions:[-1,1],exit:branches[0].gates[0]},
  {id:'east-top',at:[237,228],directions:[1],exit:branches[0].gates[1]},
  {id:'east-bottom',at:[237,311],directions:[1],exit:branches[0].gates[2]},
  {id:'west-bottom',at:[123,338],directions:[-1],exit:branches[1].gates[1]},
].map(({at,...lamp}) => ({type:'lamp',reach:72,minRadius:28,...point(at),...lamp}));

const shore = quadratic([285,329],[245,380],[280,492]).map(point);
export function shoreX(y) {
  if (y<shore[0].y) return Infinity;
  for (let i=1;i<shore.length;i++) {
    const a=shore[i-1], b=shore[i];
    if (y<=b.y) return a.x+(b.x-a.x)*(y-a.y)/(b.y-a.y);
  }
  return shore.at(-1).x;
}

const segments = roads.flatMap(({points,width,sidewalk}) => points.slice(1).map((b,i) => {
  const a = points[i], dx = b.x-a.x, dy = b.y-a.y;
  return {a,dx,dy,lengthSquared:dx*dx+dy*dy,radius:width/2+sidewalk};
}));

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

const bounds = {left:-15,top:-118,right:scale*350,bottom:scale*504};
const buildings = [];
for (let row=0,y=scale*126; y<scale*470; y+=126,row++) {
  for (let column=0,x=-128; x<scale*340; x+=122,column++) {
    const variant = (row*17+column*31)%11;
    const width = 83+variant*2, depth = 98-variant*2;
    const centerX = x+width/2, centerY = y+depth/2;
    const padding = Math.hypot(width,depth)/2+12;
    const nearRoad = segments.some(({a,dx,dy,lengthSquared,radius}) => {
      const px=centerX-a.x, py=centerY-a.y;
      const t = Math.max(0,Math.min(1,(px*dx+py*dy)/lengthSquared));
      return Math.hypot(px-t*dx,py-t*dy)<radius+padding;
    });
    if (nearRoad || squares.some(s => Math.abs(centerX-s.x)<s.rx+padding &&
      Math.abs(centerY-s.y)<s.ry+padding)) continue;
    if (x+width+28>=Math.min(shoreX(y),shoreX(y+depth)) ||
        (y>scale*325 && centerX>scale*245)) continue;
    buildings.push({x,y,width,depth,height:y>scale*325 ? 28+variant*4 : 45+variant*7,variant});
  }
}

export const route = {
  start:{...point(start),heading:Math.PI/2},
  startLine:gate(...start,0,1,13), bounds, streets, roads, squares, planters, buildings,
  lamps, common, branches, finish, shore, parkEnd:scale*125,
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
  fork:point([110,215]), catBench:point([91,180]), signs:[[133,203],[265,340]].map(point),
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
