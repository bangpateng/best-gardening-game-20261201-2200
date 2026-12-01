// The renderer for Sunnypatch Garden: every pixel the game draws, on one canvas.
// Geometry lives here too, so input hit-testing uses the exact same rectangles.

import {
  CANVAS_HEIGHT, CANVAS_WIDTH, CROPS, DAYS_PER_SEASON, DAYS_PER_YEAR,
  GROWTH_STAGE_NAMES, SEASONS,
} from './config.js';
import { growthStage, isReady, sellPrice } from './rules.js';
import {
  countPlanted, countReady, dayInSeason, seasonIndex, seasonProgress,
} from './state.js';

export const BED_W = 380;
export const BED_H = 260;
export const PLOT_SIZE = 110;
export const PLOT_GAP = 16;
export const BED_ORIGINS = [
  { x: 36, y: 96 }, { x: 440, y: 96 },
  { x: 36, y: 376 }, { x: 440, y: 376 },
];
export const PANEL = { x: 856, y: 96, w: 388, h: 540 };
export const TOOLBAR = { x: 36, y: 648, w: 1208, h: 64 };

const BED_NAMES = ['Bed 1 — Sunny Row', 'Bed 2 — Berry Row', 'Bed 3 — Veggie Row', 'Bed 4 — Flower Row'];

export function plotRect(bed, plot) {
  const origin = BED_ORIGINS[bed];
  const col = plot % 2;
  const row = Math.floor(plot / 2);
  const x0 = origin.x + 72 + col * (PLOT_SIZE + PLOT_GAP);
  const y0 = origin.y + 20 + row * (PLOT_SIZE + PLOT_GAP);
  return { x: x0, y: y0, w: PLOT_SIZE, h: PLOT_SIZE };
}

function plotCenter(bed, plot) {
  const r = plotRect(bed, plot);
  return { x: r.x + r.w / 2, y: r.y + r.h / 2 };
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, weight = 'bold', align = 'left') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px "Trebuchet MS", "Segoe UI", sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function coinIcon(ctx, x, y, r) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = '#ffc93c';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#b8860b';
  ctx.stroke();
  text(ctx, '$', x, y + 1, r + 4, '#8a6508', 'bold', 'center');
}

function drawSeasonIcon(ctx, season, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  ctx.lineWidth = 2.5;
  if (season === 0) {
    // spring flower
    ctx.fillStyle = '#ff8fb3';
    for (let i = 0; i < 5; i += 1) {
      const a = (i / 5) * Math.PI * 2;
      ctx.beginPath();
      ctx.ellipse(Math.cos(a) * s * 0.45, Math.sin(a) * s * 0.45, s * 0.32, s * 0.32, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.beginPath(); ctx.arc(0, 0, s * 0.3, 0, Math.PI * 2); ctx.fillStyle = '#ffc93c'; ctx.fill();
  } else if (season === 1) {
    // summer sun
    ctx.strokeStyle = '#f5a623';
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * s * 0.6, Math.sin(a) * s * 0.6);
      ctx.lineTo(Math.cos(a) * s * 0.95, Math.sin(a) * s * 0.95);
      ctx.stroke();
    }
    ctx.beginPath(); ctx.arc(0, 0, s * 0.45, 0, Math.PI * 2); ctx.fillStyle = '#ffcf3f'; ctx.fill();
  } else if (season === 2) {
    // autumn leaf
    ctx.fillStyle = '#e07b39';
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.9);
    ctx.quadraticCurveTo(s * 0.9, -s * 0.2, s * 0.4, s * 0.7);
    ctx.quadraticCurveTo(0, s * 0.95, -s * 0.4, s * 0.7);
    ctx.quadraticCurveTo(-s * 0.9, -s * 0.2, 0, -s * 0.9);
    ctx.fill();
    ctx.strokeStyle = '#a34d16';
    ctx.beginPath(); ctx.moveTo(0, -s * 0.7); ctx.lineTo(0, s * 0.9); ctx.stroke();
  } else {
    // winter snowflake
    ctx.strokeStyle = '#7fb3d5';
    for (let i = 0; i < 3; i += 1) {
      const a = (i / 3) * Math.PI;
      ctx.beginPath();
      ctx.moveTo(-Math.cos(a) * s * 0.9, -Math.sin(a) * s * 0.9);
      ctx.lineTo(Math.cos(a) * s * 0.9, Math.sin(a) * s * 0.9);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawCrop(ctx, crop, stage, cx, cy, wilted, ready) {
  const s = PLOT_SIZE;
  if (stage === 0) {
    // seeds: three little dots in the soil
    ctx.fillStyle = '#5b3a1e';
    for (const [dx, dy] of [[-14, 6], [0, -4], [14, 8]]) {
      ctx.beginPath(); ctx.arc(cx + dx, cy + dy, 4, 0, Math.PI * 2); ctx.fill();
    }
    return;
  }
  const leaf = wilted ? '#8a7a3a' : crop.leaf;
  const h = [0, 16, 30, 44, 52][stage];
  ctx.strokeStyle = wilted ? '#7a6a2a' : '#2e7d32';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(cx, cy + 26); ctx.lineTo(cx, cy + 26 - h); ctx.stroke();
  // leaves
  ctx.fillStyle = leaf;
  const leafCount = stage + 1;
  for (let i = 0; i < leafCount; i += 1) {
    const a = -Math.PI / 2 + (i - (leafCount - 1) / 2) * 0.7;
    const lx = cx + Math.cos(a) * 16;
    const ly = cy + 26 - h * 0.55 + Math.sin(a) * 10;
    ctx.beginPath(); ctx.ellipse(lx, ly, 13, 7, a, 0, Math.PI * 2); ctx.fill();
  }
  if (stage >= 3) {
    ctx.fillStyle = crop.fruit;
    if (crop.id === 'sunflower') {
      ctx.beginPath(); ctx.arc(cx, cy + 26 - h - 6, 20, 0, Math.PI * 2); ctx.fillStyle = '#ffc93c'; ctx.fill();
      ctx.beginPath(); ctx.arc(cx, cy + 26 - h - 6, 9, 0, Math.PI * 2); ctx.fillStyle = '#7a4a12'; ctx.fill();
    } else if (crop.id === 'carrot') {
      ctx.fillStyle = '#ff7f2a';
      ctx.beginPath(); ctx.moveTo(cx - 9, cy + 8); ctx.lineTo(cx + 9, cy + 8); ctx.lineTo(cx, cy + 30); ctx.closePath(); ctx.fill();
    } else if (crop.id === 'pumpkin') {
      ctx.beginPath(); ctx.ellipse(cx, cy + 14, 24, 18, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#c96a10'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(cx, cy - 2); ctx.lineTo(cx, cy + 30); ctx.stroke();
    } else {
      // strawberry / tomato: round fruits on the bush
      const spots = stage >= 4 ? [[-16, -6], [12, -14], [2, 4], [-4, -20]] : [[-12, -4], [10, -10]];
      for (const [dx, dy] of spots) {
        ctx.beginPath(); ctx.arc(cx + dx, cy + 26 - h * 0.6 + dy, stage >= 4 ? 8 : 5, 0, Math.PI * 2); ctx.fill();
      }
    }
  }
  if (ready) {
    ctx.strokeStyle = '#ffd700';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(cx, cy, s * 0.42, 0, Math.PI * 2); ctx.stroke();
    text(ctx, '!', cx + 38, cy - 34, 22, '#ffd700', 'bold', 'center');
  }
  if (wilted) {
    text(ctx, 'DRY', cx, cy - 44, 13, '#fff', 'bold', 'center');
  }
}

function drawWateringCan(ctx, x, y, scale, tilt) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.scale(scale, scale);
  // body
  ctx.fillStyle = '#3f8fbf';
  roundRect(ctx, -16, -12, 34, 26, 6);
  ctx.fill();
  ctx.fillStyle = '#2f6f9f';
  ctx.fillRect(-16, -12, 34, 6);
  // spout
  ctx.strokeStyle = '#2f6f9f';
  ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(16, -4); ctx.lineTo(34, -16); ctx.stroke();
  // rose head
  ctx.fillStyle = '#2f6f9f';
  ctx.beginPath(); ctx.arc(36, -18, 6, 0, Math.PI * 2); ctx.fill();
  // handle
  ctx.strokeStyle = '#2f6f9f';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(-18, 1, 9, Math.PI * 0.5, Math.PI * 1.5); ctx.stroke();
  ctx.restore();
}

function drawGardener(ctx, game, x, y, scale) {
  // Pip the gardener, standing with the watering can in hand.
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  // legs
  ctx.fillStyle = '#5b4636';
  ctx.fillRect(-12, -34, 10, 34);
  ctx.fillRect(2, -34, 10, 34);
  // body: green apron over shirt
  ctx.fillStyle = '#4caf50';
  roundRect(ctx, -18, -72, 36, 42, 8);
  ctx.fill();
  ctx.fillStyle = '#2e7d32';
  ctx.fillRect(-18, -52, 36, 10);
  // head
  ctx.fillStyle = '#f2c89b';
  ctx.beginPath(); ctx.arc(0, -86, 15, 0, Math.PI * 2); ctx.fill();
  // straw hat
  ctx.fillStyle = '#e8c85a';
  ctx.beginPath(); ctx.ellipse(0, -96, 24, 7, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(0, -98, 13, Math.PI, 0); ctx.fill();
  // arm holding the can out to the right
  ctx.strokeStyle = '#f2c89b';
  ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(12, -62); ctx.lineTo(30, -48); ctx.stroke();
  drawWateringCan(ctx, 44, -44, 0.9, game.watering ? -0.5 : -0.15);
  ctx.restore();
}

function drawPlot(ctx, game, bed, plot) {
  const r = plotRect(bed, plot);
  const p = game.beds[bed].plots[plot];
  const hover = game.hoverPlot && game.hoverPlot.bed === bed && game.hoverPlot.plot === plot;
  ctx.fillStyle = p.watered ? '#4a2f1c' : '#6b4423';
  roundRect(ctx, r.x, r.y, r.w, r.h, 10);
  ctx.fill();
  // soil rows
  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  ctx.lineWidth = 3;
  for (let i = 1; i <= 3; i += 1) {
    ctx.beginPath(); ctx.moveTo(r.x + 10, r.y + (i * r.h) / 4); ctx.lineTo(r.x + r.w - 10, r.y + (i * r.h) / 4); ctx.stroke();
  }
  if (p.crop) {
    const crop = CROPS.find((c) => c.id === p.crop);
    drawCrop(ctx, crop, growthStage(p), r.x + r.w / 2, r.y + r.h / 2 + 6, p.wilted, isReady(p));
    if (isReady(p)) text(ctx, 'READY', r.x + r.w / 2, r.y + r.h - 12, 13, '#ffd700', 'bold', 'center');
    else text(ctx, GROWTH_STAGE_NAMES[growthStage(p)], r.x + r.w / 2, r.y + r.h - 12, 11, '#ffe9c9', 'bold', 'center');
  } else {
    text(ctx, '+ plant', r.x + r.w / 2, r.y + r.h / 2, 14, 'rgba(255,255,255,0.45)', 'bold', 'center');
  }
  if (p.watered && p.crop) {
    ctx.fillStyle = '#5fb7e8';
    ctx.beginPath(); ctx.arc(r.x + r.w - 14, r.y + r.h - 14, 7, 0, Math.PI * 2); ctx.fill();
    text(ctx, '~', r.x + r.w - 14, r.y + r.h - 13, 11, '#fff', 'bold', 'center');
  }
  if (hover) {
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 3;
    roundRect(ctx, r.x - 2, r.y - 2, r.w + 4, r.h + 4, 12);
    ctx.stroke();
  }
}

function drawBed(ctx, game, bed) {
  const o = BED_ORIGINS[bed];
  ctx.fillStyle = '#8d5a2b';
  roundRect(ctx, o.x, o.y, BED_W, BED_H, 12);
  ctx.fill();
  ctx.fillStyle = '#a9713d';
  roundRect(ctx, o.x + 6, o.y + 6, BED_W - 12, BED_H - 12, 9);
  ctx.fill();
  text(ctx, BED_NAMES[bed], o.x + 16, o.y + 12, 13, '#ffe9c9', 'bold');
  for (let p = 0; p < 4; p += 1) drawPlot(ctx, game, bed, p);
}

function drawHud(ctx, game) {
  ctx.fillStyle = '#2e5d33';
  ctx.fillRect(0, 0, CANVAS_WIDTH, 64);
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath(); ctx.arc(52, 32, 20, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#7a4a12';
  ctx.beginPath(); ctx.arc(52, 32, 9, 0, Math.PI * 2); ctx.fill();
  text(ctx, 'SUNNYPATCH GARDEN', 84, 33, 26, '#fff');
  coinIcon(ctx, 480, 32, 13);
  text(ctx, `${game.coins}`, 500, 33, 22, '#ffd94d');
  text(ctx, `Harvested: ${game.harvestedTotal}`, 580, 33, 16, '#cfe8c9');
  const season = seasonIndex(game);
  drawSeasonIcon(ctx, season, 880, 32, 16);
  text(ctx, `${SEASONS[season].name}  ·  Day ${game.day} / ${DAYS_PER_YEAR}`, 906, 33, 20, '#fff');
  text(ctx, game.muted ? 'Sound: OFF' : 'Sound: ON', 1264, 33, 14, '#cfe8c9', 'bold', 'right');
}

function drawCalendarPanel(ctx, game) {
  const p = { x: PANEL.x, y: PANEL.y, w: PANEL.w, h: 150 };
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  roundRect(ctx, p.x, p.y, p.w, p.h, 12);
  ctx.fill();
  text(ctx, 'SEASON CALENDAR', p.x + 16, p.y + 18, 15, '#2e5d33');
  const season = seasonIndex(game);
  drawSeasonIcon(ctx, season, p.x + 40, p.y + 62, 26);
  text(ctx, SEASONS[season].name, p.x + 78, p.y + 52, 24, '#333');
  text(ctx, `Day ${dayInSeason(game)} of ${DAYS_PER_SEASON}  ·  Year day ${game.day} / ${DAYS_PER_YEAR}`,
    p.x + 78, p.y + 80, 14, '#666');
  // 10-day progress bar
  const barX = p.x + 16;
  const barW = p.w - 32;
  const segW = barW / DAYS_PER_SEASON;
  for (let i = 0; i < DAYS_PER_SEASON; i += 1) {
    ctx.fillStyle = i < dayInSeason(game) ? '#4caf50' : '#d9d9d9';
    roundRect(ctx, barX + i * segW + 1, p.y + 104, segW - 2, 16, 4);
    ctx.fill();
  }
  const next = SEASONS[(season + 1) % 4];
  text(ctx, `Next: ${next.name}  ·  ${SEASONS[season].bonus ? `${SEASONS[season].bonus}s sell for 1.5x now!` : 'Winter: crops grow half speed'}`,
    p.x + 16, p.y + 136, 13, '#7a5a2b');
}

function drawInventoryPanel(ctx, game) {
  const p = { x: PANEL.x, y: PANEL.y + 162, w: PANEL.w, h: 246 };
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  roundRect(ctx, p.x, p.y, p.w, p.h, 12);
  ctx.fill();
  text(ctx, 'SEED & HARVEST INVENTORY', p.x + 16, p.y + 18, 15, '#2e5d33');
  text(ctx, 'Click a seed row to BUY one (coins) or SELECT it to plant.', p.x + 16, p.y + 40, 12, '#888');
  let y = p.y + 66;
  for (const crop of CROPS) {
    const selected = game.selectedCrop === crop.id;
    if (selected) {
      ctx.fillStyle = '#e8f5e9';
      roundRect(ctx, p.x + 8, y - 13, p.w - 16, 28, 7);
      ctx.fill();
    }
    ctx.fillStyle = crop.fruit;
    ctx.beginPath(); ctx.arc(p.x + 26, y, 8, 0, Math.PI * 2); ctx.fill();
    text(ctx, crop.name, p.x + 42, y, 14, '#333');
    text(ctx, `seeds: ${game.seeds[crop.id]}`, p.x + 150, y, 13, '#555');
    text(ctx, `harvested: ${game.harvest[crop.id]}`, p.x + 240, y, 13, '#555');
    text(ctx, `$${crop.seedPrice}`, p.x + p.w - 18, y, 13, '#b8860b', 'bold', 'right');
    y += 30;
  }
  const ready = countReady(game);
  const planted = countPlanted(game);
  text(ctx, `Planted: ${planted}/16   ·   Ready to harvest: ${ready}   ·   Total earned: ${game.coinsEarned} coins`,
    p.x + 16, y + 12, 13, '#2e5d33');
}

function drawTipsPanel(ctx) {
  const p = { x: PANEL.x, y: PANEL.y + 420, w: PANEL.w, h: 120 };
  ctx.fillStyle = 'rgba(46,93,51,0.92)';
  roundRect(ctx, p.x, p.y, p.w, p.h, 12);
  ctx.fill();
  text(ctx, 'HOW TO PLAY', p.x + 16, p.y + 18, 14, '#ffd94d');
  text(ctx, '1-5 select seed · W water · H harvest · X clear', p.x + 16, p.y + 44, 13, '#fff');
  text(ctx, 'Click a plot to use the tool. Water every day', p.x + 16, p.y + 64, 13, '#fff');
  text(ctx, 'or crops wilt! Space = end day. Ripe crops', p.x + 16, p.y + 84, 13, '#fff');
  text(ctx, 'sell at once. Plant what the season rewards.', p.x + 16, p.y + 104, 13, '#fff');
}

function drawToolbar(ctx, game) {
  const t = TOOLBAR;
  ctx.fillStyle = '#2e5d33';
  roundRect(ctx, t.x, t.y, t.w, t.h, 12);
  ctx.fill();
  drawGardener(ctx, game, 96, t.y + 62, 0.95);
  const tools = [
    { id: 'plant', label: 'Plant [P]' },
    { id: 'water', label: 'Water [W]' },
    { id: 'harvest', label: 'Harvest [H]' },
    { id: 'shovel', label: 'Clear [X]' },
  ];
  let x = 170;
  for (const tool of tools) {
    const selected = game.tool === tool.id;
    ctx.fillStyle = selected ? '#ffd94d' : '#ffffff';
    roundRect(ctx, x, t.y + 12, 118, 40, 8);
    ctx.fill();
    if (tool.id === 'water') drawWateringCan(ctx, x + 18, t.y + 32, 0.45, -0.2);
    text(ctx, tool.label, x + (tool.id === 'water' ? 46 : 59), t.y + 33, 13, selected ? '#333' : '#2e5d33', 'bold', tool.id === 'water' ? 'left' : 'center');
    x += 128;
  }
  const crop = CROPS.find((c) => c.id === game.selectedCrop);
  text(ctx, `Seed: ${crop.name} ($${crop.seedPrice})`, x + 10, t.y + 33, 14, '#fff');
  const endX = t.x + t.w - 190;
  ctx.fillStyle = '#ff8c42';
  roundRect(ctx, endX, t.y + 12, 170, 40, 8);
  ctx.fill();
  text(ctx, 'End Day  [Space]', endX + 85, t.y + 33, 15, '#fff', 'bold', 'center');
}

function drawWateringDrops(ctx, game) {
  if (!game.watering) return;
  const target = plotCenter(game.watering.bed, game.watering.plot);
  const from = { x: 150, y: 610 };
  const t = Math.min(1, game.watering.t);
  for (let i = 0; i < 5; i += 1) {
    const u = Math.max(0, Math.min(1, t * 1.4 - i * 0.12));
    const x = (1 - u) * (1 - u) * from.x + 2 * (1 - u) * u * ((from.x + target.x) / 2) + u * u * target.x;
    const y = (1 - u) * (1 - u) * from.y + 2 * (1 - u) * u * (Math.min(from.y, target.y) - 120) + u * u * target.y;
    ctx.fillStyle = 'rgba(95,183,232,0.9)';
    ctx.beginPath(); ctx.arc(x, y, 5, 0, Math.PI * 2); ctx.fill();
  }
  if (t > 0.85) {
    ctx.strokeStyle = 'rgba(95,183,232,0.9)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(target.x, target.y, 14 + (t - 0.85) * 120, 0, Math.PI * 2); ctx.stroke();
  }
}

function drawMessage(ctx, game, now) {
  if (!game.message || now > game.messageUntil) return;
  const w = 480;
  const x = (CANVAS_WIDTH - w) / 2;
  const y = 68;
  ctx.fillStyle = 'rgba(30,30,30,0.88)';
  roundRect(ctx, x, y, w, 26, 13);
  ctx.fill();
  text(ctx, game.message, CANVAS_WIDTH / 2, y + 14, 14, '#fff', 'bold', 'center');
}

function drawTitleScreen(ctx, game) {
  const season = 0;
  ctx.fillStyle = SEASONS[season].sky;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  // hills
  ctx.fillStyle = '#8bc98f';
  ctx.beginPath(); ctx.ellipse(320, 760, 520, 220, 0, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#6db56f';
  ctx.beginPath(); ctx.ellipse(1000, 780, 560, 240, 0, Math.PI, 0); ctx.fill();
  // decorative crops row
  for (let i = 0; i < 7; i += 1) {
    const crop = CROPS[i % CROPS.length];
    drawCrop(ctx, crop, 4, 110 + i * 150, 640, false, false);
  }
  drawGardener(ctx, game, 1140, 660, 1.4);
  text(ctx, 'SUNNYPATCH GARDEN', CANVAS_WIDTH / 2, 150, 64, '#2e5d33', 'bold', 'center');
  text(ctx, 'Plant it. Water it. Watch it grow. Sell the harvest!', CANVAS_WIDTH / 2, 210, 24, '#4a6b4f', 'bold', 'center');
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  roundRect(ctx, 340, 260, 600, 210, 14);
  ctx.fill();
  text(ctx, 'HOW TO PLAY', CANVAS_WIDTH / 2, 290, 18, '#2e5d33', 'center');
  text(ctx, 'Pick a seed (1-5), plant it in a bed, water it every day.', CANVAS_WIDTH / 2, 326, 16, '#333', 'bold', 'center');
  text(ctx, 'Crops grow through 5 stages: seed, sprout, growing,', CANVAS_WIDTH / 2, 352, 16, '#333', 'bold', 'center');
  text(ctx, 'mature, ready. Harvest ripe crops to earn coins.', CANVAS_WIDTH / 2, 378, 16, '#333', 'bold', 'center');
  text(ctx, 'Each season rewards one crop with 1.5x price. Winter is slow.', CANVAS_WIDTH / 2, 404, 16, '#333', 'bold', 'center');
  text(ctx, '40 days = one year. How rich can your garden get?', CANVAS_WIDTH / 2, 430, 16, '#333', 'bold', 'center');
  ctx.fillStyle = '#ff8c42';
  roundRect(ctx, 490, 500, 300, 56, 12);
  ctx.fill();
  text(ctx, 'Click or press Enter to start', 640, 529, 20, '#fff', 'bold', 'center');
}

function drawSummaryCard(ctx, game) {
  const s = game.lastSummary;
  ctx.fillStyle = 'rgba(20,40,20,0.55)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  const w = 560;
  const h = 330;
  const x = (CANVAS_WIDTH - w) / 2;
  const y = 170;
  ctx.fillStyle = '#fffdf5';
  roundRect(ctx, x, y, w, h, 16);
  ctx.fill();
  text(ctx, `Day ${s.day - 1} complete!`, CANVAS_WIDTH / 2, y + 40, 30, '#2e5d33', 'bold', 'center');
  text(ctx, `${s.grown} crop${s.grown === 1 ? '' : 's'} grew a stage`, CANVAS_WIDTH / 2, y + 92, 18, '#333', 'bold', 'center');
  text(ctx, s.wilted > 0 ? `${s.wilted} crop${s.wilted === 1 ? '' : 's'} wilted — water them tomorrow!` : 'No crops wilted. Nice watering!',
    CANVAS_WIDTH / 2, y + 124, 18, s.wilted > 0 ? '#b3541e' : '#333', 'bold', 'center');
  text(ctx, `${s.ready} crop${s.ready === 1 ? ' is' : 's are'} ripe and ready to harvest`, CANVAS_WIDTH / 2, y + 156, 18, '#333', 'bold', 'center');
  if (s.seasonChanged) {
    const season = SEASONS[seasonIndex(game)];
    text(ctx, `A new season begins: ${season.name}!`, CANVAS_WIDTH / 2, y + 190, 18, '#b3541e', 'bold', 'center');
    text(ctx, season.bonus ? `${season.bonus}s now sell for 1.5x.` : 'Crops grow half speed in winter.',
      CANVAS_WIDTH / 2, y + 218, 15, '#666', 'bold', 'center');
  }
  ctx.fillStyle = '#ff8c42';
  roundRect(ctx, CANVAS_WIDTH / 2 - 130, y + h - 70, 260, 48, 10);
  ctx.fill();
  text(ctx, `Start Day ${s.day}  [Space]`, CANVAS_WIDTH / 2, y + h - 45, 18, '#fff', 'bold', 'center');
}

function drawEndScreen(ctx, game) {
  ctx.fillStyle = '#2e5d33';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  drawSeasonIcon(ctx, 1, 640, 110, 60);
  text(ctx, 'YEAR COMPLETE!', CANVAS_WIDTH / 2, 210, 56, '#ffd94d', 'bold', 'center');
  text(ctx, 'Your garden survived all four seasons.', CANVAS_WIDTH / 2, 258, 20, '#fff', 'bold', 'center');
  const score = game.coinsEarned + game.harvestedTotal * 5;
  ctx.fillStyle = 'rgba(255,255,255,0.95)';
  roundRect(ctx, 340, 300, 600, 220, 16);
  ctx.fill();
  text(ctx, `FINAL SCORE: ${score}`, CANVAS_WIDTH / 2, 348, 34, '#2e5d33', 'bold', 'center');
  text(ctx, `Coins earned: ${game.coinsEarned}   ·   Crops harvested: ${game.harvestedTotal}`, CANVAS_WIDTH / 2, 396, 18, '#333', 'bold', 'center');
  text(ctx, `Planted: ${game.plantedTotal}   ·   Watered: ${game.wateredTotal} times`, CANVAS_WIDTH / 2, 428, 18, '#333', 'bold', 'center');
  const best = game.bestCrop ? CROPS.find((c) => c.id === game.bestCrop).name : '—';
  text(ctx, `Best crop: ${best} (${game.bestCrop ? game.harvest[game.bestCrop] : 0} harvested)`, CANVAS_WIDTH / 2, 460, 18, '#333', 'bold', 'center');
  text(ctx, `Coins in pocket: ${game.coins}`, CANVAS_WIDTH / 2, 492, 18, '#333', 'bold', 'center');
  ctx.fillStyle = '#ff8c42';
  roundRect(ctx, 490, 560, 300, 56, 12);
  ctx.fill();
  text(ctx, 'Play again  [R]', 640, 589, 20, '#fff', 'bold', 'center');
}

/** Draw one frame of the game. `now` is milliseconds, for the message fade. */
export function render(ctx, game, now) {
  if (game.screen === 'title') {
    drawTitleScreen(ctx, game);
    return;
  }
  if (game.screen === 'end') {
    drawEndScreen(ctx, game);
    return;
  }
  const season = seasonIndex(game);
  ctx.fillStyle = SEASONS[season].sky;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  ctx.fillStyle = '#7cc47f';
  ctx.fillRect(0, 64, CANVAS_WIDTH, CANVAS_HEIGHT - 64);
  drawHud(ctx, game);
  for (let b = 0; b < 4; b += 1) drawBed(ctx, game, b);
  drawCalendarPanel(ctx, game);
  drawInventoryPanel(ctx, game);
  drawTipsPanel(ctx);
  drawToolbar(ctx, game);
  drawWateringDrops(ctx, game);
  drawMessage(ctx, game, now);
  if (game.screen === 'summary') drawSummaryCard(ctx, game);
}

// ---- hit-testing: the same rectangles the renderer draws ----

export function pickAt(game, x, y) {
  if (game.screen === 'title') {
    if (x >= 490 && x <= 790 && y >= 500 && y <= 556) return { type: 'start' };
    return { type: 'start' };
  }
  if (game.screen === 'end') {
    if (x >= 490 && x <= 790 && y >= 560 && y <= 616) return { type: 'restart' };
    return null;
  }
  if (game.screen === 'summary') {
    const cx = CANVAS_WIDTH / 2;
    if (x >= cx - 130 && x <= cx + 130 && y >= 170 + 330 - 70 && y <= 170 + 330 - 22) return { type: 'next' };
    return null;
  }
  // toolbar tools
  let tx = 170;
  const tools = ['plant', 'water', 'harvest', 'shovel'];
  for (const tool of tools) {
    if (x >= tx && x <= tx + 118 && y >= TOOLBAR.y + 12 && y <= TOOLBAR.y + 52) return { type: 'tool', tool };
    tx += 128;
  }
  // end day button
  const endX = TOOLBAR.x + TOOLBAR.w - 190;
  if (x >= endX && x <= endX + 170 && y >= TOOLBAR.y + 12 && y <= TOOLBAR.y + 52) return { type: 'endDay' };
  // inventory seed rows (click to select / buy)
  const invY0 = PANEL.y + 162 + 66;
  for (let i = 0; i < CROPS.length; i += 1) {
    const ry = invY0 + i * 30;
    if (x >= PANEL.x && x <= PANEL.x + PANEL.w && y >= ry - 13 && y <= ry + 15) {
      return { type: 'seed', crop: CROPS[i].id };
    }
  }
  // plots
  for (let b = 0; b < 4; b += 1) {
    for (let p = 0; p < 4; p += 1) {
      const r = plotRect(b, p);
      if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return { type: 'plot', bed: b, plot: p };
    }
  }
  return null;
}

export function hoverPlotAt(game, x, y) {
  for (let b = 0; b < 4; b += 1) {
    for (let p = 0; p < 4; p += 1) {
      const r = plotRect(b, p);
      if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return { bed: b, plot: p };
    }
  }
  return null;
}
