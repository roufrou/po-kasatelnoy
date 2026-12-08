import { ground } from './ground/manifest.js';

const { size, left, top, rows, overview } = ground;
const columns = rows[0].length;
const tiles = rows.map(row => row.map(([x,y,file]) => ({x,y,file,image:null})));
const preview = {...overview,image:null};
const maxRequests = 4;
const retryDelay = 3000;
let visible = [];
let requested = [];
let requests = 0;
let retryTimer;
let region;

async function decode(tile) {
  const image = new Image();
  image.decoding = 'async';
  image.src = new URL('./ground/'+tile.file,import.meta.url).href;
  await image.decode();
  return image;
}

function requestTiles() {
  clearTimeout(retryTimer);
  const now = performance.now();
  let nextRetry = Infinity;
  for (const tile of requested) {
    if (tile.image || tile.loading) continue;
    if (tile.retryAt>now) {
      nextRetry = Math.min(nextRetry,tile.retryAt);
      continue;
    }
    if (requests===maxRequests) break;
    requests++;
    tile.loading = true;
    decode(tile).then(image => {
      if (tile.keep) tile.image = image;
      tile.retryAt = 0;
    }).catch(() => {
      tile.retryAt = performance.now()+retryDelay;
    }).finally(() => {
      tile.loading = false;
      requests--;
      requestTiles();
    });
  }
  if (nextRetry<Infinity) retryTimer = setTimeout(requestTiles,nextRetry-now);
}

function tilesIn(box,padding=0) {
  const found = [];
  for (let row=Math.max(0,box.top-padding); row<=Math.min(rows.length-1,box.bottom+padding); row++) {
    for (let col=Math.max(0,box.left-padding); col<=Math.min(columns-1,box.right+padding); col++) {
      found.push(tiles[row][col]);
    }
  }
  return found;
}

function planGround(view) {
  const box = {
    left:Math.floor(view.left/size)-left,right:Math.floor(view.right/size)-left,
    top:Math.floor(view.top/size)-top,bottom:Math.floor(view.bottom/size)-top,
  };
  if (region && box.left===region.left && box.right===region.right &&
      box.top===region.top && box.bottom===region.bottom) return;
  for (const tile of tilesIn(region ?? box,2)) tile.keep = false;
  region = box;
  for (const tile of tilesIn(box,2)) tile.keep = true;
  for (const row of tiles) {
    for (const tile of row) {
      if (!tile.keep) tile.image = null;
    }
  }

  visible = tilesIn(box);
  // A full ring covers side branches as well as the road ahead.
  const neighbors = tilesIn(box,1).filter(tile => !visible.includes(tile));
  preview.keep = true;
  requested = [...visible,preview,...neighbors];
  requestTiles();
}

export function drawGround(ctx,view) {
  planGround(view);
  const missing = visible.some(tile => !tile.image);
  if (missing && preview.image) {
    const {image,x,y,unit} = preview;
    ctx.drawImage(image,x,y,image.width*unit,image.height*unit);
  }
  for (const {image,x,y} of visible) {
    if (image) ctx.drawImage(image,x,y);
  }
  return !missing || (!!preview.image && visible.every(tile => tile.image || tile.retryAt));
}
