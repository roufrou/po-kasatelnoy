import { PUSH } from './skate.js';
import { route, canOccupy, traceEllipse, shoreX, streetClearance, projectedGroundY } from './routes.js';

const ink = '#37354b';
const catBench = [route.catBench.x,route.catBench.y];
const parkTreeCandidates = [...route.parkTrees,...[
  [56,126,54,'pine'],[106,124,44,'olive'],[96,206,47,'pine'],[186,18,42,'olive'],
  [346,70,43,'pine'],[420,90,51,'pine'],[465,57,38,'cypress'],
  [1130,104,53,'pine'],[1194,102,35,'olive'],[1266,137,45,'pine'],
  [1510,166,50,'pine'],[1555,188,42,'olive'],[1472,625,45,'pine'],
  [1020,623,33,'olive'],[1071,655,49,'pine'],[82,489,48,'pine'],
  [140,552,43,'olive'],[166,666,46,'pine'],
].map(([x,y,size,kind]) => ({x,y,size,kind})).filter(p => streetClearance(p.x,p.y)<-22)]
  .sort((a,b) => a.y-b.y);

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

function variation(x,y) {
  let n = Math.imul(x|0,374761393)+Math.imul(y|0,668265263);
  n = Math.imul(n^(n>>>13),1274126177);
  return ((n^(n>>>16))>>>0)/4294967296;
}

function parkShadow(ctx,{x,y,size,kind}) {
  const scale = size*(kind==='pine' ? 1.24 : 1);
  const sx = x+2.25*scale, sy = y+.8*scale;
  const length = Math.hypot(sx-x,sy-y);
  ctx.save();
  ctx.translate(x,y);
  ctx.rotate(Math.atan2(sy-y,sx-x));
  const penumbra = ctx.createLinearGradient(0,-scale*.52,0,scale*.52);
  penumbra.addColorStop(0,'#51486600');
  penumbra.addColorStop(.38,'#51486648');
  penumbra.addColorStop(.63,'#51486648');
  penumbra.addColorStop(1,'#51486600');
  oval(ctx,length*.48,0,length*.62,scale*.48,penumbra);
  line(ctx,[[0,0],[length*.78,0]],'#51486630',scale*.105);
  for (let i=0;i<5;i++) {
    const off = variation(x+i,y+19);
    oval(ctx,length*(.63+off*.48),(i-2)*scale*.17,scale*(.41+off*.34),scale*.27,'#55486224');
  }
  ctx.restore();
}

function parkTree(ctx,{x,y,size,kind}) {
  const cypress = kind==='cypress';
  const pine = kind==='pine';
  const h = size*(cypress ? 2.2 : pine ? 1.48 : 1.18);
  const spread = size*(cypress ? .26 : pine ? 1.16 : .91);
  const top = y-h;
  const bark = '#634d46';
  shape(ctx,[[x-5,y+1],[x-3,y-12],[x-7,top+7],[x-1,top-5],
    [x+3,top+17],[x+5,y-9],[x+9,y+1]],bark);
  line(ctx,[[x-3,y-2],[x-4,y-15],[x-9,top+7]],'#bc8e65',2.2);
  if (!cypress) {
    line(ctx,[[x,y-12],[x+10,top+9],[x+23,top-2]],bark,4.1);
    line(ctx,[[x-2,y-18],[x-16,top+10],[x-23,top+1]],'#7a5849',3.3);
  }
  const shade = cypress ? '#334e48' : pine ? '#3d5a45' : '#466351';
  const mid = cypress ? '#526c54' : pine ? '#66804c' : '#718852';
  const light = cypress ? '#a4a970' : pine ? '#b5bb65' : '#c1c57d';
  oval(ctx,x+spread*.18,top+size*.08,spread,size*(cypress ? .64 : .43),shade);
  for (let i=0;i<13;i++) {
    const a=variation(x+i*21,y-17), b=variation(y+i*29,x+13);
    const px=x+(a-.54)*spread*1.67;
    const py=top+(b-.58)*size*(cypress ? 1.3 : .65);
    const rx=spread*(.17+a*.32), ry=size*(.091+b*.12);
    oval(ctx,px,py,rx,ry,i%3 ? mid : shade);
    oval(ctx,px-rx*.32,py-ry*.45,rx*.47,ry*.43,i%3 ? '#ffffff12' : light);
  }
  for (let i=0;i<7;i++) {
    const a=variation(x+i*33,y-8), b=variation(y+i*71,x+3);
    oval(ctx,x-spread*.45+(a-.3)*spread,top-size*.11-b*size*.34,
      spread*(.08+a*.13),size*(.055+b*.06),light);
  }
}

function stripedAwning(ctx,x,y,width) {
  shape(ctx,[[x,y],[x+width,y],[x+width+4,y+7],[x+4,y+7]],'#ead3a9',ink,.8);
  for (let stripe=1;stripe<6;stripe+=2) {
    const s=x+stripe*width/6, end=s+width/6;
    shape(ctx,[[s,y],[end,y],[end+4,y+7],[s+4,y+7]],'#aa6557');
  }
}

function overlookingTerrace(ctx) {
  const {x} = route.start;
  const jointY = 151;
  const lip = 99;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x-lip,jointY);
  ctx.bezierCurveTo(x-102,118,x-143,106,x-143,42);
  ctx.bezierCurveTo(x-143,-29,x-84,-84,x,-84);
  ctx.bezierCurveTo(x+84,-84,x+143,-29,x+143,42);
  ctx.bezierCurveTo(x+143,106,x+102,118,x+lip,jointY);
  ctx.closePath();
  ctx.fillStyle = '#e4d4b9';
  ctx.fill();
  ctx.strokeStyle = '#bfa88b';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.clip();
  stoneCourses(ctx,x-145,-85,x+145,jointY);
  ctx.restore();
  line(ctx,[[x-lip,jointY],[x+lip,jointY]],'#a9957e',1.8);
}

function stoneCourses(ctx,left,top,right,bottom) {
  for (let y=Math.ceil(top/19)*19;y<=bottom;y+=19) {
    line(ctx,[[left,y],[right,y]],'#ac967c49',.9);
    const shift=(Math.round(y/19)&1)*16;
    for (let x=Math.ceil((left-shift)/33)*33+shift;x<=right;x+=33) {
      line(ctx,[[x,y],[x,y+19]],'#ac967c49',.9);
    }
  }
}

function balustrade(ctx,points) {
  line(ctx,points,'#aa8e76',5);
  for (const [x,y] of points) {
    shape(ctx,[[x-3,y],[x-3,y-9],[x-1,y-14],[x+2,y-14],[x+3,y-8],[x+3,y]],
      '#dec8a8','#a88f76',.8);
  }
  line(ctx,points.map(([x,y])=>[x,y-15]),'#ead9bc',4.5);
}

const parkHedges = [[470,443,46,22],[770,476,70,37],[695,490,28,21],
  [295,443,48,25],[1166,515,37,29],[1493,370,44,24]];
const parkFences = [[155,215],[1120,340],[1275,615]];
const plazaFurniture = [[1120,1192],[680,1491]];
const overlookBench = {x:route.start.x-147,y:67};
const overlookSign = {x:route.start.x+115,y:76};

function sceneryBox(x,y,left,right,top,bottom) {
  const hy = projectedGroundY(x,y);
  const sx = x+hy*.235;
  return {left:sx+left,right:sx+right,top:hy+top,bottom:hy+bottom};
}

function boxesOverlap(a,b,gap=3) {
  return a.left<b.right+gap && a.right+gap>b.left &&
    a.top<b.bottom+gap && a.bottom+gap>b.top;
}

function treeBoxes({x,y,size,kind}) {
  const height = size*(kind==='cypress' ? 2.2 : kind==='pine' ? 1.48 : 1.18);
  const radius = size*(kind==='cypress' ? .34 : kind==='pine' ? 1.13 : .93);
  return [
    sceneryBox(x,y,-7-height*.1,9,-height*.78,5),
    sceneryBox(x,y,-radius-height*.235,radius-height*.235,-height-size*.38,-height+size*.43),
  ];
}

function arrangeScenery() {
  const {parkPavilion:p,gardenFountain:f} = route;
  const occupied = [
    sceneryBox(p.x,p.y+p.depth,-26,p.width+6,-p.depth-43,6),
    sceneryBox(f.x,f.y,-f.rx-8,f.rx+8,-f.ry-26,f.ry+5),
    ...[route.catBench,overlookBench].map(b=>sceneryBox(b.x,b.y,-6,49,-7,11)),
    sceneryBox(overlookSign.x,overlookSign.y,-28,20,-42,6),
    ...route.signs.map(s=>sceneryBox(s.x,s.y,-28,20,-42,6)),
    ...route.lamps.map(l=>sceneryBox(l.x,l.y,-34,24,-107,13)),
    ...plazaFurniture.map(([x,y])=>sceneryBox(x,y,-32,37,-50,28)),
    ...parkFences.map(([x,y])=>sceneryBox(x,y,-6,68,-19,8)),
    ...Array.from({length:13},(_,i) => {
      const a = Math.PI+i*Math.PI/12;
      return sceneryBox(route.start.x+139*Math.cos(a),41+122*Math.sin(a),-14,14,-20,7);
    }),
  ];
  const reserve = boxes => {
    if (boxes.some(box=>occupied.some(other=>boxesOverlap(box,other)))) return false;
    occupied.push(...boxes);
    return true;
  };
  const benches = [];
  const alternatives = [{x:110,y:345},{x:1450,y:720},{x:80,y:730}];
  for (const original of [...route.parkBenches,...alternatives]) {
    if (benches.length===route.parkBenches.length) break;
    for (const [dx,dy] of [[0,0],[-38,0],[32,0],[0,30],[0,-30],[-43,28],[33,28]]) {
      const b = {x:original.x+dx,y:original.y+dy};
      if ([-10,9,28,45].some(offset=>streetClearance(b.x+offset,b.y+5)>-15)) continue;
      if (!reserve([sceneryBox(b.x,b.y,-13,46,-7,11)])) continue;
      benches.push(b);
      break;
    }
  }
  const beds = route.parkFlowerbeds.filter(b =>
    reserve([sceneryBox(b.x,b.y,-b.rx,b.rx,-b.ry,b.ry)]));
  const hedges = parkHedges.filter(([x,y,rx,ry]) => streetClearance(x,y)<-25 &&
    reserve([sceneryBox(x,y,-rx,rx,-ry,ry+5)]));
  const trees = [];
  const coastTrees = route.props.filter(p=>p.y>=route.parkPaintEnd &&
    !((p.x===1055 || p.x===785) && p.y===1255) &&
    p.x<shoreX(p.y)-40 && streetClearance(p.x,p.y)<-9)
    .map(p=>({...p,kind:'olive'}));
  for (const original of [...parkTreeCandidates,...coastTrees]) {
    for (const [dx,dy] of [[0,0],[-22,0],[22,0],[0,24],[0,-24],[-35,18],[35,18]]) {
      const tree = {...original,x:original.x+dx,y:original.y+dy};
      if (streetClearance(tree.x,tree.y)>-15 || tree.x>shoreX(tree.y)-30 ||
          tree.y<route.bounds.top+10 || tree.x<route.bounds.left+12 ||
          route.buildings.some(b=>tree.x>b.x-12 && tree.x<b.x+b.width+12 &&
            tree.y>b.y-12 && tree.y<b.y+b.depth+12)) continue;
      if (!reserve(treeBoxes(tree))) continue;
      trees.push(tree);
      break;
    }
  }
  return {benches,beds,hedges,trees:trees.sort((a,b)=>
    projectedGroundY(a.x,a.y)-projectedGroundY(b.x,b.y))};
}

const scenery = arrangeScenery();
const treeSprites = new Map();

function drawUprightTree(ctx,tree) {
  let sprite = treeSprites.get(tree);
  if (!sprite) {
    const canvas = document.createElement('canvas');
    const left = Math.ceil(tree.size*1.35+9), top = Math.ceil(tree.size*2.7+12);
    canvas.width = 2*left;
    canvas.height = top+9;
    const paint = canvas.getContext('2d');
    paint.translate(left,top);
    // Keep the foliage seeded by the world position even in the local sprite.
    paint.translate(-tree.x,-tree.y);
    parkTree(paint,tree);
    sprite = {canvas,left,top};
    treeSprites.set(tree,sprite);
  }
  ctx.drawImage(sprite.canvas,tree.x-sprite.left,projectedGroundY(tree.x,tree.y)-sprite.top);
}

export function drawScenery(ctx,view,rider,foreground) {
  const riderY = projectedGroundY(rider.x,rider.y);
  for (const tree of scenery.trees) {
    if (tree.x<view.left-75 || tree.x>view.right+75 ||
        tree.y<view.top-20 || tree.y>view.bottom+120) continue;
    const y = projectedGroundY(tree.x,tree.y);
    if ((y>riderY)!==foreground) continue;
    const obscures = foreground && Math.abs(tree.x-rider.x)<tree.size*1.3 && y-riderY<tree.size*2.6;
    if (obscures) ctx.globalAlpha=.6;
    drawUprightTree(ctx,tree);
    if (obscures) ctx.globalAlpha=1;
  }
}

function parkGardens(ctx) {
  const {x} = route.start;
  const points = Array.from({length:25},(_,i) => {
    const a = Math.PI+i*Math.PI/24;
    return [x+139*Math.cos(a),41+122*Math.sin(a)];
  });
  balustrade(ctx,points);
  for (const [cx,cy,rx,ry] of scenery.hedges) {
    oval(ctx,cx+10,cy+7,rx,ry,'#69715138');
    for(let i=0;i<11;i++){
      const a=i*Math.PI*2/11;
      const dx=Math.cos(a)*rx*.69,dy=Math.sin(a)*ry*.56;
      oval(ctx,cx+dx,cy+dy,rx*.36,ry*.41,i%3 ? '#788c61' : '#647b58');
      oval(ctx,cx+dx-3,cy+dy-3,3.8,2.8,i%2 ? '#f0ce99' : '#d79a91');
    }
    for(let i=0;i<8;i++){
      const gx=cx+(i-4)*9, gy=cy+ry*.75;
      line(ctx,[[gx,gy],[gx+3,gy-6-(i%3)*3]],'#728651',1.8);
    }
  }
}

export function drawSceneryFurniture(ctx,view) {
  for (const b of [route.catBench,overlookBench]) {
    if (b.y>view.top-20 && b.y<view.bottom+25) bench(ctx,b.x,projectedGroundY(b.x,b.y));
  }
  for (const p of scenery.benches) {
    if(p.x<view.left-50 || p.x>view.right+30 || p.y<view.top-20 || p.y>view.bottom+25) continue;
    const y = projectedGroundY(p.x,p.y);
    bench(ctx,p.x,y);
    oval(ctx,p.x-8,y+4,4,3,'#c3846d',ink);
    oval(ctx,p.x-8,y,5,3,'#849577');
  }
  for (const p of [overlookSign,...route.signs]) {
    if (p.y>view.top-20 && p.y<view.bottom+60) streetSign(ctx,p.x,projectedGroundY(p.x,p.y));
  }
  if (view.top>700 || view.bottom<360) return;
  const {x,width:w,depth:d,y:ground} = route.parkPavilion;
  const y = projectedGroundY(x,ground+d)-d;
  oval(ctx,x+w*.7,y+d,49,12,'#747e9260');
  shape(ctx,[[x,y],[x+w,y],[x+w,y+d],[x,y+d]],'#e4d6ba',ink,1.3);
  for (const column of [3,w/2,w-3]) line(ctx,[[x+column,y+d],[x+column-7,y+d-28]],'#f6e5c4',5);
  shape(ctx,[[x-12,y-20],[x+w*.48,y-40],[x+w+3,y-20],[x+w-8,y+12],[x-10,y+11]],'#768773',ink,1.5);
  line(ctx,[[x-12,y-20],[x+w+3,y-20]],'#b2b99a',2);
  stripedAwning(ctx,x-2,y+d-23,w-4);
  const fountain = route.gardenFountain;
  paintPlanter(ctx,{...fountain,y:projectedGroundY(fountain.x,fountain.y)});
}

function parkDetails(ctx) {
  for (const p of scenery.beds) {
    oval(ctx,p.x,p.y,p.rx,p.ry,'#849577','#e4d6ba');
    for (let i=-2;i<=2;i++) oval(ctx,p.x+i*8,p.y+i%2*4,2.6,2.6,i%2 ? '#c28e9c' : '#ead2a3');
  }
  for (const [px,py] of parkFences) {
    line(ctx,[[px,py+4],[px+63,py+4]],'#747e924d',4);
    for (let i=0;i<64;i+=9) line(ctx,[[px+i,py],[px+i,py-15]],'#536c59',1.8);
    line(ctx,[[px,py-13],[px+63,py-13]],'#536c59',1.6);
  }
}

function neighborhoodDetails(ctx) {
  const {cafe,bicycle,laundry} = route.neighborhood;
  const x = cafe.x, y = cafe.y;
  for (const dx of [0,20]) {
    oval(ctx,x+dx+7,y+6,10,4,'#747e924d');
    line(ctx,[[x+dx,y],[x+dx,y-14]],'#665248',2);
    oval(ctx,x+dx,y-14,11,6,dx ? '#d9bb8d' : '#b56e5b',ink);
    oval(ctx,x+dx,y+4,4,3,'#ead2aa',ink);
  }
  const bx = bicycle.x, by = bicycle.y;
  for (const dx of [0,15]) oval(ctx,bx+dx,by,5,5,null,'#45495e');
  line(ctx,[[bx,by],[bx+6,by-9],[bx+10,by],[bx+15,by],[bx+13,by-10]],'#768773',1.6);
  const lx = laundry.x, ly = laundry.y;
  line(ctx,[[lx,ly],[lx,ly-24],[lx+19,ly-18],[lx+44,ly-23],[lx+44,ly]],'#766558',1.3);
  for (let i=0;i<3;i++) shape(ctx,[[lx+7+i*10,ly-22],[lx+13+i*10,ly-21],
    [lx+14+i*10,ly-13],[lx+7+i*10,ly-14]],['#e4d6ba','#a97170','#8d9f9b'][i]);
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

function paintPlanter(ctx, {x,y,rx,ry,size,variant,fountain,circular}) {
  oval(ctx,x+size*.96,y+size*.48,rx+size*.66,ry*.77,'#4938525c');
  oval(ctx,x,y,rx,ry,'#80766b','#655e5a');
  oval(ctx,x,y-5,rx,circular ? ry : ry-2,'#d7c9ae','#746a61');
  oval(ctx,x,y-5,rx-7,circular ? ry-7 : ry-8,'#827d64','#aaa187');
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
    if (circular) {
      oval(ctx,x,y-2,44,44,'#99836c','#8c8278');
      oval(ctx,x,y-7,44,44,'#e2d4b8','#8c8278');
      oval(ctx,x,y-7,37,37,'#7aa7ab','#eee3c7');
      oval(ctx,x,y-7,32,32,'#83b0ae');
    } else {
      oval(ctx,x,y-5,44,32,'#d7c9ae','#8c8278');
      oval(ctx,x,y-7,37,26,'#7aa7ab','#eee3c7');
    }
    line(ctx,[[x-16,y-7],[x+5,y-12],[x+19,y-9]],'#d4eeea',2.2);
    oval(ctx,x,y-8,8,5,'#c7ddd5');
    line(ctx,[[x,y-8],[x-3,y-18],[x,y-28],[x+3,y-18]],'#edfaf1',2);
  }

}

function paintPlazaIsland(ctx,{x,y,rx}) {
  oval(ctx,x+21,y+13,rx+15,rx*.93,'#6757632d');
  oval(ctx,x,y,rx,rx,'#ebdcc1','#a9957b');
  oval(ctx,x,y,rx-8,rx-8,'#9CA98A');
  oval(ctx,x,y,rx-11,rx-11,null,'#899779');
  for (const sign of [-1,1]) {
    const bx = x+sign*64;
    for (const side of [-1,1]) {
      const by = y+side*25;
      oval(ctx,bx,by,13,9,'#72896E','#b8a58d');
      for (let i=0;i<5;i++) {
        const a=i*Math.PI*2/5;
        oval(ctx,bx+Math.cos(a)*7,by+Math.sin(a)*4,2.1,1.9,i%2 ? '#eed4a9' : '#d5aa8b');
      }
    }
  }
  for (const [px,py] of plazaFurniture) {
    parkShadow(ctx,{x:px,y:py,size:19});
    parkTree(ctx,{x:px,y:py,size:21,kind:'olive'});
    bench(ctx,px-15,py+17);
  }
}

export function drawPlazaFountain(ctx,time,animate=true) {
  const {x,y:ground} = route.planters[0];
  const y = projectedGroundY(x,ground);
  const rim = '#EEE0C5', stone = '#B9A78E', shadow = '#978974';
  oval(ctx,x+22,y+17,67,48,'#63556835');
  oval(ctx,x,y+2,57,51,shadow,'#8e7965');
  oval(ctx,x,y-9,57,51,stone,'#8e7965');
  oval(ctx,x,y-13,57,51,rim,'#9b856d');
  oval(ctx,x,y-13,49,43,'#a4a492');
  oval(ctx,x,y-10,46,39,'#8AAFB5','#C3D3CC');
  oval(ctx,x,y-10,36,29,null,'#B7D3D4');
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(x,y-10,45,38,0,0,Math.PI*2);
  ctx.clip();
  const t = animate ? time : .45;
  for (let i=0;i<4;i++) {
    const phase=(t*.61+i*.25)%1;
    ctx.globalAlpha=(1-phase)*.55;
    oval(ctx,x+Math.sin(i*2)*16,y+3+i%2*8,6+phase*18,3+phase*10,null,'#ebf2da');
  }
  ctx.globalAlpha = 1;
  line(ctx,[[x-36,y+1],[x-24,y-1],[x-18,y]],'#d4e4d9',1.8);
  line(ctx,[[x+19,y+15],[x+31,y+12]],'#e4eee0',1.3);
  ctx.restore();
  oval(ctx,x+3,y+1,19,12,'#71969c');
  oval(ctx,x,y-5,15,12,stone,'#8f7c67');
  shape(ctx,[[x-10,y-9],[x-6,y-38],[x+6,y-38],[x+10,y-9]],stone,shadow,1.4);
  line(ctx,[[x-5,y-12],[x-2,y-36]],rim,2.5);
  oval(ctx,x,y-36,22,12,shadow);
  oval(ctx,x,y-40,22,12,stone,shadow);
  oval(ctx,x,y-44,22,11,rim,shadow);
  oval(ctx,x,y-44,16,7,'#9ABFC3');
  ctx.beginPath();
  ctx.moveTo(x,y-47);
  ctx.quadraticCurveTo(x-3,y-59-Math.sin(t*6)*2,x,y-68);
  ctx.strokeStyle='#e7f2eb';
  ctx.lineWidth=1.3;
  ctx.stroke();
  for (const [i,dx] of [-21,0,21].entries()) {
    const wave=Math.sin(t*7+i)*2;
    ctx.beginPath();
    ctx.moveTo(x,y-49);
    ctx.quadraticCurveTo(x+dx*.6,y-66+wave,x+dx,y-14+(i%2)*6);
    ctx.strokeStyle='#e6f4e3bd';
    ctx.lineWidth=1.1;
    ctx.stroke();
    const phase=(t*.75+i*.31)%1;
    oval(ctx,x+dx*(.55+phase*.45),y-42+phase*29,1.3,1.8,'#f2faf1');
  }
}

export function drawPlanterTrees(ctx, rider, foreground) {
  for (const planter of route.planters) {
    if (planter.fountain || (planter.y > rider.y) !== foreground) continue;
    const crossingCanopy = foreground && Math.abs(planter.x-rider.x) < planter.size+10 &&
      planter.y-rider.y < planter.size*1.9;
    ctx.save();
    if (crossingCanopy) ctx.globalAlpha = .67;
    tree(ctx,planter.x,projectedGroundY(planter.x,planter.y)-6,planter.size,planter.variant,true);
    ctx.restore();
  }
}

function lampPaving(ctx, {x,y}) {
  oval(ctx,x,y,29,19,'#a19a91','#79716b');
  oval(ctx,x,y,23,14,'#b5aaa0','#d3c4b1');
  for (let i=0;i<8;i++) {
    const a=i*Math.PI/4;
    line(ctx,[[x+23*Math.cos(a),y+14*Math.sin(a)],[x+29*Math.cos(a),y+19*Math.sin(a)]],'#82786d',1.4);
  }
}

export const tileSize = 512;
const tileBleed = 3;
function composeBuildings() {
  const fronts = route.buildings.map(b => ({...b}));
  for (const front of fronts) {
    for (const side of [-1,1]) {
      const wall = side<0 ? front.x : front.x+front.width;
      const limit = front.width<70 ? 12 : 16;
      for (let extra=limit;extra>=3;extra-=3) {
        const left = side<0 ? wall-extra : wall;
        const right = left+extra;
        const overlaps = fronts.some(other => other!==front && left<other.x+other.width &&
          right>other.x && front.y<other.y+other.depth && front.y+front.depth>other.y);
        if (overlaps) continue;
        let clear = true;
        for (let x=left;x<=right && clear;x+=3) {
          for (let y=front.y;y<=front.y+front.depth;y+=3) {
            if (streetClearance(x,y)>-7) { clear=false; break; }
          }
        }
        if (!clear || right>shoreX(front.y+front.depth)-14) continue;
        if (side<0) front.x = left;
        front.width += extra;
        break;
      }
    }
  }
  return fronts;
}

const buildingFronts = composeBuildings();

function paintBuilding({width:w,depth:d,height,variant,district}) {
  const h = Math.round(Math.min(w*1.52,height*(1.13+variant%4*.034)));
  const offset = Math.ceil(h*.38)+3;
  const canvas = document.createElement('canvas');
  canvas.width = w+offset+4;
  canvas.height = d+h+38;
  const ctx = canvas.getContext('2d');
  ctx.translate(offset,h+34);
  const western = district==='west';
  const facadeColors = ['#b68873','#c9aa8c','#d9c6a9','#c59983','#aaa09a','#c0927b'];
  const material = brickwork[variant%brickwork.length];
  const c = {...material,side:['#8e7c7a','#938481','#9e8a7f'][variant%3],wall:facadeColors[variant%6]};
  const a = -h*.38, b = -h;
  shape(ctx,[[w,0],[w,d],[w+a,d+b],[w+a,b]],c.side,'#675761',1);
  shape(ctx,[[0,d],[w,d],[w+a,d+b],[a,d+b]],c.wall,'#715e5c',1);
  shape(ctx,[[0,d],[w,d],[w-4,d-10],[-4,d-10]],'#947b70');
  for(let course=9;course<h;course+=10) {
    const shift=-course*.38;
    line(ctx,[[shift+1,d-course],[shift+w-1,d-course]],'#79645d32',.8);
    if(course%20===9) line(ctx,[[w+shift,d-course],[w+shift,-course]],'#66596543',.8);
  }
  if (d>=43) {
    for(let floor=18;floor<h-9;floor+=24) {
      const sx=w-floor*.38;
      for(let along=12;along<d-12;along+=22) {
        line(ctx,[[sx,along-floor],[sx,along+8-floor]],'#736474',4);
        line(ctx,[[sx+.3,along+8-floor],[sx+.3,along+10-floor]],'#beaa95',2);
      }
    }
  }
  const windowStep = western && variant===1 ? 17 : 23;
  const groundFloor = western && variant===3 ? 26 : 16;
  for (let floor=groundFloor; floor<h-8; floor+=23) {
    for (let x=western ? 9 : 15; x<w-10; x+=windowStep) {
      ctx.fillStyle = c.trim;
      ctx.fillRect(x-floor*.38,d-floor-3,13,16);
      ctx.fillStyle = (x+floor+variant)%4 ? '#575469' : '#ecd2a2';
      ctx.fillRect(x-floor*.38+2,d-floor,9,10);
      if (western || variant%2===0) {
        ctx.fillStyle = '#768773';
        ctx.fillRect(x-floor*.38-2,d-floor-1,2.5,13);
        ctx.fillRect(x-floor*.38+13,d-floor-1,2.5,13);
        if (variant===4 || (variant===2 && floor>20)) {
          line(ctx,[[x-floor*.38-4,d-floor+8],[x-floor*.38+14,d-floor+8]],'#45495e',1.5);
          for (let bar=0;bar<4;bar++) {
            const bx=x-floor*.38+bar*4-2;
            line(ctx,[[bx,d-floor+4],[bx,d-floor+8]],'#45495e',.9);
          }
        }
      }
    }
  }
  if (variant===3 || (!western && variant===8)) {
    ctx.fillStyle = '#594c52';
    ctx.fillRect(4,d-14,w-13,12);
    ctx.fillStyle = '#d6b384';
    ctx.fillRect(6,d-12,w-26,8);
    ctx.fillStyle = '#765247';
    ctx.fillRect(w-20,d-12,7,12);
    stripedAwning(ctx,2,d-16,w-12);
    ctx.font = 'bold 6px system-ui';
    ctx.fillStyle = '#533e45';
    ctx.fillText(w>65 ? 'CAFFÈ' : 'FORNO',8,d-21);
  }
  if (western && variant===5) {
    shape(ctx,[[w*.4,d],[w*.4,d-13],[w*.52,d-18],[w*.63,d-13],[w*.63,d]],'#64745e',ink,.9);
  }
  const ridge = b-(western && variant===4 ? 4 : 12);
  const roof = western && variant!==4 ? '#9d7062' : ['#687a7b','#8b6860','#626c79','#a47766','#796971'][variant%5];
  shape(ctx,[[a,b],[w+a,b],[w+a,d+b],[a,d+b]],roof,ink,1.5);
  shape(ctx,[[a,d/2+ridge],[w+a,d/2+ridge],[w+a,d+b],[a,d+b]],roof,'#665558',1);
  for (let course=5;course<d/2-2;course+=7) {
    line(ctx,[[a+2,d+b-course],[w+a-2,d+b-course]],'#4f40483d',.8);
    for (let column=8+(course%2)*4;column<w-5;column+=9) {
      line(ctx,[[a+column,d+b-course],[a+column,d+b-course-4]],'#ebbd9b30',.65);
    }
  }
  if (variant%3!==1) {
    const cx=a+w*.7, cy=b+d*.33;
    shape(ctx,[[cx,cy],[cx,cy-14],[cx+7,cy-14],[cx+8,cy]],'#9c695b',ink,1);
    line(ctx,[[cx-1,cy-14],[cx+8,cy-14]],'#e4b390',2);
  }
  line(ctx,[[a+1,d+b],[w+a-1,d+b]],'#e8c39b',2.4);
  line(ctx,[[a+2,d/2+ridge],[w+a-2,d/2+ridge]],'#f7dabb68',1.7);
  return {canvas,offset,roofOffset:h+34};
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

function palm(ctx,x,y) {
  oval(ctx,x+28,y+9,32,8,'#74768d43');
  line(ctx,[[x,y],[x+5,y-20],[x-3,y-45]],'#8f7361',6);
  line(ctx,[[x-2,y-2],[x+2,y-22],[x-5,y-44]],'#c5a180',1.8);
  for(const [dx,dy] of [[-25,5],[-29,-8],[-14,-18],[11,-17],[29,-3],[22,9]]){
    shape(ctx,[[x-4,y-44],[x+dx*.6,y-51+dy*.6],[x+dx,y-44+dy],
      [x+dx*.54,y-42+dy*.52]],dy<0 ? '#a5ae83' : '#687f62','#526954',.7);
  }
}

function coastFixtures(ctx) {
  const edge = route.shore.map(({x,y})=>[x,y]);
  line(ctx,edge.map(([x,y])=>[x+8,y]),'#6d888e',21);
  line(ctx,edge.map(([x,y])=>[x+3,y]),'#a79580',15);
  line(ctx,edge.map(([x,y])=>[x-5,y]),'#e4d4b9',18);
  const ledges=[[1774,1859],[1941,2240],[2308,2460]];
  for(const [first,last] of ledges) {
    const points=[];
    for(let y=first;y<=last;y+=16) points.push([shoreX(y)-8,y]);
    balustrade(ctx,points);
  }
  for(const y of [1878,2265]) {
    const x=shoreX(y);
    for(let step=0;step<5;step++) {
      const px=x-8+step*6;
      shape(ctx,[[px,y-step*2],[px+6,y-step*2-2],[px+6,y+22-step],[px,y+23-step]],
        step%2 ? '#cbbb9e' : '#e5d2af','#af9c86',.8);
    }
  }
  ctx.save();
  ctx.translate(shoreX(2332)-12,2332);
  ctx.rotate(Math.PI/2);
  bench(ctx,0,0);
  ctx.restore();
  const fx=1090,fy=2404;
  if(streetClearance(fx+40,fy+26)<-8) {
    oval(ctx,fx+44,fy+27,62,20,'#74768d3d');
    shape(ctx,[[fx,fy],[fx+60,fy],[fx+60,fy+27],[fx,fy+27]],'#c58b73','#625568',1.5);
    shape(ctx,[[fx-9,fy],[fx+13,fy-20],[fx+58,fy-20],[fx+66,fy]],'#956c69','#625568',1.5);
    stripedAwning(ctx,fx+4,fy+5,48);
    ctx.font = 'bold 7px system-ui';
    ctx.fillStyle = '#eee1c5';
    ctx.fillText('CAFFÈ MARE',fx+9,fy-3);
    line(ctx,[[fx+8,fy+25],[fx+48,fy+25]],'#ead3a9',3);
  }
}

const mooredBoats = [
  {y:1860,length:125,beam:37,hull:'#a27364',deck:'#c9a981',type:'fishing'},
  {y:2120,length:155,beam:39,hull:'#e4dbc2',deck:'#c6a987',type:'sail'},
  {y:2360,length:135,beam:43,hull:'#68868a',deck:'#dfc8a4',type:'launch'},
];

function drawMooredBoat(ctx,boat,time) {
  const {y,length,beam,hull,deck,type} = boat;
  const bank = shoreX(y);
  const tangentX = (shoreX(y+35)-shoreX(y-35))/70;
  const norm = Math.hypot(1,tangentX);
  const sway = Math.sin(time*.85+y)*1.3;
  const float = Math.cos(time*.91+y)*1.05;
  const x = bank+beam*.5+22+sway;
  const point = (side,along,height=0) => {
    const wx = x+(side+along*tangentX)/norm;
    const wy = y+(along-side*tangentX)/norm;
    return [wx,projectedGroundY(wx,wy)-height+float];
  };
  const path = (points,fill,stroke,width=1) =>
    shape(ctx,points.map(p=>point(...p)),fill,stroke,width);
  const stroke = (points,color,width=1) =>
    line(ctx,points.map(p=>point(...p)),color,width);
  const bow = -length*.5, stern = length*.5, side = beam*.5;
  const outline = [[0,bow],[-side*.73,bow+17],[-side,bow+39],[-side,stern-14],
    [-side*.67,stern],[side*.67,stern],[side,stern-14],[side,bow+39],[side*.73,bow+17]];

  path(outline.map(([w,l])=>[w+7,l+5,-5]),'#416d863c');
  for (const sign of [-1,1]) {
    const postY = y+sign*length*.44;
    const postX = shoreX(postY)-5;
    const post = projectedGroundY(postX,postY);
    const [rx,ry] = point(-side*.91,sign*length*.32,7);
    oval(ctx,postX+1,post,5.4,3.8,'#827567','#5b5960');
    oval(ctx,postX,post-4,4.4,2.7,'#a49a87');
    ctx.beginPath();
    ctx.moveTo(postX,post-3);
    ctx.quadraticCurveTo((postX+rx)/2,(post+ry)/2+7,rx,ry);
    ctx.strokeStyle='#66584d';
    ctx.lineWidth=1.6;
    ctx.stroke();
  }
  path(outline,'#59636e','#53616c',1.25);
  path(outline.map(([w,l])=>[w,l,4]),hull,'#59616a',1.15);
  path(outline.map(([w,l])=>[w*.85,l*.91,7]),deck,'#857367',1);
  stroke([[side*.97,bow+19,5],[side,bow+40,5],[side,stern-18,5],[side*.6,stern,5]],'#ede1ca',1.5);
  for (const along of [-13,-3,7,17,27,37]) {
    if (along>stern-12) continue;
    stroke([[-side*.73,along,8],[side*.73,along,8]],'#7d6a5a58',.85);
  }
  path([[-9,stern-24,8],[9,stern-24,8],[10,stern-10,8],[-10,stern-10,8]],'#737780','#897a6b');
  if (type==='sail') {
    stroke([[0,-16,8],[0,-16,69]],'#605c63',2);
    path([[0,-16,62],[2,-16,12],[13,19,12]],'#f0e5cc','#b6a68c',1);
    stroke([[0,-16,12],[15,26,10]],'#9a8672',1.3);
    stroke([[0,-16,65],[0,bow+8,8]],'#6c666964',.8);
  } else {
    const cabin = type==='launch' ? -4 : 9;
    path([[12,cabin-16,8],[12,cabin+12,8],[12,cabin+12,21],[12,cabin-16,21]],'#93a1a1','#74818a');
    path([[-12,cabin+12,8],[12,cabin+12,8],[12,cabin+12,21],[-12,cabin+12,21]],'#c5b697','#8c8173');
    path([[-12,cabin-16,21],[12,cabin-16,21],[12,cabin+12,21],[-12,cabin+12,21]],'#e4d8c0','#8c8173');
    stroke([[-10,cabin-15,15],[10,cabin-15,15]],'#62818c',3.3);
    stroke([[12,cabin-10,15],[12,cabin+8,15]],'#62818c',3);
  }
  for(const along of [-length*.24,length*.28]){
    const [fx,fy]=point(-side-1,along,4);
    oval(ctx,fx,fy,3,4,'#59636d');
  }
  for(const [w,l] of [[-side*.87,-length*.32],[-side*.87,length*.32]]){
    const [cx,cy]=point(w,l,7);
    oval(ctx,cx,cy,2.6,1.7,'#746858');
  }
}

export function drawCoastLife(ctx,view,time,animate) {
  if(view.bottom<1650 || view.right<1240) return;
  const t = animate ? time : 0;
  for(let y=Math.max(1680,Math.ceil(view.top/26)*26);y<view.bottom+19;y+=26) {
    const bank=shoreX(y);
    for(let x=Math.ceil((bank+16)/53)*53;x<Math.min(view.right+35,bank+430);x+=53){
      const offset=variation(x,y);
      const py=projectedGroundY(x,y)+Math.sin(t*1.35+offset*9)*2;
      ctx.globalAlpha=.16+offset*.22;
      line(ctx,[[x,py],[x+7,py-1],[x+15+offset*7,py]],'#f6e5c4',1.1);
    }
  }
  ctx.globalAlpha=1;
  for (const boat of mooredBoats) {
    const x = shoreX(boat.y);
    if (x>view.right+30 || x+95<view.left ||
        boat.y<view.top-140 || boat.y>view.bottom+140) continue;
    drawMooredBoat(ctx,boat,t);
  }
  for (const y of [1825,1995,2180,2370,2450]) {
    if (y<view.top-20 || y>view.bottom+65) continue;
    const x = shoreX(y)-25;
    if (streetClearance(x,y)<-10) palm(ctx,x,projectedGroundY(x,y));
  }
  const gate = route.finish;
  if (view.bottom>gate.y-45 && view.top<gate.y+65) {
    const y = projectedGroundY(gate.x,gate.y+16);
    const left=gate.x-101, right=gate.x+101;
    line(ctx,[[left,y],[left,y-74]],'#615566',3);
    line(ctx,[[right,y],[right,y-74]],'#615566',3);
    const wire=Array.from({length:11},(_,i)=>[left+i*(right-left)/10,y-74+12*Math.sin(i*Math.PI/10)]);
    line(ctx,wire,'#8e7069',1.2);
    for(const [i,[x,py]] of wire.entries()){
      if(i===0||i===10) continue;
      shape(ctx,[[x-5,py],[x+5,py],[x+Math.sin(t*4+i)*3,py+10]],
        ['#be806a','#e8c39b','#849887'][i%3]);
    }
  }
}

export function drawParkBreeze(ctx,view,time,animate) {
  if(!animate || view.top>route.parkPaintEnd) return;
  for(const {x,y,r} of trailPlants) {
    if(r<.91 || x<view.left || x>view.right || y<view.top || y>view.bottom) continue;
    const py=projectedGroundY(x,y);
    const sway=Math.sin(time*1.8+x*.07)*1.6;
    line(ctx,[[x+2,py],[x+3+sway,py-8]],'#7b8e554d',.9);
  }
}

function paintCityGardens(ctx,x,y) {
  // Joining neighboring forecourts gives each row a continuous ground plane.
  ctx.fillStyle = '#b7a58d';
  ctx.beginPath();
  for (const b of buildingFronts) {
    if (b.x+b.width+18<x || b.x-18>x+tileSize ||
        b.y+b.depth+17<y || b.y-12>y+tileSize) continue;
    ctx.roundRect(b.x-14,b.y-10,b.width+28,b.depth+26,6);
  }
  ctx.fill();
  for (const [gx,gy,rx,ry] of [[756,1835,37,29],[1007,1900,27,42],[756,2115,30,31],
    [1382,1269,28,42],[132,1596,35,27]]) {
    if (gx+rx<x || gx-rx>x+tileSize || gy+ry<y || gy-ry>y+tileSize) continue;
    oval(ctx,gx,gy,rx,ry,'#879274','#baa88c');
    for(let i=0;i<5;i++){
      const a=i*Math.PI*2/5;
      const px=gx+Math.cos(a)*rx*.54, py=gy+Math.sin(a)*ry*.55;
      if(streetClearance(px,py)<-10) oval(ctx,px,py,7,5,i%2 ? '#718267' : '#9ba37d');
    }
    if (streetClearance(gx,gy)<-24) parkTree(ctx,{x:gx,y:gy,size:22,kind:'olive'});
  }
  for(const [gx,gy,length] of [[1394,1159,96],[1394,1350,112],[1394,1518,95],
    [680,1842,108],[680,1985,126],[168,1585,43],[0,1475,60]]) {
    if(gx<x-36 || gx>x+tileSize+36 || gy>y+tileSize+35 || gy+length<y-35) continue;
    shape(ctx,[[gx-23,gy],[gx+22,gy],[gx+22,gy+length],[gx-23,gy+length]],
      '#b9ae8e','#cbb996',1.2);
    line(ctx,[[gx-18,gy+6],[gx-18,gy+length-6]],'#78876a',6);
    for(let d=19;d<length-9;d+=31){
      oval(ctx,gx+5,gy+d,12,8,'#929d76','#c9bc9c');
      oval(ctx,gx+4,gy+d-2,5,4,'#a5ae83');
    }
  }
}

function paintLandscape(ctx,x,y,width,height) {
  const ground = ctx.createLinearGradient(0,route.parkPaintEnd-50,0,route.parkPaintEnd+108);
  ground.addColorStop(0,'#a5ae83');
  ground.addColorStop(.55,'#b5b684');
  ground.addColorStop(1,'#d7b998');
  ctx.fillStyle = ground;
  ctx.fillRect(x,y,width,height);
  const bank = route.shore;
  const bottom = Math.max(y+height,bank.at(-1).y+1);
  const right = Math.max(x+width,bank[0].x+8);
  const coast = bank.map(p => [p.x,p.y]);
  coast.push([bank.at(-1).x,bottom],[right,bottom],[right,bank[0].y]);
  shape(ctx,coast,'#7ba8b5');
  for(const [offset,width,color] of [[34,51,'#87b1b8'],[12,26,'#a4bfbc']]){
    line(ctx,[...bank.map(p=>[p.x+offset,p.y]),[bank.at(-1).x+offset,bottom]],color,width);
  }
  for (const [offset,color,thickness] of [[-25,'#f1dab0',50],[10,'#e4e6cc',4],[24,'#c8dcd4',3],[50,'#c4dddd78',2]]) {
    line(ctx,[...bank.map(p => [p.x+offset,p.y]),[bank.at(-1).x+offset,bottom]],color,thickness);
  }
  for (let row=Math.ceil(y/31)*31;row<y+height;row+=31) {
    const water = shoreX(row);
    for (let column=Math.ceil(x/39)*39;column<x+width;column+=39) {
      const a=variation(column,row);
      const px=column+22*a, py=row+18*variation(row,column);
      if (px>water+74) line(ctx,[[px,py],[px+11+(row&7),py]],'#f6e2b34d',1.6);
      else if (py<route.parkPaintEnd && a>.31 && streetClearance(px,py)<-16) {
        const radius=4+a*10;
        oval(ctx,px,py,radius,2+a*3,a<.57 ? '#637b4a2b' : '#e5d38c37');
        for (let i=0;i<3;i++) {
          const px2=px+(i-1)*radius*.56;
          const h=variation(column+i,row+7)*7+2;
          line(ctx,[[px2,py],[px2+(i-1)*2,py-h]],a>.67 ? '#adb96e' : '#768c51',1);
        }
      }
    }
  }
}

const surfaceResolution = 2;
const stoneThresholdY = 900;
const roadSegments = route.roads.flatMap(street => street.points.slice(1).map((b,i) => {
  const a = street.points[i];
  const dx = b.x-a.x, dy = b.y-a.y;
  const radius = street.width/2;
  const reach = radius+street.sidewalk+12;
  return {x:a.x,y:a.y,dx,dy,inverseLength:1/(dx*dx+dy*dy),radius,
    sidewalk:street.sidewalk,plaza:street.id.startsWith('square-'),
    trail:street.district==='park',left:Math.min(a.x,b.x)-reach,right:Math.max(a.x,b.x)+reach,
    top:Math.min(a.y,b.y)-reach,bottom:Math.max(a.y,b.y)+reach};
}));

function smoothstep(low,high,value) {
  const t = Math.max(0,Math.min(1,(value-low)/(high-low)));
  return t*t*(3-2*t);
}

// The large slabs use a single lattice in world coordinates across all tiles.
function plazaJoint(x,y) {
  const row = Math.floor(y/30);
  const u = x+(row&1 ? 24 : 0);
  const column = Math.floor(u/48);
  const dx = u-column*48, dy = y-row*30;
  const edge = Math.min(dx,48-dx,dy,30-dy);
  return -5*(1-smoothstep(.35,1.8,edge))+(variation(column,row)-.5)*5;
}

function paintRoadSurfaces(ctx,x,y,width,height) {
  const near = roadSegments.filter(s => s.left<x+width && s.right>x &&
    s.top<y+height && s.bottom>y);
  const squares = route.squares.filter(s => s.x+s.rx>x && s.x-s.rx<x+width &&
    s.y+s.ry>y && s.y-s.ry<y+height);
  if (!near.length && !squares.length) return;
  const surface = document.createElement('canvas');
  surface.width = Math.ceil(width/surfaceResolution);
  surface.height = Math.ceil(height/surfaceResolution);
  const paint = surface.getContext('2d');
  const pixels = paint.createImageData(surface.width,surface.height);
  const data = pixels.data;
  for (let row=0; row<surface.height; row++) {
    const wy = y+(row+.5)*surfaceResolution;
    const runs = near.filter(s => s.top<wy && s.bottom>wy);
    const city = smoothstep(stoneThresholdY-1,stoneThresholdY+1,wy);
    for (let col=0; col<surface.width; col++) {
      const wx = x+(col+.5)*surfaceResolution;
      let asphalt = -Infinity, stone = -Infinity, trail = -Infinity, shoulder = -Infinity;
      for (const s of runs) {
        if (wx<s.left || wx>s.right) continue;
        const px = wx-s.x, py = wy-s.y;
        const t = Math.max(0,Math.min(1,(px*s.dx+py*s.dy)*s.inverseLength));
        const clearance = s.radius-Math.hypot(px-t*s.dx,py-t*s.dy);
        shoulder = Math.max(shoulder,clearance+s.sidewalk);
        if (s.trail) trail = Math.max(trail,clearance);
        else if (s.plaza) {
          stone = Math.max(stone,clearance);
        }
        else asphalt = Math.max(asphalt,clearance);
      }
      for (const square of squares) {
        const d = Math.hypot((wx-square.x)/square.rx,(wy-square.y)/square.ry);
        const clearance = (1-d)*Math.min(square.rx,square.ry);
        if (square===route.squares[0]) {
          stone = Math.max(stone,clearance);
        }
        else asphalt = Math.max(asphalt,clearance);
        shoulder = Math.max(shoulder,clearance);
      }
      const paved = Math.max(asphalt,stone);
      const square = route.squares[0];
      const apronX = Math.abs(wx-square.x)-247;
      const apronY = Math.abs(wy-square.y)-168;
      const rim = Math.hypot(Math.max(0,apronX),Math.max(0,apronY))+
        Math.min(0,Math.max(apronX,apronY))-34;
      const courtyard = rim<0;
      if (paved===-Infinity && trail===-Infinity && !courtyard) continue;

      const grain = ((Math.imul(wx|0,97)^Math.imul(wy|0,53))&15)-7;
      const verge = Math.sin(wx*.10+wy*.052)*.9+Math.sin(wx*.067-wy*.11)*.8;
      const paving = smoothstep(-1.5,1.5,paved);
      const sand = smoothstep(-9,2,trail+verge)*(1-paving);
      const trailEdge = (1-smoothstep(1,3,Math.abs(trail+8)))*.68;
      const parkEdge = Math.max(trailEdge,(1-smoothstep(1,3,Math.abs(paved+3)))*.53);
      const curb = Math.max(city*smoothstep(-1.5,1.5,shoulder),(1-city)*parkEdge)*(1-paving-sand);
      // Landscaped beds fill the enclosed gaps behind the curb, outside the road mask.
      const apron = courtyard ? 1-paving-sand : 0;
      const streetCurb = courtyard ? 0 : curb;
      const alpha = paving+sand+streetCurb+apron;
      if (alpha<=0) continue;

      // Each entrance ends at the edge of the continuous arterial lane.
      const plazaStone = stone>0 && asphalt<=0;
      let inlay = 0, stoneDetail = 0;
      if (plazaStone || courtyard) {
        const radius = Math.hypot(wx-900,wy-1345);
        const ring = (1-smoothstep(0,2.4,Math.min(Math.abs(radius-115),Math.abs(radius-145))))*15;
        inlay = smoothstep(115,119,radius)*(1-smoothstep(141,145,radius));
        const sector = inlay ? (Math.atan2(wy-1345,wx-900)+Math.PI)*36/(2*Math.PI) : 0;
        const radialJoint = 1-smoothstep(0,.1,Math.abs(sector-Math.round(sector)));
        const frame = (1-smoothstep(.6,2.2,Math.abs(rim+11)))*9;
        stoneDetail = plazaJoint(wx,wy)*(1-inlay)-ring-radialJoint*inlay*8-frame;
      }
      const joint = plazaStone ? stoneDetail : 0;
      const red = plazaStone ? 212+joint : 83+54*city;
      const green = plazaStone ? 198+joint : 85+51*city;
      const blue = plazaStone ? 173+joint : 89+62*city;
      const bedDistance = courtyard ? Math.min(Math.hypot((wx-1120)/65,(wy-1200)/50),
        Math.hypot((wx-680)/61,(wy-1491)/59)) : Infinity;
      const bed = apron*(1-smoothstep(.95,1.02,bedDistance));
      const garden = bed*(1-smoothstep(.81,.89,bedDistance));
      const cream = streetCurb+bed-garden;
      const apronStone = apron-bed;
      const apronJoint = courtyard ? stoneDetail : 0;
      const mortar = city*(1-smoothstep(.6,1.4,Math.min(
        (wy%19+19)%19,((wx+(Math.floor(wy/19)&1)*16)%33+33)%33)))*6;
      const grit = grain*.43+(Math.sin(wx*.027+wy*.063)+Math.sin(wx*.073-wy*.092))*3.6;
      const worn = 15*smoothstep(-1,34,trail)+grit;
      const i = (row*surface.width+col)*4;
      data[i] = ((red+grain*.3+(plazaStone ? inlay*5 : 0))*paving+(196+worn)*sand+(220-mortar)*cream+129*garden+(208+apronJoint)*apronStone)/alpha;
      data[i+1] = ((green+grain*.3-(plazaStone ? inlay*4 : 0))*paving+(155+worn)*sand+(204-mortar)*cream+146*garden+(194+apronJoint)*apronStone)/alpha;
      data[i+2] = ((blue+grain*.3-(plazaStone ? inlay*9 : 0))*paving+(106+worn)*sand+(179-mortar)*cream+118*garden+(171+apronJoint)*apronStone)/alpha;
      data[i+3] = alpha*255;
    }
  }
  paint.putImageData(pixels,0,0);
  ctx.drawImage(surface,x,y,width,height);
}

const trailPlants = [];
for (const road of route.roads.filter(r => r.district==='park')) {
  let until = 6;
  for (const [i,b] of road.points.slice(1).entries()) {
    const a = road.points[i];
    const length = Math.hypot(b.x-a.x,b.y-a.y);
    const dx = (b.x-a.x)/length, dy = (b.y-a.y)/length;
    for (;until<length;until+=11) {
      for (const side of [-1,1]) {
        const r = variation(a.x+until,side*a.y+i);
        const verge = road.width/2+7+r*15;
        const x = a.x+dx*until-dy*verge*side;
        const y = a.y+dy*until+dx*verge*side;
        if (streetClearance(x,y)<3) trailPlants.push({x,y,r});
      }
    }
    until -= length;
  }
}

function paintTrailPlants(ctx,x,y) {
  for (const p of trailPlants) {
    if (p.x<x-26 || p.x>x+tileSize+26 || p.y<y-25 || p.y>y+tileSize+28) continue;
    const height=4+p.r*8;
    oval(ctx,p.x+3,p.y+1,4.5,2,'#53664435');
    for (let i=-1;i<=1;i++) {
      const px=p.x+i*2.7;
      shape(ctx,[[px-1.6,p.y],[px+i*3-1,p.y-height*(1-Math.abs(i)*.27)],
        [px+1.1,p.y-.6]],i===0 ? '#85934e' : '#6a8146');
    }
    if (p.r>.67) {
      const flower = p.r>.91 ? '#e5a099' : p.r>.8 ? '#fbdf92' : '#f5e6ca';
      const fx=p.x+height*.41, fy=p.y-height*.9;
      line(ctx,[[p.x+2,p.y],[fx,fy]],'#66774c',1);
      for (let i=0;i<5;i++) {
        const a = i*Math.PI*2/5;
        oval(ctx,fx+Math.cos(a)*2.1,fy+Math.sin(a)*1.8,1.8,1.5,flower);
      }
      oval(ctx,fx,fy,1.25,1,'#ad773f');
    }
  }
}

// Each cached ground tile shares the same world projection, including its bleed.
function warpGround(source,originX,originY,unit=1) {
  const {width,height} = source;
  const samples = Math.ceil((height-1)/4)+1;
  const projected = new Float32Array(width*samples);
  let min = Infinity, max = -Infinity;
  for (let x=0; x<width; x++) {
    for (let s=0; s<samples; s++) {
      const row = Math.min(height-1,s*4);
      const y = projectedGroundY(originX+(x+.5)*unit,originY+(row+.5)*unit);
      projected[x*samples+s] = y;
      if (s===0) min = Math.min(min,y);
      if (s===samples-1) max = Math.max(max,y);
    }
  }

  const y = Math.floor(min/unit)*unit;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = Math.ceil((max-y)/unit)+1;
  const ctx = canvas.getContext('2d');
  const output = ctx.createImageData(width,canvas.height);
  const input = source.getContext('2d').getImageData(0,0,width,height).data;
  for (let x=0; x<width; x++) {
    const base = x*samples;
    let s = 1;
    for (let row=0; row<canvas.height; row++) {
      const wy = y+(row+.5)*unit;
      if (wy<projected[base] || wy>projected[base+samples-1]) continue;
      while (s<samples-1 && wy>projected[base+s]) s++;
      const start = projected[base+s-1], end = projected[base+s];
      const first = (s-1)*4;
      const sourceY = first+(Math.min(height-1,s*4)-first)*(wy-start)/(end-start);
      const lo = Math.floor(sourceY), hi = Math.min(height-1,lo+1);
      const t = sourceY-lo;
      const dst = (row*width+x)*4, loIndex = (lo*width+x)*4, hiIndex = (hi*width+x)*4;
      for (let c=0;c<4;c++) output.data[dst+c] = input[loIndex+c]*(1-t)+input[hiIndex+c]*t;
    }
  }
  ctx.putImageData(output,0,0);
  return {canvas,x:originX,y,unit};
}

function drawGroundImage(ctx,{canvas,x,y,unit}) {
  ctx.drawImage(canvas,x,y,canvas.width*unit,canvas.height*unit);
}

// Used by the ground asset baker. Gameplay draws the resulting images.
export function paintGroundTile(x,y) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = tileSize+tileBleed*2;
  const ctx = canvas.getContext('2d');
  ctx.translate(tileBleed-x,tileBleed-y);
  paintLandscape(ctx,x-tileBleed,y-tileBleed,canvas.width,canvas.height);
  ctx.lineJoin = ctx.lineCap = 'round';
  if (y+tileSize>1100) paintCityGardens(ctx,x,y);
  paintRoadSurfaces(ctx,x-tileBleed,y-tileBleed,canvas.width,canvas.height);
  if (y<230 && y+tileSize>-90) overlookingTerrace(ctx);
  if (y<route.parkPaintEnd+150) {
    paintTrailPlants(ctx,x,y);
  }
  for (const p of scenery.trees) {
    if (p.x+p.size*4<x || p.x-p.size>x+tileSize+tileBleed ||
        p.y+p.size*2<y || p.y-p.size>y+tileSize+tileBleed) continue;
    parkShadow(ctx,p);
  }
  paintArrows(ctx);
  paintGate(ctx,route.startLine,false);
  paintGate(ctx,route.finish,true);

  for (const b of buildingFronts) {
    if (b.x+350<x || b.x>x+tileSize+65 || b.y+267<y || b.y>y+tileSize+120) continue;
    const {x:sx,y:sy,width:w,depth:d,height:h} = b;
    const tx = h*2.35, ty = h*.91;
    for (const spread of [12,4,0]) {
      shape(ctx,[[sx-spread,sy+d],[sx+w,sy-spread],[sx+w+tx+spread,sy+ty],
        [sx+w+tx+spread,sy+d+ty+spread],[sx+tx,sy+d+ty+spread]],
        spread===0 ? '#60536a2d' : '#6b587512');
    }
  }
  for (const planter of route.planters) {
    if (planter.circular) paintPlazaIsland(ctx,planter);
    else paintPlanter(ctx,planter);
  }
  for (const lamp of route.lamps) lampPaving(ctx,lamp);
  if (y<route.parkPaintEnd+80) { parkGardens(ctx); parkDetails(ctx); }
  if (y+tileSize>1660 && x+tileSize>1280) coastFixtures(ctx);
  if (y<route.neighborhood.cafe.y+80 && y+tileSize>route.neighborhood.bicycle.y-80) neighborhoodDetails(ctx);

  return warpGround(canvas,x-tileBleed,y-tileBleed);
}

export function paintCity() {
  return buildingFronts.map(building => ({...building,...paintBuilding(building)}))
    .sort((a,b) => a.y+a.depth-b.y-b.depth);
}

export function drawBuildings(ctx,buildings,view,rider) {
  for (const b of buildings) {
    const x = b.x-b.offset, y = b.y-b.roofOffset;
    if (x>view.right || x+b.canvas.width<view.left || y>view.bottom || y+b.canvas.height<view.top) continue;
    const occludes = rider.x>x-22 && rider.x<x+b.canvas.width+22 &&
      rider.y>y-8 && rider.y<b.y+b.depth+45;
    ctx.globalAlpha = occludes ? .62 : 1;
    const heightOffset = projectedGroundY(b.x+b.width/2,b.y+b.depth)-(b.y+b.depth);
    ctx.drawImage(b.canvas,x,y+heightOffset);
  }
  ctx.globalAlpha = 1;
}

let collisionLayer;

export function drawDebug(ctx,view,rider,camera,progress) {
  // Sample the same center-occupancy function as physics. Cache the overlay in world space.
  if (!collisionLayer) {
    const {left,top,right,bottom} = route.bounds;
    const step = 5;
    const mask = document.createElement('canvas');
    mask.width = Math.ceil((right-left)/step);
    mask.height = Math.ceil((bottom-top)/step);
    const layer = mask.getContext('2d');
    layer.fillStyle = '#70ffd3';
    for (let y=0;y<mask.height;y++) {
      for (let x=0;x<mask.width;x++) {
        const px=left+x*step, py=top+y*step;
        if (canOccupy(px,py) && (!canOccupy(px+step,py) || !canOccupy(px-step,py) ||
          !canOccupy(px,py+step) || !canOccupy(px,py-step))) layer.fillRect(x,y,1,1);
      }
    }
    collisionLayer = warpGround(mask,left,top,step);
  }
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.globalAlpha = .8;
  drawGroundImage(ctx,collisionLayer);
  ctx.globalAlpha = 1;
  const project = ([x,y]) => [x,projectedGroundY(x,y)];
  const outline = (points,color,width=2) => line(ctx,points.map(project),color,width);
  const loop = (x,y,rx,ry,color) => outline(Array.from({length:41},(_,i) => {
    const angle=i*Math.PI/20;
    return [x+rx*Math.cos(angle),y+ry*Math.sin(angle)];
  }),color);
  const footprint = ({x,y,width,depth}) => outline([[x,y],[x+width,y],[x+width,y+depth],
    [x,y+depth],[x,y]],'#ff827a');
  for (const b of route.buildings) {
    if (b.x>view.right || b.x+b.width<view.left || b.y>view.bottom || b.y+b.depth<view.top) continue;
    footprint(b);
  }
  for (const object of route.objects) {
    if (object.type==='ellipse') loop(object.x,object.y,object.rx,object.ry,'#ff827a');
    else footprint(object);
  }
  for (const lamp of route.lamps) {
    const active = rider.attached?.lamp===lamp;
    loop(lamp.x,lamp.y,lamp.reach,lamp.reach,active ? '#fff7b2' : '#ffd074');
    loop(lamp.x,lamp.y,lamp.minRadius,lamp.minRadius,'#ffb96a');
    if (active) outline([[lamp.x,lamp.y],[rider.x,rider.y]],'#fff7b2',3);
  }
  const next = progress.common<route.common.length ? [route.common[progress.common]] :
    route.branches.map((branch,i) => branch.gates[progress.branches[i]]);
  const gates = [...route.common,...route.branches.flatMap(branch => branch.gates),route.finish];
  for (const g of gates) {
    const corners = [[-5,-g.halfWidth],[5,-g.halfWidth],[5,g.halfWidth],[-5,g.halfWidth],[-5,-g.halfWidth]];
    outline(corners.map(([d,w]) => [g.x+d*g.dx-w*g.dy,g.y+d*g.dy+w*g.dx]),
      g===route.finish ? '#fff0a5' : next.includes(g) ? '#92daff' : '#84a1ce');
  }
  const vector=(dx,dy,color,width)=>outline([[rider.x,rider.y],[rider.x+dx,rider.y+dy]],color,width);
  const cx=Math.cos(rider.heading), cy=Math.sin(rider.heading);
  vector(rider.vx*.55,rider.vy*.55,'#67dcff',4);
  vector(cx*54,cy*54,'#fff0ca',2);
  vector(Math.cos(rider.desiredHeading)*72,Math.sin(rider.desiredHeading)*72,'#62e994',2);
  vector(cx*(rider.forward??0)*.25,cy*(rider.forward??0)*.25,'#ddb981',1);
  vector(-cy*(rider.lateral??0),cx*(rider.lateral??0),'#ff9c50',3);
  if (rider.lastNormal) vector(rider.lastNormal.x*32,rider.lastNormal.y*32,'#ff5656',3);
  ctx.save();
  const ratio=ctx.canvas.width/ctx.canvas.clientWidth;
  ctx.setTransform(ratio,0,0,ratio,0,0);
  ctx.font='13px monospace';
  const fields=[
    `v ${rider.speed.toFixed(1)}   a ${(rider.forwardAcceleration??0).toFixed(1)}   slip ${Math.abs(rider.slip*100).toFixed(0)}%`,
    `${rider.surface}   ${rider.pushPhase??'roll'}   impact loss ${rider.impactLoss.toFixed(1)}`,
    `lamp ${rider.attached?.lamp.id??'-'}   radius ${rider.attached?.radius.toFixed(1)??'-'}`
  ];
  ctx.fillStyle='#20212a';
  ctx.fillRect(12,78,330,62);
  ctx.fillStyle='#fff2d5';
  fields.forEach((field,i)=>ctx.fillText(field,20,95+17*i));
  ctx.restore();
  outline([[camera.x-13,camera.y],[camera.x+13,camera.y]],'#eef4ff');
  outline([[camera.x,camera.y-13],[camera.x,camera.y+13]],'#eef4ff');
  ctx.restore();
}

export function drawBenchCat(ctx, rider, time) {
  const [benchX,groundY] = catBench;
  const x = benchX+16;
  const y = projectedGroundY(x,groundY);
  const distance = Math.hypot(rider.x-x,rider.y-groundY);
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
  const {x} = lamp;
  const y = projectedGroundY(x,lamp.y);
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
  const {heading:flatHeading, lean, reach, reachSide, gripX, gripY} = pose;
  const time = finishPose ? animation-finishPose.started : 0;
  const coast = finishPose ? 22*(1-(1-Math.min(1,time/.36))**2) : 0;
  const x = p.x+coast*route.finish.dx;
  const y = projectedGroundY(x,p.y+coast*route.finish.dy);
  const standing = poseEase(time/.48);
  const pickup = poseEase((time-.28)/.57);
  const cheer = finishPose?.record ? poseEase((time-.73)/.34) : 0;
  const bend = finishPose ? 11*Math.sin(Math.PI*poseEase(time/.65)) : 0;
  const strideX = Math.cos(flatHeading)*12, strideY = Math.sin(flatHeading)*12;
  const incline = (projectedGroundY(x+strideX,p.y+strideY)-projectedGroundY(x-strideX,p.y-strideY))/2;
  const heading = Math.atan2(incline,strideX);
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
