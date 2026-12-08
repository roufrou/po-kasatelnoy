export const route = {
  west: -190, east: 180, north: -260, south: 1055, turn: 808,
  end: 1660, finish: 1480,
  start: { x: -47, y: 35 },
  lamp: { x: 57, y: 777 },
  planters: [
    { x: 686, y: 985, rx: 41, ry: 60, size: 31, variant: 1 },
    { x: 921, y: 879, rx: 46, ry: 63, size: 35, variant: 0 },
    { x: 1156, y: 984, rx: 42, ry: 62, size: 32, variant: 1 },
  ],
};
const ink = '#37354b';
const paving = ['#a7a5a2', '#afada9', '#b4b1ac', '#a8a6a4', '#a2a19f', '#b0ada7'];
const plazaPaving = ['#b2aeaa', '#b8b2aa', '#adaaa7', '#bcb6af', '#a9a7a4'];
const sidewalk = '#dab18a';
const catBench = [466,782];
const streetlamps = [
  [-210,105], [201,252], [-210,419], [200,585], [-210,826],
  [567,794], [964,795], [1375,793], [362,1080], [808,1079], [1137,1079], [1501,1081],
];
const world = { x: -1260, y: -580, width: 3850, height: 2450 };
const distantBlocks = [
  [-930,-190,232,330,285,'#a89ba3','#67697e'],
  [-815,349,205,272,259,'#b5a2a3','#7c747f'],
  [-790,753,206,278,245,'#927d89','#695d74'],
  [548,-152,249,354,260,'#ac9ba0','#6c6d83'],
  [687,124,211,313,303,'#a995a1','#6b6379'],
  [854,407,258,233,270,'#a49ba2','#68697c'],
  [1193,370,254,233,295,'#b4a1a1','#7a7184'],
  [1560,309,246,287,278,'#a18c98','#72667c'],
];

const streetBlocks = [
  [-668,-127,191,195,198,2,null,false,true],
  [-688,223,213,218,156,3,null,true],
  [-664,583,193,200,176,4,null,false,true],
  [-686,903,189,222,172,3,null,true],
  [-449,-256,171,140,147,4,['BOOKS','#625067'],true],
  [-429,-109,157,143,156,2,['TAILOR','#574a55']],
  [-444,42,171,132,174,1,['CAFE','#394c50'],true,true],
  [-419,181,149,135,150,3,null,true],
  [-457,323,179,128,168,0,['GROCER','#49574b'],true],
  [-445,459,175,144,157,4,['DELI','#55594f'],true,true],
  [-441,610,166,130,165,1,null,true],
  [-419,748,153,154,144,2,['FLOWERS','#665572'],false],
  [-445,907,171,140,153,3,null,true],
  [297,-271,158,138,178,1,['FOOD MARKET','#55594f'],true,true],
  [292,-127,151,144,150,2,['BOOKS','#635567']],
  [293,25,156,130,167,4,['LAUNDRY','#4d546e'],true],
  [295,162,165,144,154,0,['RECORDS','#63505e'],true,true],
  [292,312,158,125,179,1,['CAFE','#3d5253'],true],
  [301,443,151,112,150,3,null,false],
  [267,575,104,161,149,2,['FLOWERS','#4f5c55']],
  [376,583,107,153,162,1,['DELI','#49534e'],true],
  [488,567,111,170,182,0,['RECORDS','#534657'],true,true],
  [604,599,110,143,148,4,['DINER','#78524d'],true],
  [724,584,102,152,158,3,['TAILOR','#4d5768']],
  [830,577,120,164,188,1,['BAKERY','#594954'],true,true],
  [955,597,107,140,159,4,['BOOKS','#5d4c61'],true],
  [1066,579,116,157,168,2,['COFFEE','#5e504d']],
  [1188,568,118,173,191,1,['CORNER DELI','#425953'],true,true],
  [1311,595,109,144,154,3,null,true],
  [1425,579,123,159,167,0,['DINER','#734d4b'],true],
  [1553,589,125,149,152,2,['LAUNDRY','#4b5569']],
  [1684,572,119,166,177,1,null,true,true],
];

const foregroundBlocks = [
  [-597,1229,237,191,156,3,null,true],
  [-347,1232,166,176,149,2,null,false,true],
  [-175,1227,143,201,146,1,null,true],
  [-28,1225,145,189,152,4,null,true],
  [121,1230,164,209,155,0,null,false,true],
  [291,1226,123,183,146,3,null,true],
  [421,1237,147,194,163,1,null,true],
  [573,1227,142,181,142,2,null,false,true],
  [721,1234,140,189,155,4,null,true],
  [864,1229,146,202,151,1,null,true],
  [1015,1240,143,180,158,3,null,false,true],
  [1166,1224,142,191,145,0,null,true],
  [1315,1237,150,204,161,1,null,true],
  [1470,1232,160,197,153,2,null,false,true],
  [1636,1228,156,183,151,3,null,true],
];
let randomSeed = 108;
function random() {
  randomSeed = (1664525 * randomSeed + 1013904223) >>> 0;
  return randomSeed / 4294967296;
}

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

function facadeWindow(ctx, x, y, w, h, style, lit, arched) {
  const opening = arched
    ? [[x,y+5],[x+3,y+1],[x+w*.5,y-2],[x+w-3,y+1],[x+w,y+5],[x+w,y+h],[x,y+h]]
    : [[x,y],[x+w,y],[x+w,y+h],[x,y+h]];
  shape(ctx,opening,lit ? '#c78755' : '#566575',style.trim,2.4);
  line(ctx,[[x+2,y+h*.54],[x+w-2,y+h*.54]],'#302f47',1.45);
  line(ctx,[[x+w*.5,y+2],[x+w*.5,y+h-1]],'#302f47',1.45);
  line(ctx,[[x+3,y+4],[x+3,y+h*.48]],lit ? '#edc486' : '#a9adb2',1.1);
  line(ctx,[[x-2,y+h+1],[x+w+2,y+h+1]],style.trim,2.6);
}

function storefront(ctx, width, height, store) {
  const top = height-33;
  const color = store ? store[1] : '#725850';
  const base = store ? '#574449' : '#ad8b71';
  ctx.fillStyle = base;
  ctx.fillRect(2,top,width-4,33);
  line(ctx,[[1,top],[width-1,top]],'#ecd09e',3.3);
  const bay = (width-12)/3;
  for (let column=0; column<3; column++) {
    const x=6+bay*column;
    const door=column===1;
    const y=top+12;
    const bottom=height-(door?0:4);
    if(!store && !door) {
      facadeWindow(ctx,x+bay*.29,y+2,bay*.42,11,{trim:'#d8ba98'},false,true);
      continue;
    }
    const w=bay-3;
    shape(ctx,[[x,y],[x+w,y],[x+w,bottom],[x,bottom]],color,ink,1.3);
    const glass = store ? (door ? '#b88463' : '#e1a56d') : '#9a715d';
    shape(ctx,[[x+3,y+3],[x+w-3,y+3],[x+w-3,bottom-4],[x+3,bottom-4]],glass,ink,1);
    line(ctx,[[x+w*.49,y+4],[x+w*.49,bottom-5]],color,1.8);
    if(!door) {
      line(ctx,[[x+4,y+11],[x+w-4,y+11]],color,1.8);
      line(ctx,[[x+7,y+6],[x+4,y+10]],'#fbe5b6',1.4);
    } else {
      line(ctx,[[x+w-6,bottom-8],[x+w-6,bottom-6]],'#f3d09d',1.7);
    }
  }
  if(store) {
    ctx.fillStyle = color;
    ctx.fillRect(5,top+2,width-10,9);
    ctx.font = '800 7px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffdeb0';
    ctx.fillText(store[0],width*.5,top+9,width-16);
  }
  line(ctx,[[2,height-1],[width-2,height-1]],ink,1.5);
}

function fireEscape(ctx, x, top, width, step, levels) {
  const metal = '#40343e';
  const glint = '#a06d60';
  for(let floor=0; floor<levels; floor++) {
    const y=top+floor*step;
    const reversed=floor%2===1;
    line(ctx,[[x-2,y],[x+width+4,y]],metal,3.8);
    line(ctx,[[x,y-8],[x+width+2,y-8]],metal,1.7);
    for(let post=0;post<=width;post+=5) line(ctx,[[x+post,y-8],[x+post,y]],metal,1.15);
    line(ctx,[[x+4,y+2],[x+9,y+7],[x+13,y+2]],metal,1.2);
    if(floor===levels-1) break;
    const start=x+(reversed?width-3:4);
    const end=x+(reversed?4:width-3);
    line(ctx,[[start,y+1],[end,y+step-8]],metal,3.4);
    line(ctx,[[start,y+1],[end,y+step-8]],glint,1);
    line(ctx,[[start,y-4],[end,y+step-13]],metal,1.4);
    for(let tread=1;tread<5;tread++) {
      const px=start+(end-start)*tread/5, py=y+(step-8)*tread/5;
      line(ctx,[[px-2,py],[px+3,py]],metal,1.5);
    }
  }
  const ladderY=top+(levels-1)*step;
  line(ctx,[[x+width-1,ladderY],[x+width-1,ladderY+17]],metal,1.6);
  line(ctx,[[x+width+4,ladderY],[x+width+4,ladderY+17]],metal,1.6);
  for(let y=ladderY+3;y<ladderY+16;y+=4) line(ctx,[[x+width-1,y],[x+width+4,y]],metal,1.2);
}

function townhouseFace(ctx, width, height, material, wall, seed, store, escape) {
  ctx.fillStyle=wall;
  ctx.fillRect(0,0,width,height);
  const course=material.stone ? 11 : 5;
  for(let y=5,row=0;y<height-32;y+=course,row++) {
    line(ctx,[[0,y],[width,y]],material.stone?'#705d5b2b':'#f2bd922f',.75);
    for(let x=(row%2)*7;x<width;x+=14) {
      line(ctx,[[x,y],[x,y+course]],'#593d442b',.7);
      if (x<width-1 && (x+row*11+seed)%13<2) {
        ctx.fillStyle='#7749493b';
        ctx.fillRect(x+1,y+1,Math.min(11,width-x-1),course-1);
      }
    }
  }
  const floors=Math.max(2,Math.round((height-48)/30));
  const story=(height-44)/floors;
  const columns=Math.max(3,Math.round(width/31));
  const spacing=(width-12)/columns;
  for(let floor=0;floor<floors;floor++) {
    for(let column=0;column<columns;column++) {
      const w=Math.min(21,spacing*.66);
      const x=6+spacing*(column+.5)-w*.5;
      const y=12+floor*story;
      facadeWindow(ctx,x,y,w,Math.min(22,story-7),material,
        (seed+column*17+floor*7)%11<2,material.stone && floor===floors-1);
      if(!material.stone && (seed+floor*9+column*11)%23<1) {
        const unitY=y+13;
        shape(ctx,[[x+w-7,unitY],[x+w+2,unitY],[x+w+2,unitY+6],[x+w-7,unitY+6]],'#aaa79a',ink,1);
        line(ctx,[[x+w-6,unitY+2],[x+w,unitY+2]],'#6b686f',.8);
      }
    }
  }
  if(material.stone) {
    line(ctx,[[6,5],[6,height-33]],material.trim,3);
    line(ctx,[[width-6,5],[width-6,height-33]],material.trim,3);
    line(ctx,[[2,height-64],[width-2,height-64]],material.trim,2.4);
  }
  storefront(ctx,width,height,store);
  if(escape) fireEscape(ctx,width*.31,33,width*.43,story,floors);
  line(ctx,[[0,0],[width,0]],material.cornice,6.8);
  line(ctx,[[0,2],[width,2]],material.trim,1.7);
  for(let x=6;x<width-3;x+=12) line(ctx,[[x,3],[x,6]],material.cornice,2.1);
  line(ctx,[[0,0],[0,height],[width,height],[width,0]],ink,1.8);
}

function roofFixtures(ctx, x, y, width, depth, seed, hasTank) {
  const roofX=x+width*(.54+seed%9*.025), roofY=y+depth*(.36+seed%11*.018);
  if (width>90 && depth>95) {
    const skylightX=x+width*(.13+seed%7*.033);
    shape(ctx,[[skylightX,roofY],[skylightX+33,roofY],[skylightX+37,roofY+22],[skylightX+3,roofY+22]],'#4e4656',ink,1.5);
    shape(ctx,[[skylightX+2,roofY+2],[skylightX+30,roofY+2],[skylightX+33,roofY+17],[skylightX+5,roofY+17]],'#909295',ink,1);
    line(ctx,[[skylightX+17,roofY+2],[skylightX+20,roofY+17]],'#e6c6a1',1.1);
  }
  if (hasTank) {
    oval(ctx,roofX+16,roofY+12,26,10,'#4e3b526e');
    line(ctx,[[roofX-8,roofY-1],[roofX-12,roofY+14]],ink,2.7);
    line(ctx,[[roofX+7,roofY-1],[roofX+10,roofY+15]],ink,2.7);
    line(ctx,[[roofX-9,roofY+12],[roofX+8,roofY+1]],'#8f7264',1.5);
    shape(ctx,[[roofX-13,roofY-27],[roofX+12,roofY-27],[roofX+12,roofY-4],
      [roofX+5,roofY],[roofX-7,roofY],[roofX-13,roofY-5]],'#a4775b',ink,1.9);
    for(let i=-9;i<11;i+=5) line(ctx,[[roofX+i,roofY-25],[roofX+i,roofY-4]],'#805954',1.2);
    line(ctx,[[roofX-12,roofY-13],[roofX+11,roofY-13]],'#504047',1.9);
    shape(ctx,[[roofX-16,roofY-26],[roofX-1,roofY-37],[roofX+15,roofY-27],[roofX+10,roofY-23],[roofX-11,roofY-23]],'#bb9878',ink,1.7);
  } else {
    const h=10+seed%9;
    shape(ctx,[[roofX,roofY-h],[roofX+21,roofY-h],[roofX+25,roofY-1],[roofX+19,roofY+8],[roofX+1,roofY+8]],'#ae8a74',ink,1.55);
    line(ctx,[[roofX+2,roofY-h+3],[roofX+20,roofY-h+3]],'#dec29a',2.2);
  }
  if (width>100) {
    const chimneyX=x+width*.78, chimneyY=y+depth*.78;
    shape(ctx,[[chimneyX,chimneyY-12],[chimneyX+10,chimneyY-12],[chimneyX+10,chimneyY],[chimneyX,chimneyY]],'#986653',ink,1.4);
    line(ctx,[[chimneyX-2,chimneyY-12],[chimneyX+12,chimneyY-12]],'#d6a17b',2.6);
  }
}

function building(ctx, x, y, width, depth, height, style, name, escape, tank) {
  const material=brickwork[style];
  const tilt=.38;
  const roofX=x-height*tilt, roofY=y-height;
  const front=roofY+depth;
  ctx.save();
  ctx.transform(0,1,tilt,1,roofX+width,roofY);
  townhouseFace(ctx,depth,height,material,material.side,x+Math.abs(y),null,false);
  ctx.restore();
  ctx.save();
  ctx.transform(1,0,tilt,1,roofX,front);
  townhouseFace(ctx,width,height,material,material.wall,Math.abs(x)+y,name,escape);
  ctx.restore();

  const roof=ctx.createLinearGradient(roofX,roofY,roofX+width,front);
  roof.addColorStop(0,'#a38977');
  roof.addColorStop(.6,material.roof);
  roof.addColorStop(1,'#514651');
  shape(ctx,[[roofX,roofY],[roofX+width,roofY],[roofX+width,front],[roofX,front]],roof,ink,2.15);
  ctx.strokeStyle=material.cornice;
  ctx.lineWidth=3.1;
  ctx.strokeRect(roofX+4,roofY+4,width-8,depth-8);
  line(ctx,[[roofX+7,front-6],[roofX+width-6,front-6]],material.trim,2);
  line(ctx,[[roofX+7,roofY+7],[roofX+7,front-7]],'#d5ab865c',2);
  roofFixtures(ctx,roofX,roofY,width,depth,Math.abs(x+y),tank);
}

function officeTower(ctx, x, y, width, depth, height, masonry, glass) {
  const shift=height*.24;
  const roofX=x-shift, roofY=y-height;
  const front=roofY+depth;
  shape(ctx,[[roofX+width,roofY],[roofX+width,front],[x+width,y+depth],[x+width,y]],'#716473',ink,1.8);
  shape(ctx,[[roofX,front],[roofX+width,front],[x+width,y+depth],[x,y+depth]],masonry,ink,1.8);
  ctx.save();
  ctx.transform(1,0,.24,1,roofX,front);
  for(let xx=10;xx<width-13;xx+=16) {
    line(ctx,[[xx-2,4],[xx-2,height-5]],'#f4d0ab3e',1.6);
    for(let yy=11;yy<height-8;yy+=19) {
      ctx.fillStyle=(xx+yy)%5 ? glass : '#c8a188';
      ctx.fillRect(xx,yy,8,11);
      line(ctx,[[xx,yy+11],[xx+8,yy+11]],'#ead3ae50',.9);
    }
  }
  ctx.restore();
  shape(ctx,[[roofX,roofY],[roofX+width,roofY],[roofX+width,front],[roofX,front]],'#a19290',ink,1.9);
  ctx.strokeStyle='#e7c7a6';
  ctx.lineWidth=2;
  ctx.strokeRect(roofX+6,roofY+6,width-12,depth-12);
}

function castBuildingShadows(ctx, blocks) {
  ctx.beginPath();
  for(const [x,y,w,d,h] of blocks) {
    const dx=h*1.52, dy=h*.71;
    ctx.moveTo(x,y+d);
    ctx.lineTo(x+w,y);
    ctx.lineTo(x+w+dx,y+dy);
    ctx.lineTo(x+w+dx,y+d+dy);
    ctx.lineTo(x+dx,y+d+dy);
    ctx.closePath();
  }
  ctx.fillStyle='#47365063';
  ctx.fill();
}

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

function layStone(ctx, path, bounds, tileWidth, tileHeight, colors) {
  ctx.save();
  shape(ctx,path);
  ctx.clip();
  const {left,top,right,bottom} = bounds;
  ctx.fillStyle = '#908d88';
  ctx.fillRect(left,top,right-left,bottom-top);
  for (let y=top,row=0; y<bottom; y+=tileHeight,row++) {
    for (let x=left-(row%2)*tileWidth*.5; x<right; x+=tileWidth) {
      const color = colors[Math.floor(random()*colors.length)];
      const w = tileWidth-1.6, h = tileHeight-1.5;
      shape(ctx,[[x+2,y+1],[x+w-1,y],[x+w,y+2],[x+w,y+h-1],
        [x+w-2,y+h],[x+1,y+h],[x,y+h-2],[x,y+3]],color);
      line(ctx,[[x+2,y+1.5],[x+w-2,y+1.5]],'#eee4d440',1);
      const n = random();
      if (n>.37) {
        const px=x+5+n*(w-14), py=y+6+n*(h-9);
        line(ctx,[[px,py],[px+2+n*5,py-.4]],'#55505a25',1.2);
      }
    }
  }
  ctx.restore();
}

function sunsetOnStone(ctx, path) {
  const light = ctx.createLinearGradient(-395,646,528,108);
  light.addColorStop(0,'#70506c40');
  light.addColorStop(.29,'#bf795742');
  light.addColorStop(.64,'#ffb35a67');
  light.addColorStop(.81,'#efa65148');
  light.addColorStop(1,'#c7895b36');
  shape(ctx,path,light);
}

function courseMarkers(ctx) {
  const {west,east,south,turn,finish} = route;
  line(ctx,[[west+9,84],[east-9,84]],'#e3d3b9',3);
  for (let y=turn+8,i=0; y<south-6; y+=16,i++) {
    shape(ctx,[[finish,y],[finish+16,y],[finish+16,y+14],[finish,y+14]],
      i%2 ? '#7a7777' : '#e5d7bd');
  }
}

function paintPlanter(ctx, {x,y,rx,ry,size,variant}) {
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
}

export function drawPlanterTrees(ctx, rider, foreground) {
  for (const planter of route.planters) {
    if ((planter.y > rider.y) !== foreground) continue;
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

export function paintCity() {
  const layer = document.createElement('canvas');
  layer.width = world.width;
  layer.height = world.height;
  const ctx = layer.getContext('2d');
  ctx.translate(-world.x,-world.y);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.fillStyle = '#ad7b66';
  ctx.fillRect(world.x,world.y,world.width,world.height);
  ctx.fillStyle = sidewalk;
  ctx.fillRect(-265,-375,570,1535);
  ctx.fillRect(-265,729,2010,431);
  for (let y = -372; y < 1164; y += 18) {
    line(ctx,[[-265,y],[1745,y]],'#a9797026',1);
  }
  for (let x = -263; x < 1745; x += 24) {
    line(ctx,[[x,-375],[x,1162]],'#a9797021',1);
  }
  const { west, east, north, south, turn, end } = route;
  const pavement = [[west,north],[east,north],[east,turn],[end,turn],[end,south],[west,south]];
  shape(ctx,pavement,'#a6a19a','#817970',2);
  layStone(ctx,pavement,{left:west,top:north,right:end,bottom:south},35,18,paving);
  const square = [[west+8,740],[east-8,740],[east-8,turn+8],[333,turn+8],
    [333,south-8],[west+8,south-8]];
  layStone(ctx,square,{left:west+8,top:740,right:333,bottom:south-8},26,24,plazaPaving);
  sunsetOnStone(ctx,pavement);
  line(ctx,[...square,square[0]],'#d6bc9d',2);
  line(ctx,[[west+5,north],[west+5,south-5],[end,south-5]],'#d2c5b1',4);
  line(ctx,[[east-5,north],[east-5,turn+5],[end,turn+5]],'#d2c5b1',4);
  for (let i=0; i<2700; i++) {
    const x=world.x+random()*world.width;
    const y=world.y+random()*world.height;
    const onStone=x>west && y>north && y<south && (x<east || (x<end && y>turn));
    ctx.fillStyle=onStone ? '#f5ecdf36' : '#725b702d';
    ctx.fillRect(x,y,1+random()*2,1+random()*1.5);
  }
  courseMarkers(ctx);
  lampPaving(ctx,route.lamp);

  castBuildingShadows(ctx,[...distantBlocks,...streetBlocks,...foregroundBlocks]);
  for (const block of distantBlocks) officeTower(ctx,...block);
  for (const block of streetBlocks) building(ctx,...block);

  for (const [x,y,s,v] of [
    [-228,-17,27,1],[-231,206,23,0],[-228,478,31,1],[-235,739,28,0],
    [228,102,30,0],[230,261,27,1],[231,529,27,1],
    [375,771,28,1],[580,763,30,0],[750,773,24,1],[1024,776,30,0],
    [1293,772,28,1],[1575,771,27,0],[-135,1105,36,0],[123,1109,32,1],
    [413,1110,35,0],[745,1114,30,1],[1178,1104,33,1],[1580,1110,33,0],
  ]) tree(ctx,x,y,s,v);

  for (const [x,y] of [[-257,315],[-252,880],[206,677],catBench,[856,783],[1214,785],[216,1102],[965,1094]]) bench(ctx,x,y);

  for (const [x,y] of streetlamps) drawLamp(ctx,{x,y},false,false,0);
  streetSign(ctx,207,786);
  streetSign(ctx,1440,789);

  for (const block of foregroundBlocks) building(ctx,...block);
  for (const planter of route.planters) paintPlanter(ctx,planter);
  return layer;
}

export function drawCity(ctx, layer) {
  ctx.drawImage(layer,world.x,world.y);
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

function positionSkaterFoot(ctx, {side,step,fx,fy}, boardAngle, skew) {
  ctx.translate(fx,fy-3*step);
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
  const x = p.x+coast, y = p.y;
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
    const groundY = dy*13*side;
    const groundX = dx*13*side;
    const fy = mixPose(groundY,side*1.8,step);
    const fx = mixPose(groundX+skew*groundY,side*8.6,step);
    return {side,step,fx,fy};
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
    const {side,step,fx,fy} = foot;
    const hip = [hipX+side*mixPose(6,4.6,step),hipY-mixPose(5,2,step)];
    const ankle = [fx,fy+.4];
    const denim = side>0 ? '#344864' : '#283a55';
    const knee = [(hipX+fx)*.5+(side*5-dy*5-skew*2)*(1-step)+side*.6*step,
      (hipY+fy)*.5-2];
    ctx.save();
    positionSkaterFoot(ctx,foot,boardAngle,skew);
    shape(ctx,drapedHem,denim,ink,1.35);
    ctx.restore();

    limb(ctx,hip,knee,ankle,[7.35,7.05,6.65],denim);
    line(ctx,[[hip[0]+side*2,hip[1]+6],[knee[0]+side*2,knee[1]+1],
      [fx+side*2,fy-5]],'#607691',.9);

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
