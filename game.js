import { paintCity, drawBuildings, drawLamp, drawBenchCat, drawPlanterTrees, drawRider, drawDebug, drawCoastLife, drawScenery, drawSceneryFurniture, drawParkBreeze, drawPlazaFountain } from './city.js';
import { drawGround } from './ground.js';
import { route, makeProgress, advanceProgress, isOnSquare, traceStreet, traceEllipse, projectedGroundY, unprojectGroundY } from './routes.js';
import { STEP, makeRider, skate, canGrab, canReleaseToRoad } from './skate.js';

const canvas = document.querySelector('#city');
const frameElement = canvas.closest('.frame');
const fullscreen = document.querySelector('#fullscreen');
const speedReadout = document.querySelector('#speed');
fullscreen.hidden = !document.fullscreenEnabled;
fullscreen.addEventListener('click',async () => {
  try {
    if (document.fullscreenElement===frameElement) await document.exitFullscreen();
    else await frameElement.requestFullscreen();
  } catch {
    fullscreen.blur();
  }
});
document.addEventListener('fullscreenchange',() => {
  const active = document.fullscreenElement===frameElement;
  fullscreen.setAttribute('aria-pressed',String(active));
  const label = active ? 'Выйти из полноэкранного режима' : 'На весь экран';
  fullscreen.setAttribute('aria-label',label);
  fullscreen.title = label;
});
const ctx = canvas.getContext('2d');
const map = document.querySelector('#map').getContext('2d');
const clock = document.querySelector('#time');
const record = document.querySelector('#record');
const play = document.querySelector('#play');
const trackLoading = document.querySelector('#track-loading');
const replay = document.querySelector('#replay');
const results = document.querySelector('#results');
const finishTime = document.querySelector('#finish-time');
const finishBest = document.querySelector('#finish-best');
const confetti = document.querySelector('#confetti');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const result = document.querySelector('#result');
const overlay = document.querySelector('#overlay');
const notice = document.querySelector('#notice');
const pauseButton = document.querySelector('#pause');
const pausePanel = document.querySelector('#pause-panel');
const resumeButton = document.querySelector('#resume');
const soundButton = document.querySelector('#sound');
const backdrop = paintCity();
const touchOnly = matchMedia('(any-pointer: coarse) and (not (any-pointer: fine))');
const openingCamera = {x:route.start.x,y:route.start.y+92};
const camera = {...openingCamera};
const skew = .235, depth = .84;
const recordKey = 'tangent.best.park-and-west.dynamics.v3';
const debug = new URLSearchParams(location.search).get('debug') === '1';
let progress = makeProgress();
let size, baseZoom, pixelRatio;
let player = makeRider();
const riderPose = {heading:player.heading,lean:0,reach:0,reachSide:1,gripX:0,gripY:0};
let finishPose = null;
let state = 'ready';
let pointer = null, mouseHeld = false, spaceHeld = false, pushQueued = false;
let elapsed = 0, animation = 0, last = 0, accumulator = 0;
let marks = [], markTimer = 0;
let best = readBest();
let audio, rolling, rollingVolume, rollingFilter;
let muted = false;

function readBest() {
  try {
    const value = Number(localStorage.getItem(recordKey));
    return Number.isFinite(value) && value > 0 ? value : null;
  } catch {
    return null;
  }
}
function format(time) {
  return time.toFixed(2).padStart(5,'0');
}
function updateRecord() {
  record.textContent = best === null ? '—' : format(best);
}
updateRecord();

function measure() {
  const box = canvas.getBoundingClientRect();
  size = {width:box.width,height:box.height};
  baseZoom = Math.max(.57,Math.min(1.04,box.width/1140,box.height/575));
  pixelRatio = Math.min(2,window.devicePixelRatio || 1);
  canvas.width = Math.round(box.width*pixelRatio);
  canvas.height = Math.round(box.height*pixelRatio);
}
new ResizeObserver(measure).observe(canvas);
measure();

function initializeSound() {
  if (muted) return;
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!Audio) return;
  if (!audio) {
    audio = new Audio();
    rolling = audio.createBufferSource();
    const buffer = audio.createBuffer(1,audio.sampleRate,audio.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i=0;i<data.length;i++) data[i] = Math.random()*2-1;
    rolling.buffer = buffer;
    rolling.loop = true;
    rollingFilter = audio.createBiquadFilter();
    rollingFilter.type = 'lowpass';
    rollingVolume = audio.createGain();
    rollingVolume.gain.value = 0;
    rolling.connect(rollingFilter);
    rollingFilter.connect(rollingVolume);
    rollingVolume.connect(audio.destination);
    rolling.start();
  }
  if (audio.state === 'suspended') audio.resume().catch(() => {});
}

function sound(type) {
  if (!audio || muted || audio.state !== 'running') return;
  const tone = audio.createOscillator(), gain = audio.createGain();
  const t = audio.currentTime;
  const [a,b,length,volume] = {
    grab:[370,135,.13,.095], release:[190,95,.1,.036], cleanRelease:[490,760,.17,.061], bump:[125,44,.16,.13],
    finish:[490,760,.30,.064],
  }[type];
  tone.type = type === 'finish' || type === 'cleanRelease' ? 'sine' : 'triangle';
  tone.frequency.setValueAtTime(a,t);
  tone.frequency.exponentialRampToValueAtTime(b,t+length);
  gain.gain.setValueAtTime(volume,t);
  gain.gain.exponentialRampToValueAtTime(.001,t+length);
  tone.connect(gain); gain.connect(audio.destination);
  tone.start(); tone.stop(t+length);
}

soundButton.addEventListener('click',() => {
  muted = !muted;
  soundButton.setAttribute('aria-pressed',String(muted));
  soundButton.lastChild.textContent = muted ? ' Звук выкл.' : ' Звук вкл.';
  if (!muted) initializeSound();
});

function reset() {
  if (touchOnly.matches || (state==='ready' && play.disabled)) return;
  initializeSound();
  player = makeRider();
  Object.assign(riderPose,{heading:player.heading,lean:0,reach:0,reachSide:1,gripX:0,gripY:0});
  finishPose = null;
  state = 'run';
  Object.assign(camera,openingCamera);
  pointer = null;
  mouseHeld = spaceHeld = pushQueued = false;
  elapsed = accumulator = markTimer = 0;
  marks = [];
  progress = makeProgress();
  last = 0;
  notice.textContent = '';
  clock.textContent = '00.00';
  overlay.hidden = true;
  results.hidden = true;
  confetti.replaceChildren();
  setPausePanel(false);
  pauseButton.disabled = false;
}

function setPausePanel(visible) {
  pausePanel.hidden = !visible;
  pauseButton.setAttribute('aria-expanded',String(visible));
  const label = visible ? 'Продолжить' : 'Пауза';
  pauseButton.setAttribute('aria-label',label);
  pauseButton.title = label+' (P / Esc)';
}

function togglePause() {
  if (state !== 'run' && state !== 'paused') return;
  const paused = state === 'run';
  state = paused ? 'paused' : 'run';
  pushQueued = false;
  last = 0;
  accumulator = 0;
  setPausePanel(paused);
  if (paused) {
    notice.textContent = '';
    resumeButton.focus({preventScroll:true});
  } else {
    pauseButton.focus({preventScroll:true});
  }
}

pauseButton.addEventListener('click',togglePause);
resumeButton.addEventListener('click',togglePause);

const pixelDigits = {
  '0': [14,17,19,21,25,17,14], '1': [4,12,4,4,4,4,14],
  '2': [14,17,1,6,8,16,31], '3': [30,1,1,14,1,1,30],
  '4': [2,6,10,18,31,2,2], '5': [31,16,16,30,1,1,30],
  '6': [14,16,16,30,17,17,14], '7': [31,1,2,4,4,8,8],
  '8': [14,17,17,14,17,17,14], '9': [14,17,17,15,1,1,14],
  '.': [0,0,0,0,0,24,24],
};

function showPixelTime(target, time) {
  const value = format(time);
  const label = document.createElement('span');
  label.className = 'sr-only';
  label.textContent = value;

  const svg = document.createElementNS('http://www.w3.org/2000/svg','svg');
  const path = document.createElementNS(svg.namespaceURI,'path');
  let x = 0;
  let outline = '';
  for (const digit of value) {
    pixelDigits[digit].forEach((row,y) => {
      for (let column=0;column<5;column++) {
        if (row & (16 >> column)) outline += `M${x+column} ${y}h1v1h-1z`;
      }
    });
    x += digit === '.' ? 3 : 6;
  }
  svg.classList.add('pixel-time');
  svg.setAttribute('viewBox',`0 0 ${x-1} 7`);
  svg.setAttribute('aria-hidden','true');
  svg.setAttribute('shape-rendering','crispEdges');
  path.setAttribute('d',outline);
  svg.append(path);
  target.replaceChildren(label,svg);
}

function burstConfetti() {
  if (reducedMotion.matches) return;
  const colors = ['#ff8752','#f8ca64','#8fb6f4','#a5d696','#e49ebb'];
  const pieces = document.createDocumentFragment();
  for (let i=0;i<32;i++) {
    const angle = (i+Math.random()*.7)*Math.PI*2/32;
    const dx = Math.cos(angle), dy = Math.sin(angle);
    const reach = 58+Math.random()*106;
    const piece = document.createElement('span');
    piece.style.left = (50+dx*43)+'%';
    piece.style.top = (50+dy*43)+'%';
    piece.style.backgroundColor = colors[i%colors.length];
    piece.style.setProperty('--dx',dx*reach+'px');
    piece.style.setProperty('--dy',dy*reach+'px');
    piece.style.setProperty('--spin',(i%2 ? 1 : -1)*(130+i*12)+'deg');
    piece.style.animationDuration = 690+Math.random()*410+'ms';
    piece.addEventListener('animationend',() => piece.remove(),{once:true});
    pieces.append(piece);
  }
  confetti.replaceChildren(pieces);
}

function finish() {
  state = 'finished';
  pauseButton.disabled = true;
  const improved = best === null || elapsed < best;
  finishPose = {started:animation,record:improved};
  if (improved) {
    best = elapsed;
    try { localStorage.setItem(recordKey,String(best)); } catch {}
  }
  updateRecord();
  sound('finish');
  result.textContent = improved ? 'Новый рекорд!' : 'Финиш';
  showPixelTime(finishTime,elapsed);
  showPixelTime(finishBest,best);
  results.classList.toggle('is-record',improved);
  results.hidden = false;
  notice.textContent = '';
  if (improved) burstConfetti();
  replay.focus({preventScroll:true});
}

function steer(event) {
  const box = canvas.getBoundingClientRect();
  pointer = {x:event.clientX-box.left,y:event.clientY-box.top};
}

canvas.addEventListener('pointermove',(event) => {
  if (state === 'run' && event.pointerType !== 'touch') steer(event);
});
canvas.addEventListener('mousedown',(event) => {
  if (state !== 'run' || touchOnly.matches || event.sourceCapabilities?.firesTouchEvents) return;
  if (event.button !== 0 && event.button !== 2) return;
  steer(event);
  if (event.button === 0) mouseHeld = true;
  if (event.button === 2) pushQueued = !player.attached;
});
canvas.addEventListener('contextmenu',(event) => {
  if (state === 'run') event.preventDefault();
});
window.addEventListener('mouseup',(event) => {
  if (event.button === 0) mouseHeld = false;
});
window.addEventListener('pointercancel',(event) => {
  if (event.pointerType !== 'touch') mouseHeld = false;
});
function clearInput() {
  mouseHeld = spaceHeld = pushQueued = false;
  last = 0;
  accumulator = 0;
}
window.addEventListener('blur',clearInput);
document.addEventListener('visibilitychange',clearInput);
window.addEventListener('keydown',(event) => {
  if (touchOnly.matches || event.ctrlKey || event.metaKey || event.altKey) return;
  if (event.code === 'KeyR' && !event.repeat) reset();
  if ((event.code === 'KeyP' || event.code === 'Escape') && (state === 'run' || state === 'paused')) {
    event.preventDefault();
    if (!event.repeat) togglePause();
  }
  if (event.code === 'Space' && state === 'run') {
    event.preventDefault();
    spaceHeld = true;
  }
});
window.addEventListener('keyup',(event) => {
  if (event.code === 'Space') spaceHeld = false;
});
play.addEventListener('click',reset);
replay.addEventListener('click',reset);

function viewZoom() {
  return baseZoom * (.76 + .24 * Math.min(elapsed / 1.1, 1));
}

function screenToWorld(x,y,view) {
  const vertical = (y-view.height*.48)/view.zoom/depth;
  const worldX = view.x+(x-view.width*.5)/view.zoom-skew*vertical;
  return {x:worldX,y:unprojectGroundY(worldX,view.projectedY+vertical)};
}

function currentView() {
  return {...camera,...size,zoom:viewZoom(),projectedY:projectedGroundY(camera.x,camera.y)};
}

function cursorWorld() {
  if (!pointer) return null;
  const v=currentView(), dy=projectedGroundY(player.x,player.y)-v.projectedY;
  const x=v.width*.5+(player.x-v.x+skew*dy)*v.zoom;
  const y=v.height*.48+dy*depth*v.zoom;
  return Math.hypot(pointer.x-x,pointer.y-y)>12 ? screenToWorld(pointer.x,pointer.y,v) : null;
}

function update(dt) {
  const cleanRelease = canReleaseToRoad(player);
  const from = {x:player.x,y:player.y};
  const event = skate(player,cursorWorld(),mouseHeld || spaceHeld,dt,pushQueued);
  pushQueued = false;
  if (event) sound(event === 'release' && cleanRelease ? 'cleanRelease' : event);
  const activeLamp = player.attached?.lamp;
  if (activeLamp) {
    const dy = projectedGroundY(activeLamp.x,activeLamp.y)-projectedGroundY(player.x,player.y);
    riderPose.reachSide = activeLamp.x-player.x+skew*dy<0 ? -1 : 1;
    riderPose.gripX = activeLamp.x-2-player.x;
    riderPose.gripY = dy;
  }
  const smoothing = 1-Math.exp(-13*dt);
  const angle = player.heading-riderPose.heading;
  riderPose.heading += Math.atan2(Math.sin(angle),Math.cos(angle))*smoothing;
  riderPose.lean += (player.slip*8-riderPose.lean)*smoothing;
  riderPose.reach += ((player.attached ? 1 : 0)-riderPose.reach)*smoothing;
  if (!player.attached && riderPose.reach < .002) riderPose.reach = 0;
  elapsed += dt;
  const skatingHard = Math.abs(player.slip)>.43 || event === 'bump';
  markTimer += dt;
  if (markTimer>.036 && skatingHard && player.speed>35) {
    const angle = Math.atan2(player.vy,player.vx);
    marks.push({x:player.x,y:player.y,a:angle,time:elapsed});
    markTimer = 0;
  }
  while (marks.length && elapsed-marks[0].time>4.5) marks.shift();

  const follow = 1-Math.exp(-4.2*dt);
  const {left,top,right,bottom} = route.bounds;
  const look = 1.15+Math.min(player.speed/150,1)*.45;
  const aimX = Math.max(left,Math.min(right,player.x+player.vx*look));
  const aimY = Math.max(top,Math.min(bottom,player.y+player.vy*look));
  camera.x += (aimX-camera.x)*follow;
  camera.y += (aimY-camera.y)*follow;

  if (advanceProgress(progress,from,player)) finish();
}

const mapLayer = document.createElement('canvas');
mapLayer.width = map.canvas.width;
mapLayer.height = map.canvas.height;
const mapBase = mapLayer.getContext('2d');
const mapBounds = route.bounds;
const mapScale = Math.min((mapLayer.width-20)/(mapBounds.right-mapBounds.left),
  (mapLayer.height-20)/(mapBounds.bottom-mapBounds.top));
const mapX = x => mapLayer.width/2+(x-(mapBounds.left+mapBounds.right)/2)*mapScale;
const mapY = y => mapLayer.height/2+(y-(mapBounds.top+mapBounds.bottom)/2)*mapScale;
mapBase.save();
mapBase.translate(mapX(0),mapY(0));
mapBase.scale(mapScale,mapScale);
mapBase.beginPath();
const [shoreStart,...shoreRest] = route.shore;
mapBase.moveTo(shoreStart.x,shoreStart.y);
for (const p of shoreRest) mapBase.lineTo(p.x,p.y);
const shoreEnd = shoreRest.at(-1);
mapBase.lineTo(shoreEnd.x,mapBounds.bottom);
mapBase.lineTo(mapBounds.right,mapBounds.bottom);
mapBase.lineTo(mapBounds.right,shoreStart.y);
mapBase.closePath();
mapBase.fillStyle = '#567b8d';
mapBase.fill();
mapBase.strokeStyle = '#abb5de';
mapBase.lineCap = mapBase.lineJoin = 'round';
for (const street of route.roads) {
  traceStreet(mapBase,street);
  mapBase.strokeStyle = street.district==='park' ? '#c0d5a5' :
    street.district==='west' ? '#d8a98f' : street.id==='shortcut' ? '#e5a377' :
    street.id==='coast' || street.id.startsWith('square-') ? '#a7c39a' : '#abb5de';
  mapBase.lineWidth = .82*(street.width+street.sidewalk*2);
  mapBase.stroke();
}
for (const square of route.squares) {
  traceEllipse(mapBase,square);
  mapBase.fillStyle = '#d6c6b9';
  mapBase.fill();
}
for (const planter of route.planters) {
  traceEllipse(mapBase,planter);
  mapBase.fillStyle = '#84947d';
  mapBase.fill();
}
mapBase.restore();

const {x:finishX,y:finishY,dx:finishDX,dy:finishDY,halfWidth} = route.finish;
mapBase.beginPath();
mapBase.moveTo(mapX(finishX-finishDY*halfWidth),mapY(finishY+finishDX*halfWidth));
mapBase.lineTo(mapX(finishX+finishDY*halfWidth),mapY(finishY-finishDX*halfWidth));
mapBase.lineWidth = 3;
mapBase.strokeStyle = '#ffe4a9';
mapBase.stroke();
mapBase.beginPath();
mapBase.arc(mapX(route.start.x),mapY(route.start.y),3.7,0,Math.PI*2);
mapBase.fillStyle = '#e8d6a8';
mapBase.fill();

function drawMap() {
  map.clearRect(0,0,map.canvas.width,map.canvas.height);
  map.drawImage(mapLayer,0,0);
  map.beginPath();
  map.arc(mapX(player.x),mapY(player.y),5.4,0,Math.PI*2);
  map.fillStyle = '#ff8b57';
  map.fill();
  map.lineWidth = 1.8;
  map.strokeStyle = '#fff2ce';
  map.stroke();
}

function drawTrail() {
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  for (const mark of marks) {
    ctx.strokeStyle = 'rgba(57,65,112,'+(.34*(1-(elapsed-mark.time)/4.5))+')';
    const dx = Math.cos(mark.a), dy = Math.sin(mark.a);
    for (const side of [-1,1]) {
      const px = mark.x-dy*side*6, py = mark.y+dx*side*6;
      ctx.beginPath();
      ctx.moveTo(px-dx*6,projectedGroundY(px-dx*6,py-dy*6));
      ctx.lineTo(px+dx*2,projectedGroundY(px+dx*2,py+dy*2));
      ctx.stroke();
    }
  }
}

function draw(releaseReady) {
  ctx.setTransform(pixelRatio,0,0,pixelRatio,0,0);
  ctx.fillStyle = '#ad7b66';
  ctx.fillRect(0,0,size.width,size.height);
  ctx.translate(size.width*.5,size.height*.48);
  const {zoom,projectedY} = currentView();
  ctx.scale(zoom,zoom);
  ctx.transform(1,0,skew,depth,0,0);
  ctx.translate(-camera.x,-projectedY);
  const viewTransform = {...camera,...size,zoom,projectedY};
  const corners = [[0,0],[size.width,0],[0,size.height],[size.width,size.height]]
    .map(([x,y]) => screenToWorld(x,y,viewTransform));
  const view = {
    left:Math.min(...corners.map(p => p.x)),right:Math.max(...corners.map(p => p.x)),
    top:Math.min(...corners.map(p => p.y))-36,bottom:Math.max(...corners.map(p => p.y))+36,
  };
  const groundReady = drawGround(ctx,view);
  if (state==='ready') {
    play.disabled = !groundReady;
    if (groundReady && !trackLoading.hidden) {
      trackLoading.hidden = true;
      fullscreen.disabled = false;
    }
  }
  drawBuildings(ctx,backdrop,view,player);
  drawCoastLife(ctx,view,animation,!reducedMotion.matches);
  drawParkBreeze(ctx,view,animation,!reducedMotion.matches);
  drawSceneryFurniture(ctx,view);
  drawScenery(ctx,view,player,false);
  const bench = route.catBench;
  if (bench.x>view.left-50 && bench.x<view.right && bench.y>view.top && bench.y<view.bottom+25) {
    drawBenchCat(ctx,player,animation);
  }
  drawTrail();
  const fountain = route.planters[0];
  if (fountain.x>view.left-120 && fountain.x<view.right+120 &&
      fountain.y>view.top-120 && fountain.y<view.bottom+120) {
    drawPlazaFountain(ctx,animation,!reducedMotion.matches);
  }
  const candidate = canGrab(player);
  const active = player.attached?.lamp;
  for (const lamp of route.lamps) {
    if (lamp.x<view.left-120 || lamp.x>view.right+40 || lamp.y<view.top-50 || lamp.y>view.bottom+112) continue;
    drawLamp(ctx,lamp,lamp===candidate,lamp===active,animation,releaseReady && lamp===active);
  }
  drawPlanterTrees(ctx,player,false);
  drawRider(ctx,player,riderPose,animation,finishPose,skew,state === 'run' || state === 'paused');
  drawScenery(ctx,view,player,true);
  drawPlanterTrees(ctx,player,true);
  if (debug) drawDebug(ctx,view,player,camera,progress);
  drawMap();
}

function frame(now) {
  const dt = last ? Math.min((now-last)/1000,.065) : 0;
  last = now;
  if (state !== 'paused') animation += dt;
  if (state === 'run' && !document.hidden) {
    accumulator += dt;
    while (accumulator >= STEP && state === 'run') {
      update(STEP);
      accumulator -= STEP;
    }
    clock.textContent = format(elapsed);
  }
  const releaseReady = canReleaseToRoad(player);
  if (state === 'run' && !document.hidden) {
    notice.textContent = releaseReady ? 'Отпусти, чтобы выйти по касательной' :
      player.attached ? 'Держись до выхода на следующую улицу' :
      canGrab(player) ? 'Зажми ЛКМ или пробел, чтобы схватиться' :
      Math.hypot(player.x-route.fork.x,player.y-route.fork.y)<155 ?
        'Направо · квартал   Оранжевый · срез   Зелёный · набережная' :
      elapsed < 4 ? 'Веди курсор, чтобы рулить · ПКМ, чтобы оттолкнуться' : '';
  }
  if (audio && rollingVolume) {
    const playing = state === 'run' && !muted && !document.hidden;
    const onPlaza = isOnSquare(player.x,player.y);
    const rumble = onPlaza ? .72+.16*Math.sin(elapsed*71) : .65+.12*Math.sin(elapsed*86);
    rollingVolume.gain.setTargetAtTime(playing ? rumble*player.speed*.00073 : 0,audio.currentTime,.045);
    rollingFilter.frequency.setTargetAtTime(390+player.speed*3+Math.abs(player.slip)*630,audio.currentTime,.07);
  }
  const speedLabel = String(state==='run' || state==='paused' ? Math.round(player.speed) : 0);
  if (speedReadout.textContent!==speedLabel) speedReadout.textContent = speedLabel;
  draw(releaseReady);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
