import { PUSH } from './skate.js';
import { route, canOccupy, traceStreet, traceEllipse, shoreX } from './routes.js';

const ink = '#37354b';
const catBench = [route.catBench.x,route.catBench.y];

function shape(ctx, points, fill, stroke, width = 2) {
  ctx.beginPath();
  points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = width; ctx.stroke(); }
}

function line(ctx, points, color, width = 2) {
  ctx.beginPath();
  points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
  ctx.lineWidth = width;
  ctx.strokeStyle = color;
  ctx.stroke();
}

function oval(ctx, x, y, rx, ry, fill, stroke) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 2; ctx.stroke(); }
}

const brickwork = [
  { wall:'#b56e50', side:'#86534f', trim:'#e2ad83', cornice:'#654344', roof:'#716064' },
  { wall:'#a85747', side:'#773e42', trim:'#d29b77', cornice:'#503941', roof:'#60545b' },
  { wall:'#d9b69a', side:'#a48678', trim:'#f2d5a5', cornice:'#876b66', roof:'#938079', stone:true },
  { wall:'#ac8165', side:'#775a54', trim:'#d5b08a', cornice:'#674e49', roof:'#776963' },
  { wall:'#b27257', side:'#825351', trim:'#e5b284', cornice:'#604747', roof:'#706062' },
];

function tree(ctx, x, y, size, variant, inPlanter = false) {
  if (!inPlanter) {
    oval(ctx,x+size*.97,y+size*.66,size*1.55,size*.42,'#49385256');
    oval(ctx,x,y,13,9,'#b38e76','#9d7969');
  }
  line(ctx,[[x,y],[x-3,y-size*.89]],'#63564e',4);
  const c = variant ? ['#6b907f','#91a889','#aeb791'] : ['#7b9073','#a0a879','#bbba85'];
  const top = y-size*.9;
  oval(ctx,x+size*.29,top+size*.15,size*.63,size*.52,c[0],ink);
  oval(ctx,x-size*.33,top,size*.62,size*.57,c[1],ink);
  oval(ctx,x+size*.06,top-size*.35,size*.65,size*.65,c[1],ink);
  oval(ctx,x-size*.12,top-size*.53,size*.36,size*.27,c[2]);
}

function streetSign(ctx, x, y) {
  oval(ctx,x+17,y+7,15,4,'#42365155');
  line(ctx,[[x,y],[x-3,y-38]],'#444f59',3.3);
  shape(ctx,[[x-3,y-36],[x+19,y-40],[x+19,y-33],[x-3,y-30]],'#41695f',ink,1.3);
  shape(ctx,[[x-20,y-40],[x+2,y-39],[x+2,y-32],[x-20,y-33]],'#5a7b65',ink,1.3);
  line(ctx,[[x-17,y-36],[x-3,y-35.5]],'#d6d8b0',1.25);
  line(ctx,[[x+5,y-35],[x+15,y-37]],'#ced4aa',1.05);
}

function bench(ctx, x, y) {
  line(ctx,[[x,y],[x+36,y],[x+45,y+9]],'#826c70',7);
  line(ctx,[[x+2,y-2],[x+33,y-2]],'#a76d56',5);
  line(ctx,[[x+2,y+2],[x+33,y+2]],'#f7ce96',2);
  line(ctx,[[x+5,y+4],[x+5,y+9]],ink,2);
  line(ctx,[[x+29,y+4],[x+29,y+9]],ink,2);
}

function paintPlanter(ctx, {x,y,rx,ry,size,variant,fountain}) {
  oval(ctx,x+size*.96,y+size*.48,rx+size*.66,ry*.77,'#4938525c');
  oval(ctx,x,y,rx,ry,'#80766b','#655e5a');
  oval(ctx,x,y-5,rx,ry-2,'#d7c9ae','#746a61');
  oval(ctx,x,y-5,rx-7,ry-8,'#827d64','#aaa187');
  line(ctx,[[x-rx*.82,y+ry*.22],[x-rx*.57,y+ry*.5],[x-rx*.16,y+ry*.61]],'#eee0bd',1.8);
  const shrub = variant ? '#7d8b72' : '#8b986e';
  const bloom = variant ? '#c29aa1' : '#e2ba89';
  const flowerClusters = [[-.25,-.66],[.22,-.62],[-.61,-.3],[.62,-.25],[-.48,.21],
    [.47,.2],[-.18,.37],[.21,.4],[-.26,.59],[.12,.66]];
  for (const [dx,dy] of flowerClusters) {
    const px=x+dx*rx, py=y+dy*ry-3;
    oval(ctx,px,py,8,4.2,shrub);
    oval(ctx,px-3,py-2,2.1,1.8,bloom);
    oval(ctx,px+2,py-2.7,2.2,2,bloom);
    oval(ctx,px+4,py+.5,1.7,1.5,'#e1cf9f');
  }
  if (fountain) {
    oval(ctx,x,y-5,44,32,'#d7c9ae','#8c8278');
    oval(ctx,x,y-7,37,26,'#7aa7ab','#eee3c7');
    line(ctx,[[x-16,y-7],[x+5,y-12],[x+19,y-9]],'#d4eeea',2.2);
    oval(ctx,x,y-8,8,5,'#c7ddd5');
    line(ctx,[[x,y-8],[x-3,y-18],[x,y-28],[x+3,y-18]],'#edfaf1',2);
  }

}

export function drawPlanterTrees(ctx, rider, foreground) {
  for (const planter of route.planters) {
    if (planter.fountain || (planter.y > rider.y) !== foreground) continue;
    const crossingCanopy = foreground && Math.abs(planter.x-rider.x) < planter.size+10 &&
      planter.y-rider.y < planter.size*1.9;
    ctx.save();
    if (crossingCanopy) ctx.globalAlpha = .67;
    tree(ctx,planter.x,planter.y-6,planter.size,planter.variant,true);
    ctx.restore();
  }
}

function lampPaving(ctx, {x,y}) {
  oval(ctx,x,y,36,24,'#a19a91','#79716b');
  oval(ctx,x,y,29,18,'#b5aaa0','#d3c4b1');
  for (let i=0;i<8;i++) {
    const a=i*Math.PI/4;
    line(ctx,[[x+29*Math.cos(a),y+18*Math.sin(a)],[x+36*Math.cos(a),y+24*Math.sin(a)]],'#82786d',1.4);
  }
}

const tileSize = 512;
const tileBleed = 3;
const cacheLimit = 32;
const tiles = new Map();
function paintBuilding({width:w,depth:d,height:h,variant}) {
  const offset = Math.ceil(h*.38)+3;
  const canvas = document.createElement('canvas');
  canvas.width = w+offset+4;
  canvas.height = d+h+19;
  const ctx = canvas.getContext('2d');
  ctx.translate(offset,h+15);
  const c = brickwork[variant%brickwork.length];
  const a = -h*.38, b = -h;
  shape(ctx,[[w,0],[w,d],[w+a,d+b],[w+a,b]],c.side,ink,1.5);
  shape(ctx,[[0,d],[w,d],[w+a,d+b],[a,d+b]],c.wall,ink,1.5);
  for (let floor=16; floor<h-8; floor+=20) {
    for (let x=15; x<w-10; x+=19) {
      ctx.fillStyle = c.trim;
      ctx.fillRect(x-floor*.38,d-floor-2,10,12);
      ctx.fillStyle = (x+floor+variant)%4 ? '#575469' : '#ecd2a2';
      ctx.fillRect(x-floor*.38+2,d-floor,6,8);
    }
  }
  const ridge = b-12;
  const roof = ['#566f73','#965e54','#4e6370','#ad6f56','#78616a'][variant%5];
  shape(ctx,[[a,b],[w+a,b],[w+a,d+b],[a,d+b]],roof,ink,1.5);
  shape(ctx,[[a,d/2+ridge],[w+a,d/2+ridge],[w+a,d+b],[a,d+b]],roof,ink,1.5);
  line(ctx,[[a+2,d+b-2],[w+a-2,d+b-2]],c.trim,1.6);
  line(ctx,[[a+2,d/2+ridge],[w+a-2,d/2+ridge]],'#f7dabb68',1.7);
  return {canvas,offset};
}

function paintGate(ctx,gate,checker) {
  const {x,y,dx,dy,halfWidth} = gate;
  ctx.save();
  ctx.translate(x,y);
  ctx.rotate(Math.atan2(dy,dx));
  const size = checker ? 13 : 4;
  const count = checker ? Math.ceil(halfWidth*2/size) : 1;
  const spacing = halfWidth*2/count;
  for (let i=0;i<count;i++) {
    for (let column=0;column<(checker ? 2 : 1);column++) {
      ctx.fillStyle = (i+column)%2 ? '#69636d' : '#f5e5c4';
      ctx.fillRect(size*column-size/2,i*spacing-halfWidth,size,spacing);
    }
  }
  ctx.restore();
}

function paintArrows(ctx) {
  for (const {x,y,heading,branch} of route.arrows) {
    ctx.save();
    ctx.translate(x,y);
    ctx.rotate(heading);
    const color = branch==='coast' ? '#d2e0ae' : branch==='shortcut' ? '#ffc490' : '#f6e5c7';
    for (const offset of [-9,9]) line(ctx,[[offset-8,-11],[offset+2,0],[offset-8,11]],color,3.8);
    ctx.restore();
  }
}

function paintLandscape(ctx,x,y,width,height) {
  ctx.fillStyle = '#d7bc9d';
  ctx.fillRect(x,y,width,height);
  if (y<route.parkEnd) {
    ctx.fillStyle = '#afb28c';
    ctx.fillRect(x,y,width,Math.min(height,route.parkEnd-y));
  }
  const bank = route.shore;
  const bottom = Math.max(y+height,bank.at(-1).y+1);
  const right = Math.max(x+width,bank[0].x+8);
  const coast = bank.map(p => [p.x,p.y]);
  coast.push([bank.at(-1).x,bottom],[right,bottom],[right,bank[0].y]);
  shape(ctx,coast,'#79a8ae');
  for (const [offset,color,thickness] of [[-25,'#f1dab0',50],[10,'#e4e6cc',4],[24,'#c8dcd4',3],[50,'#c4dddd78',2]]) {
    line(ctx,[...bank.map(p => [p.x+offset,p.y]),[bank.at(-1).x+offset,bottom]],color,thickness);
  }
  for (let row=Math.ceil(y/31)*31;row<y+height;row+=31) {
    const water = shoreX(row);
    for (let column=Math.ceil(x/39)*39;column<x+width;column+=39) {
      const px=column+((row^column)&7);
      if (px>water+74) line(ctx,[[px,row],[px+11+(row&7),row]],'#d5e9dd50',1.6);
      else if (row<route.parkEnd) line(ctx,[[px,row],[px+4,row-2]],'#d8caa268',1.5);
    }
  }
}

function paintTile(x,y) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = tileSize+tileBleed*2;
  const ctx = canvas.getContext('2d');
  ctx.translate(tileBleed-x,tileBleed-y);
  paintLandscape(ctx,x-tileBleed,y-tileBleed,canvas.width,canvas.height);
  ctx.lineJoin = ctx.lineCap = 'round';
  for (const sidewalk of [true,false]) {
    ctx.strokeStyle = sidewalk ? '#e5ccac' : '#999097';
    for (const street of route.roads) {
      ctx.lineWidth = street.width+(sidewalk ? street.sidewalk*2 : 0);
      traceStreet(ctx,street);
      ctx.stroke();
    }
  }
  for (const square of route.squares) {
    traceEllipse(ctx,square);
    ctx.fillStyle = '#cfc0ad';
    ctx.fill();
    ctx.save();
    ctx.clip();
    for (let row=square.y-square.ry; row<square.y+square.ry; row+=23) {
      line(ctx,[[square.x-square.rx,row],[square.x+square.rx,row]],'#a997882e',1);
      const shift = Math.round(row/23)%2 ? 18 : 0;
      for (let column=square.x-square.rx+shift;column<square.x+square.rx;column+=36) {
        line(ctx,[[column,row],[column,row+23]],'#a997882e',1);
      }
    }
    ctx.restore();
  }
  paintArrows(ctx);
  paintGate(ctx,route.startLine,false);
  paintGate(ctx,route.finish,true);

  ctx.fillStyle = '#69698740';
  for (const b of route.buildings) {
    if (b.x+255<x || b.x>x+tileSize+65 || b.y+230<y || b.y>y+tileSize+120) continue;
    const {x:sx,y:sy,width:w,depth:d,height:h} = b;
    shape(ctx,[[sx,sy+d],[sx+w,sy],[sx+w+h*1.1,sy+d+h*.65],
      [sx+h*1.1,sy+d+h*.65]],'#62587645');
  }
  for (const planter of route.planters) paintPlanter(ctx,planter);
  for (const lamp of route.lamps) lampPaving(ctx,lamp);
  for (const p of route.props) tree(ctx,p.x,p.y,p.size,p.variant);
  bench(ctx,...catBench);
  for (const p of route.signs) streetSign(ctx,p.x,p.y);
  return canvas;
}

export function paintCity() {
  return route.buildings.map(building => ({...building,...paintBuilding(building)}))
    .sort((a,b) => a.y+a.depth-b.y-b.depth);
}

export function drawCity(ctx,buildings,view,rider) {
  for (let row=Math.floor(view.top/tileSize); row<=Math.floor(view.bottom/tileSize); row++) {
    for (let column=Math.floor(view.left/tileSize); column<=Math.floor(view.right/tileSize); column++) {
      const key = row+':'+column;
      const x = column*tileSize, y = row*tileSize;
      const tile = tiles.get(key) ?? paintTile(x,y);
      tiles.delete(key);
      tiles.set(key,tile);
      if (tiles.size>cacheLimit) tiles.delete(tiles.keys().next().value);
      ctx.drawImage(tile,x-tileBleed,y-tileBleed);
    }
  }
  for (const b of buildings) {
    const x = b.x-b.offset, y = b.y-b.height-15;
    if (x>view.right || x+b.canvas.width<view.left || y>view.bottom || y+b.canvas.height<view.top) continue;
    const occludes = rider.x>x-22 && rider.x<x+b.canvas.width+22 &&
      rider.y>y-8 && rider.y<b.y+b.depth+45;
    ctx.globalAlpha = occludes ? .62 : 1;
    ctx.drawImage(b.canvas,x,y);
  }
  ctx.globalAlpha = 1;
}

let collisionLayer;

export function drawDebug(ctx,view,rider,camera,progress) {
  // Sample the same center-occupancy function as physics. Cache the overlay in world space.
  if (!collisionLayer) {
    const {left,top,right,bottom} = route.bounds;
    const step = 5;
    collisionLayer = document.createElement('canvas');
    collisionLayer.width = Math.ceil((right-left)/step);
    collisionLayer.height = Math.ceil((bottom-top)/step);
    const layer = collisionLayer.getContext('2d');
    layer.fillStyle = '#70ffd3';
    for (let y=0;y<collisionLayer.height;y++) {
      for (let x=0;x<collisionLayer.width;x++) {
        const px=left+x*step, py=top+y*step;
        if (canOccupy(px,py) && (!canOccupy(px+step,py) || !canOccupy(px-step,py) ||
          !canOccupy(px,py+step) || !canOccupy(px,py-step))) layer.fillRect(x,y,1,1);
      }
    }
  }
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.globalAlpha = .8;
  ctx.drawImage(collisionLayer,route.bounds.left,route.bounds.top,
    collisionLayer.width*5,collisionLayer.height*5);
  ctx.globalAlpha = 1;
  ctx.lineWidth = 2;
  for (const b of route.buildings) {
    if (b.x>view.right || b.x+b.width<view.left || b.y>view.bottom || b.y+b.depth<view.top) continue;
    ctx.strokeStyle = '#ff827a';
    ctx.strokeRect(b.x,b.y,b.width,b.depth);
  }
  for (const lamp of route.lamps) {
    const active = rider.attached?.lamp===lamp;
    oval(ctx,lamp.x,lamp.y,lamp.reach,lamp.reach,null,active ? '#fff7b2' : '#ffd074');
    oval(ctx,lamp.x,lamp.y,lamp.minRadius,lamp.minRadius,null,'#ffb96a');
    if (active) line(ctx,[[lamp.x,lamp.y],[rider.x,rider.y]],'#fff7b2',3);
  }
  const next = progress.common<route.common.length ? [route.common[progress.common]] :
    route.branches.map((branch,i) => branch.gates[progress.branches[i]]);
  const gates = [...route.common,...route.branches.flatMap(branch => branch.gates),route.finish];
  for (const g of gates) {
    ctx.strokeStyle = g===route.finish ? '#fff0a5' : next.includes(g) ? '#92daff' : '#84a1ce';
    ctx.save();
    ctx.translate(g.x,g.y);
    ctx.rotate(Math.atan2(g.dy,g.dx));
    ctx.strokeRect(-5,-g.halfWidth,10,g.halfWidth*2);
    ctx.restore();
  }
  line(ctx,[[rider.x,rider.y],[rider.x+rider.vx,rider.y+rider.vy]],'#ff716a',3);
  line(ctx,[[camera.x-13,camera.y],[camera.x+13,camera.y]],'#eef4ff',2);
  line(ctx,[[camera.x,camera.y-13],[camera.x,camera.y+13]],'#eef4ff',2);
  ctx.restore();
}

export function drawBenchCat(ctx, rider, time) {
  const [benchX,y] = catBench;
  const x = benchX+16;
  const distance = Math.hypot(rider.x-x,rider.y-y);
  const attention = Math.max(0,1-distance/290);
  const look = Math.max(-1,Math.min(1,(rider.x-x)/65))*attention;
  const headX = x-5+look*9;
  const earY = y-20-attention*2;
  const tail = Math.sin(time*2.7)*(2+3*attention);
  const fur = '#bd7857';

  oval(ctx,x+1,y-1,12,2.7,'#3b2e3b82');
  line(ctx,[[x+5,y-6],[x+13,y-4],[x+18,y-9],[x+17+tail,y-14]],ink,4.6);
  line(ctx,[[x+5,y-6],[x+13,y-4],[x+18,y-9],[x+17+tail,y-14]],fur,2.7);
  oval(ctx,x+2,y-8,8.5,8,fur,ink);
  line(ctx,[[x-5,y-5],[x-6,y-1],[x-2,y-1]],'#efd2a5',2.4);
  shape(ctx,[[headX-6,y-12],[headX-7,earY],[headX-2,earY+4],[headX+1,earY+4],
    [headX+5,earY],[headX+6,y-12],[headX+2,y-9],[headX-3,y-9]],fur,ink,1.4);
  oval(ctx,headX+look*2,y-11,3.8,2.2,'#eed0a6');
  if (time%3.8>.14) oval(ctx,headX-1+look*3,y-14,1.15,.85,'#353041');
}

export function drawLamp(ctx, lamp, lit, attached, time, releaseReady = false) {
  const {x,y} = lamp;
  const halo = ctx.createRadialGradient(x+5,y-84,3,x+5,y-84,37);
  halo.addColorStop(0,'#ffd57b86');
  halo.addColorStop(1,'#ffd57b00');
  oval(ctx,x+5,y-84,37,35,halo);
  shape(ctx,[[x-9,y-4],[x+8,y-6],[x+116,y+37],[x+118,y+48],[x+109,y+51],[x+4,y+11]],'#49374f62');
  if (lit || attached) {
    const pulse = Math.sin(time*5);
    const cue = releaseReady ? '#d9f7b3' : '#fff0b0';
    oval(ctx,x,y,23+pulse*2,16,null,cue);
    line(ctx,[[x,y-5],[x-3,y-66],[x+4,y-88]],cue,13);
  }
  oval(ctx,x,y,16,10,'#736d81',ink);
  oval(ctx,x,y-3,12,8,'#b89777',ink);
  shape(ctx,[[x-9,y-4],[x-7,y-14],[x-5,y-42],[x-6,y-75],[x+1,y-76],
    [x+3,y-40],[x+7,y-13],[x+9,y-5],[x+3,y-2],[x-5,y-2]],'#435b66',ink,2.4);
  line(ctx,[[x-3,y-11],[x-2,y-37],[x-3,y-67]],'#819390',2);
  line(ctx,[[x-5,y-35],[x+4,y-35]],'#cba779',3.3);
  line(ctx,[[x-7,y-13],[x+7,y-13]],'#cba779',3);
  line(ctx,[[x-2,y-71],[x+12,y-73],[x+20,y-82]],ink,4);
  shape(ctx,[[x-10,y-94],[x+18,y-94],[x+13,y-76],[x-6,y-76]],'#ffcf75',ink,2);
  shape(ctx,[[x-11,y-94],[x-4,y-101],[x+10,y-104],[x+20,y-95],[x+20,y-92],[x-11,y-92]],'#435b66',ink,2);
  line(ctx,[[x+4,y-91],[x+3,y-78]],'#fff2b0',3);
  line(ctx,[[x+10,y-92],[x+8,y-77]],'#97776a',1.3);
}

function limb(ctx, start, joint, end, widths, color) {
  function offset(point, from, to, width) {
    const dx = to[0]-from[0], dy = to[1]-from[1];
    const length = Math.hypot(dx,dy) || 1;
    return [point[0]-dy/length*width,point[1]+dx/length*width];
  }
  const a = offset(start,start,joint,widths[0]);
  const b = offset(joint,start,end,widths[1]);
  const c = offset(end,joint,end,widths[2]);
  const d = offset(end,joint,end,-widths[2]);
  const e = offset(joint,start,end,-widths[1]);
  const f = offset(start,start,joint,-widths[0]);
  ctx.beginPath();
  ctx.moveTo(...a);
  ctx.quadraticCurveTo(...b,...c);
  ctx.lineTo(...d);
  ctx.quadraticCurveTo(...e,...f);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.strokeStyle = ink;
  ctx.lineWidth = 1.65;
  ctx.stroke();
}

function poseEase(progress) {
  const t = Math.max(0,Math.min(1,progress));
  return t*t*(3-2*t);
}

function drawSkateboard(ctx, x, y, angle) {
  ctx.save();
  ctx.translate(x,y);
  ctx.rotate(angle);
  for (const truck of [-15,15]) {
    line(ctx,[[-10,truck],[10,truck]],ink,4);
    for (const side of [-1,1]) oval(ctx,side*9,truck,3.5,4.4,'#f1cb85',ink);
  }
  shape(ctx,[[-5,-26],[4,-27],[8,-22],[8,21],[4,26],[-4,27],[-8,22],[-8,-21]],'#edaf6e',ink,2.4);
  shape(ctx,[[-4,-23],[4,-24],[6,-19],[6,19],[3,23],[-4,23],[-6,19],[-6,-19]],'#2f354d');
  line(ctx,[[-2,-21],[3,-17]],'#db7954',2.2);
  line(ctx,[[-2,19],[3,15]],'#ceccaa',2.2);
  ctx.restore();
}

function clampPose(value, low, high) {
  return Math.max(low,Math.min(high,value));
}

function mixPose(a, b, amount) {
  return a+(b-a)*amount;
}

function paintSleeve(ctx, shoulder, elbow, wrist, color) {
  limb(ctx,shoulder,elbow,wrist,[5.8,5.25,4.05],color);
  line(ctx,[[wrist[0]+(elbow[0]-wrist[0])*.13,wrist[1]+(elbow[1]-wrist[1])*.13],wrist],'#25334f',2.2);
  oval(ctx,wrist[0],wrist[1]+.5,2.9,2.5,'#db9d7e',ink);
}

function drawArm(ctx, shoulder, target, side, color, restElbow, reach = 1) {
  const dx = target[0]-shoulder[0], dy = target[1]-shoulder[1];
  const distance = Math.hypot(dx,dy) || 1;
  const length = Math.min(distance,27);
  const ux = dx/distance, uy = dy/distance;
  const wrist = [shoulder[0]+ux*length,shoulder[1]+uy*length];
  const bend = Math.sqrt(Math.max(0,13.8**2-(length/2)**2))*side;
  const elbow = [shoulder[0]+ux*length/2+uy*bend,shoulder[1]+uy*length/2-ux*bend];
  if (restElbow) {
    elbow[0] = mixPose(restElbow[0],elbow[0],reach);
    elbow[1] = mixPose(restElbow[1],elbow[1],reach);
  }
  paintSleeve(ctx,shoulder,elbow,wrist,color);
}

function drawSkaterHead(ctx, x, y, facing) {
  oval(ctx,x,y+5.8,3.5,3.2,'#b97d65',ink);
  ctx.beginPath();
  ctx.moveTo(x-6,y+7);
  ctx.quadraticCurveTo(x,y+15,x+6,y+7);
  ctx.strokeStyle = '#30364b';
  ctx.lineWidth = 2.4;
  ctx.stroke();
  for (const side of [-1,1]) {
    const earcup = x+side*6.2;
    oval(ctx,earcup,y+8.3,2.35,3.25,'#b9bec6',ink);
    line(ctx,[[earcup-.5,y+7],[earcup-.5,y+9]],'#ece5da',.85);
  }

  ctx.save();
  ctx.translate(x,y);
  ctx.scale(facing < 0 ? -1 : 1,1);
  shape(ctx,[[-7,-6],[5,-7],[7,-3],[8,-1],[6,0],[5,4],[1,6],[-4,4],[-7,0]],
    '#e2a584',ink,1.35);
  shape(ctx,[[-8,-7],[5,-7],[6,-4],[2,-3],[0,-1],[-1,-3],[-3,1],
    [-4,3],[-6,1],[-9,5],[-8,1],[-10,2]],'#603e34',ink,1.3);
  line(ctx,[[-8,-2],[-7,-4],[-4,-5]],'#a16c4e',1);
  line(ctx,[[2,-1],[3.3,-1.25]],'#4b3540',1.25);
  line(ctx,[[4,2.6],[5.3,2.3]],'#94605e',.8);
  ctx.beginPath();
  ctx.moveTo(-8,-5);
  ctx.bezierCurveTo(-9,-16,3,-17,7,-9);
  ctx.lineTo(7,-6);
  ctx.quadraticCurveTo(-1,-5,-8,-5);
  ctx.closePath();
  ctx.fillStyle = '#263856';
  ctx.fill();
  ctx.strokeStyle = ink;
  ctx.lineWidth = 1.4;
  ctx.stroke();
  line(ctx,[[-6,-9],[-3,-12],[1,-12]],'#526988',1.15);
  shape(ctx,[[-2,-6],[7,-8],[13,-5],[8,-3],[1,-4]],'#3a5374',ink,1.2);
  ctx.restore();
}

function positionSkaterFoot(ctx, {side,step,fx,fy,lift}, boardAngle, skew) {
  ctx.translate(fx-skew*lift,fy-3*step-lift);
  ctx.transform(1,0,skew*(1-step),1,0,0);
  const footAngle = boardAngle+Math.PI;
  const toStanding = -.18*side-footAngle;
  ctx.rotate(footAngle+Math.atan2(Math.sin(toStanding),Math.cos(toStanding))*step);
  ctx.scale(mixPose(.82,1,step),1);
}

const drapedHem = [
  [-6,-5],[-2,-6.8],[2,-6.6],[5.3,-5.7],[6.05,-3.3],[5.9,-1.5],
  [6.45,.1],[6,2.4],[6.1,4.7],[4.3,6.2],[0,6.55],[-3.4,6],[-6,4.6],
];

export function drawRider(ctx, p, pose, animation, finishPose, skew, rolling) {
  const {heading, lean, reach, reachSide, gripX, gripY} = pose;
  const time = finishPose ? animation-finishPose.started : 0;
  const coast = finishPose ? 22*(1-(1-Math.min(1,time/.36))**2) : 0;
  const x = p.x+coast*route.finish.dx, y = p.y+coast*route.finish.dy;
  const standing = poseEase(time/.48);
  const pickup = poseEase((time-.28)/.57);
  const cheer = finishPose?.record ? poseEase((time-.73)/.34) : 0;
  const bend = finishPose ? 11*Math.sin(Math.PI*poseEase(time/.65)) : 0;
  const dx = Math.cos(heading), dy = Math.sin(heading);
  const boardAngle = heading-Math.PI/2;
  // Keep the original riding stance in ground coordinates, then project its joints.
  const roll = rolling ? Math.sin(animation*9)*Math.min(p.speed/62,1.7) : 0;
  const shift = dx*5+lean+reach*gripX*.32;
  const ridingHipY = -12+roll;
  const ridingChestY = -35+roll+reach*7;
  const hipX = (shift*.42+skew*ridingHipY)*(1-standing);
  const hipY = mixPose(ridingHipY,-23,standing)+bend*.55;
  let chestX = (shift+skew*ridingChestY)*(1-standing);
  let chestY = mixPose(ridingChestY,-41,standing)+bend*.8;
  const nearPoleY = clampPose(chestY+4,gripY-62,gripY-15);
  chestY += clampPose(nearPoleY-chestY,-19,8)*reach*.8;
  const grip = [gripX+skew*nearPoleY,nearPoleY];
  const gripDx = grip[0]-(chestX+reachSide*7);
  const gripDy = grip[1]-(chestY+4-reachSide*dy*1.6);
  const extension = Math.hypot(gripDx,gripDy) || 1;
  const shoulderShift = clampPose(extension-26,0,10)*reach;
  chestX += gripDx/extension*shoulderShift;
  chestY += gripDy/extension*shoulderShift;
  const left = [chestX-8+skew*4,chestY+4];
  const right = [chestX+7+skew*5,chestY+5];
  const leftElbow = [chestX-17+skew*13,chestY+13];
  const rightElbow = [chestX+15+skew*13,chestY+13];
  const restLeft = [chestX-23+roll+skew*13,chestY+13+standing*10];
  const restRight = [chestX+22+roll+skew*8,chestY+8+standing*11];
  const leftHand = reachSide < 0 ? [mixPose(restLeft[0],grip[0],reach),mixPose(restLeft[1],grip[1],reach)] : restLeft;
  const rightHand = reachSide > 0 ? [mixPose(restRight[0],grip[0],reach),mixPose(restRight[1],grip[1],reach)] : restRight;

  oval(ctx,x+9,y+8,25,11,'#35375f65');
  if (pickup < .24) drawSkateboard(ctx,x,y,boardAngle);

  ctx.save();
  ctx.translate(x,y);
  // Height is vertical on screen. Only the feet inherit the street's ground-plane skew.
  ctx.transform(1,0,-skew,1,0,0);
  if (!finishPose) drawArm(ctx,left,leftHand,-1,'#2c3b57',leftElbow,reachSide < 0 ? reach : 0);

  const stance = [-1,1].map(side => {
    const step = poseEase((time-(side>0 ? .08 : 0))/.36);
    let along = 13*side, screenOffsetX = 0, lift = 0;
    if (side<0 && !finishPose && p.pushTime!==null) {
      const t = p.pushTime;
      const plant = poseEase(t/PUSH.contact);
      const stroke = poseEase((t-PUSH.contact)/(PUSH.release-PUSH.contact));
      const recover = poseEase((t-PUSH.release)/(PUSH.duration-PUSH.release));
      const strideScale = 2/3;
      const backStroke = 36*strideScale;
      const forwardReach = backStroke*.75;
      along += (forwardReach*plant-backStroke*stroke)*(1-recover);
      screenOffsetX = -28*strideScale*plant*(1-recover);
      lift = strideScale*(5*Math.sin(Math.PI*Math.min(1,t/PUSH.contact)) +
        7*Math.sin(Math.PI*Math.max(0,(t-PUSH.release)/(PUSH.duration-PUSH.release))));
    }
    const groundY = dy*along;
    const groundX = dx*along;
    const fy = mixPose(groundY,side*1.8,step);
    const fx = mixPose(groundX+skew*groundY+screenOffsetX,side*8.6,step);
    return {side,step,fx,fy,lift};
  }).sort((a,b)=>a.fy-b.fy);
  for (const foot of stance) {
    ctx.save();
    positionSkaterFoot(ctx,foot,boardAngle,skew);
    shape(ctx,[[-4.5,-2.8],[3.5,-3.15],[6.3,-3.8],[8.5,-3.2],
      [9.2,-1.7],[9.2,1.7],[8.5,3.2],[6.3,3.8],[3.5,3.15],[-4.5,2.8]],
      '#fff9ee',ink,.65);
    ctx.restore();
  }

  for (const foot of stance) {
    const {side,step,fx,fy,lift} = foot;
    const hip = [hipX+side*mixPose(6,4.6,step),hipY-mixPose(5,2,step)];
    const ankle = [fx-skew*lift,fy+.4-lift];
    const denim = side>0 ? '#344864' : '#283a55';
    const knee = [(hipX+ankle[0])*.5+(side*5-dy*5-skew*2)*(1-step)+side*.6*step,
      (hipY+ankle[1])*.5-2];
    ctx.save();
    positionSkaterFoot(ctx,foot,boardAngle,skew);
    shape(ctx,drapedHem,denim,ink,1.35);
    ctx.restore();

    limb(ctx,hip,knee,ankle,[7.35,7.05,6.65],denim);
    line(ctx,[[hip[0]+side*2,hip[1]+6],[knee[0]+side*2,knee[1]+1],
      [ankle[0]+side*2,ankle[1]-5.4]],'#607691',.9);

    ctx.save();
    positionSkaterFoot(ctx,foot,boardAngle,skew);
    shape(ctx,drapedHem,denim);
    shape(ctx,[[2.9,-5.5],[5.3,-5.7],[6.05,-3.3],[5.9,-1.5],[6.45,.1],
      [6,2.4],[6.1,4.7],[4.3,6.2],[3.3,3.8],[4.45,1.4],[3.65,-.6]],'#202e48');
    line(ctx,[[.25,-5.2],[2.5,-2.5],[2.05,.5],[3.1,3.7],[2.25,5.25]],'#627b96',1.25);
    line(ctx,[[5.3,-5.7],[6.05,-3.3],[5.9,-1.5],[6.45,.1],[6,2.4],[6.1,4.7],[4.3,6.2]],ink,1.1);
    ctx.restore();
  }

  const hemY = hipY-2.5;
  ctx.beginPath();
  ctx.moveTo(left[0]-4,left[1]);
  ctx.quadraticCurveTo(chestX,chestY-3,right[0]+4,right[1]-1);
  ctx.lineTo(right[0]+2,right[1]+7);
  ctx.quadraticCurveTo(hipX+7,hemY-5,hipX+8.7,hemY);
  ctx.quadraticCurveTo(hipX,hemY+2,hipX-8.7,hemY);
  ctx.quadraticCurveTo(hipX-8,hemY-5,left[0]-2,left[1]+7);
  ctx.closePath();
  ctx.fillStyle = '#a9adb5';
  ctx.fill();
  ctx.strokeStyle = ink;
  ctx.lineWidth = 1.55;
  ctx.stroke();
  line(ctx,[[left[0]+4,left[1]+7],[hipX-5,hemY-4],[hipX-3,hemY-1]],'#777f90',1.2);
  line(ctx,[[right[0]-4,right[1]+7],[hipX+5,hemY-4]],'#c5c6c8',1.25);
  line(ctx,[[hipX-6,hemY-.2],[hipX+7,hemY-.55]],'#747b8a',1);

  if (finishPose) {
    const carryX = pickup*8, carryY = pickup*-23;
    const turn = -1.98-boardAngle;
    if (pickup >= .24) {
      drawSkateboard(ctx,carryX,carryY,boardAngle+Math.atan2(Math.sin(turn),Math.cos(turn))*pickup);
    }
    const lift = poseEase((time-.1)/.31);
    drawArm(ctx,right,[mixPose(restRight[0],carryX-9*pickup,lift),
      mixPose(restRight[1],carryY+3*pickup,lift)],1,'#364c6e');
    drawArm(ctx,left,[restLeft[0]-7*cheer,restLeft[1]-40*cheer],-1,'#3c5375');
  } else {
    drawArm(ctx,right,rightHand,1,'#364c6e',rightElbow,reachSide > 0 ? reach : 0);
  }
  drawSkaterHead(ctx,chestX+dx*2,chestY-7,Math.abs(dx)<.17 ? 1 : dx);
  ctx.restore();
}
