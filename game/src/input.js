// Input for Sunnypatch Garden: mouse clicks and keyboard shortcuts, translated
// into game actions. Hit-testing lives in render.js (pickAt / hoverPlotAt).

import { CROPS } from './config.js';
import { applyTool, buySeed, endDay } from './rules.js';
import { SOUNDS, unlockAudio } from './audio.js';
import { hoverPlotAt, pickAt } from './render.js';
import { SCREEN_END, SCREEN_PLAY, SCREEN_SUMMARY, SCREEN_TITLE, createGame, isYearOver } from './state.js';

function showMessage(game, message) {
  game.message = message;
  game.messageUntil = performance.now() + 2600;
}

function startPlaying(game) {
  game.screen = SCREEN_PLAY;
  showMessage(game, 'Plant seeds, water daily, harvest when ripe!');
}

export function handleClick(game, clientX, clientY, canvas) {
  unlockAudio();
  const rect = canvas.getBoundingClientRect();
  const x = ((clientX - rect.left) / rect.width) * 1280;
  const y = ((clientY - rect.top) / rect.height) * 720;
  const hit = pickAt(game, x, y);
  if (!hit) return game;
  if (hit.type === 'start') {
    SOUNDS.click(game);
    startPlaying(game);
    return game;
  }
  if (hit.type === 'restart') {
    SOUNDS.click(game);
    return createGame(game.seed + 1);
  }
  if (hit.type === 'next') {
    SOUNDS.click(game);
    game.screen = SCREEN_PLAY;
    return game;
  }
  if (hit.type === 'tool') {
    game.tool = hit.tool;
    SOUNDS.click(game);
    showMessage(game, `Tool: ${hit.tool} — click a plot to use it.`);
    return game;
  }
  if (hit.type === 'seed') {
    if (game.selectedCrop === hit.crop) {
      const bought = buySeed(game, hit.crop);
      if (bought.ok) SOUNDS.coin(game);
      else SOUNDS.error(game);
      showMessage(game, bought.message);
    } else {
      game.selectedCrop = hit.crop;
      game.tool = 'plant';
      SOUNDS.click(game);
      const crop = CROPS.find((c) => c.id === hit.crop);
      showMessage(game, `${crop.name} selected. Click an empty plot to plant.`);
    }
    return game;
  }
  if (hit.type === 'endDay') {
    finishDay(game);
    return game;
  }
  if (hit.type === 'plot') {
    const result = applyTool(game, hit.bed, hit.plot);
    if (result.ok) {
      if (game.tool === 'water') SOUNDS.water(game);
      else if (game.tool === 'harvest') { SOUNDS.harvest(game); SOUNDS.coin(game); }
      else if (game.tool === 'plant') SOUNDS.plant(game);
      else SOUNDS.click(game);
    } else {
      SOUNDS.error(game);
    }
    showMessage(game, result.message);
    return game;
  }
  return game;
}

export function handleMouseMove(game, clientX, clientY, canvas) {
  const rect = canvas.getBoundingClientRect();
  const x = ((clientX - rect.left) / rect.width) * 1280;
  const y = ((clientY - rect.top) / rect.height) * 720;
  game.hoverPlot = hoverPlotAt(game, x, y);
}

export function finishDay(game) {
  const summary = endDay(game);
  SOUNDS.dayEnd(game);
  if (isYearOver(game)) {
    game.screen = SCREEN_END;
  } else {
    game.screen = SCREEN_SUMMARY;
    showMessage(game, summary.seasonChanged ? 'A new season begins!' : `Day ${summary.day} — keep growing!`);
  }
}

export function handleKey(game, key) {
  unlockAudio();
  const k = key.toLowerCase();
  if (game.screen === SCREEN_TITLE && (k === 'enter' || k === ' ')) {
    startPlaying(game);
    return game;
  }
  if (game.screen === SCREEN_END && k === 'r') {
    return createGame(game.seed + 1);
  }
  if (game.screen === SCREEN_SUMMARY && (k === ' ' || k === 'enter')) {
    game.screen = SCREEN_PLAY;
    return game;
  }
  if (game.screen !== SCREEN_PLAY) return game;
  if (k >= '1' && k <= '5') {
    game.selectedCrop = CROPS[Number(k) - 1].id;
    game.tool = 'plant';
    SOUNDS.click(game);
    showMessage(game, `${CROPS[Number(k) - 1].name} selected. Click an empty plot to plant.`);
    return game;
  }
  if (k === 'w') { game.tool = 'water'; SOUNDS.click(game); showMessage(game, 'Watering can ready — click a planted plot.'); }
  if (k === 'h') { game.tool = 'harvest'; SOUNDS.click(game); showMessage(game, 'Harvest mode — click a ripe crop.'); }
  if (k === 'x') { game.tool = 'shovel'; SOUNDS.click(game); showMessage(game, 'Shovel — click a plot to clear it.'); }
  if (k === 'p') { game.tool = 'plant'; SOUNDS.click(game); showMessage(game, 'Planting mode — click an empty plot.'); }
  if (k === 'm') { game.muted = !game.muted; showMessage(game, game.muted ? 'Sound off.' : 'Sound on.'); }
  if (k === ' ') finishDay(game);
  return game;
}
