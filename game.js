import { route, paintCity, drawCity, drawLamp, drawBenchCat, drawPlanterTrees, drawRider } from './city.js';
import { STEP, makeRider, skate, canGrab, canReleaseToAlley } from './skate.js';

const canvas = document.querySelector('#city');
const ctx = canvas.getContext('2d');
const map = document.querySelector('#map').getContext('2d');
const clock = document.querySelector('#time');
const record = document.querySelector('#record');
const play = document.querySelector('#play');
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
const openingCamera = {x: 58,y: 409};
const camera = {...openingCamera};
const skew = .235, depth = .84;
const recordKey = 'tangent.best.v5';
let size, baseZoom, pixelRatio;
let player = makeRider();
const riderPose = {heading:player.heading,lean:0,crouch:.4,reach:0,reachSide:1,gripX:0,gripY:0};
let finishPose = null;
let state = 'ready';
let pointer = null, mouseHeld = false, spaceHeld = false;
let elapsed = 0, animation = 0, last = 0, accumulator = 0;
let marks = [], markTimer = 0, heldHelp = false;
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
  if (touchOnly.matches) return;
  initializeSound();
  player = makeRider();
  Object.assign(riderPose,{heading:player.heading,lean:0,crouch:.4,reach:0,reachSide:1,gripX:0,gripY:0});
  finishPose = null;
  state = 'run';
  Object.assign(camera,openingCamera);
  pointer = null;
  mouseHeld = spaceHeld = false;
  elapsed = accumulator = markTimer = 0;
  marks = [];
  heldHelp = false;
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
canvas.addEventListener('pointerdown',(event) => {
  if (state !== 'run' || event.button !== 0 || event.pointerType === 'touch') return;
  steer(event);
  mouseHeld = true;
});
window.addEventListener('pointerup',(event) => {
  if (event.button === 0 && event.pointerType !== 'touch') mouseHeld = false;
});
window.addEventListener('pointercancel',(event) => {
  if (event.pointerType !== 'touch') mouseHeld = false;
});
function clearInput() {
  mouseHeld = spaceHeld = false;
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

function cursorWorld() {
  if (!pointer) return null;
  const zoom = viewZoom();
  const vertical = (pointer.y-size.height*.48)/zoom/depth;
  return {x:camera.x+(pointer.x-size.width*.5)/zoom-skew*vertical,y:camera.y+vertical};
}

function update(dt) {
  const cleanRelease = canReleaseToAlley(player);
  const event = skate(player,cursorWorld(),mouseHeld || spaceHeld,dt);
  if (event) sound(event === 'release' && cleanRelease ? 'cleanRelease' : event);
  if (event === 'grab') {
    heldHelp = true;
    riderPose.reachSide = route.lamp.x-player.x+skew*(route.lamp.y-player.y) < 0 ? -1 : 1;
  }
  const smoothing = 1-Math.exp(-13*dt);
  const angle = player.heading-riderPose.heading;
  riderPose.heading += Math.atan2(Math.sin(angle),Math.cos(angle))*smoothing;
  riderPose.lean += (player.slip*8-riderPose.lean)*smoothing;
  const crouch = Math.min(1,.27+Math.abs(player.slip)*.78+(player.attached ? .37 : 0));
  riderPose.crouch += (crouch-riderPose.crouch)*smoothing;
  riderPose.reach += ((player.attached ? 1 : 0)-riderPose.reach)*smoothing;
  if (!player.attached && riderPose.reach < .002) riderPose.reach = 0;
  if (player.attached) {
    riderPose.gripX = route.lamp.x-2-player.x;
    riderPose.gripY = route.lamp.y-player.y;
  }
  elapsed += dt;
  const skatingHard = Math.abs(player.slip)>.43 || event === 'bump';
  markTimer += dt;
  if (markTimer>.036 && skatingHard && player.speed>35) {
    const angle = Math.atan2(player.vy,player.vx);
    marks.push({x:player.x,y:player.y,a:angle,time:elapsed});
    markTimer = 0;
  }
  while (marks.length && elapsed-marks[0].time>4.5) marks.shift();

  const aimX = player.x+Math.min(260,player.vx*1.65)+Math.max(0,player.y-510)*.22+70;
  const aimY = Math.min(895,player.y+226);
  camera.x += (aimX-camera.x)*(1-Math.exp(-3.3*dt));
  camera.y += (aimY-camera.y)*(1-Math.exp(-3.3*dt));
  if (player.x >= route.finish) finish();
}

function drawMap() {
  const sx = x => 29+(x-route.start.x)*.104;
  const sy = y => 10+(y-route.start.y)*.048;
  const turnX = sx(115), turnY = sy(914);
  map.clearRect(0,0,216,76);
  map.beginPath();
  map.moveTo(sx(route.start.x),sy(route.start.y));
  map.lineTo(sx(route.start.x),turnY-13);
  map.quadraticCurveTo(sx(route.start.x),turnY,turnX,turnY);
  map.lineTo(sx(route.finish),turnY);
  map.lineJoin = 'round';
  map.lineCap = 'round';
  map.lineWidth = 6;
  map.strokeStyle = '#abb5de';
  map.stroke();
  map.fillStyle = '#f4e3ba';
  map.fillRect(sx(route.finish)-1,turnY-6,5,12);
  map.beginPath();
  map.arc(sx(player.x),sy(player.y),5.5,0,Math.PI*2);
  map.fillStyle = '#ff8b57';
  map.fill();
  map.lineWidth = 2;
  map.strokeStyle = '#242844';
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
      ctx.moveTo(px-dx*6,py-dy*6);
      ctx.lineTo(px+dx*2,py+dy*2);
      ctx.stroke();
    }
  }
}

function draw(releaseReady) {
  ctx.setTransform(pixelRatio,0,0,pixelRatio,0,0);
  ctx.fillStyle = '#ad7b66';
  ctx.fillRect(0,0,size.width,size.height);
  ctx.translate(size.width*.5,size.height*.48);
  const zoom = viewZoom();
  ctx.scale(zoom,zoom);
  ctx.transform(1,0,skew,depth,0,0);
  ctx.translate(-camera.x,-camera.y);
  drawCity(ctx,backdrop);
  drawBenchCat(ctx,player,animation);
  drawTrail();
  drawLamp(ctx,route.lamp,canGrab(player),player.attached,animation,releaseReady);
  drawPlanterTrees(ctx,player,false);
  drawRider(ctx,player,riderPose,animation,finishPose,skew);
  drawPlanterTrees(ctx,player,true);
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
  const releaseReady = canReleaseToAlley(player);
  if (state === 'run' && !document.hidden) {
    notice.textContent = releaseReady ? 'В переулок · отпусти сейчас' :
      player.attached ? 'Держись, пока скейт не повернёт к переулку' :
      canGrab(player) ? 'Зажми ЛКМ или пробел, чтобы схватиться' :
      !heldHelp && player.y > 485 && player.y < 765 ? 'Фонарь впереди · держись ближе к нему' :
      elapsed < 4 ? 'Веди курсор туда, куда хочешь ехать' : '';
  }
  if (audio && rollingVolume) {
    const playing = state === 'run' && !muted && !document.hidden;
    const onPlaza = player.y > 740 && player.x < 333;
    const rumble = onPlaza ? .72+.16*Math.sin(elapsed*71) : .65+.12*Math.sin(elapsed*86);
    rollingVolume.gain.setTargetAtTime(playing ? rumble*player.speed*.00073 : 0,audio.currentTime,.045);
    rollingFilter.frequency.setTargetAtTime(390+player.speed*3+Math.abs(player.slip)*630,audio.currentTime,.07);
  }
  draw(releaseReady);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
