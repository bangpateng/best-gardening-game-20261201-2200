// The screenshot scenes behind ?shot=start|play|end. Each one plays the real
// rules forward from a fresh garden with a fixed seed, steered by a small
// autopilot (water everything, harvest what is ripe, plant the season's crop),
// so every frame is what a real game looks like and the same seed always
// gives the same frame. The play scene then stages one plot at each of the
// five growth stages, so the cover shows the whole game at a glance.

import { CROPS } from './config.js';
import { buySeed, endDay, harvestPlot, plantSeed, waterPlot } from './rules.js';
import { createGame, seasonIndex } from './state.js';
import { mulberry32, pickFrom } from './random.js';

const PLANT_ORDER = ['carrot', 'strawberry', 'tomato', 'sunflower', 'pumpkin'];

/** One deterministic day: water, harvest, plant, then end the day. */
function playOneDay(game, rng) {
  for (let b = 0; b < 4; b += 1) {
    for (let p = 0; p < 4; p += 1) {
      const plot = game.beds[b].plots[p];
      if (plot.crop && plot.progress >= 1) harvestPlot(game, b, p);
    }
  }
  for (let b = 0; b < 4; b += 1) {
    for (let p = 0; p < 4; p += 1) {
      const plot = game.beds[b].plots[p];
      if (plot.crop && !plot.watered && plot.progress < 1) waterPlot(game, b, p);
    }
  }
  for (let b = 0; b < 4; b += 1) {
    for (let p = 0; p < 4; p += 1) {
      const plot = game.beds[b].plots[p];
      if (plot.crop) continue;
      const cropId = pickFrom(rng, PLANT_ORDER);
      game.selectedCrop = cropId;
      if (game.seeds[cropId] > 0) plantSeed(game, b, p);
      else {
        // buy the season's favourite when the pouch runs dry
        const favourite = CROPS[seasonIndex(game)].bonus ?? cropId;
        game.selectedCrop = favourite;
        if (buySeed(game, favourite).ok) plantSeed(game, b, p);
      }
    }
  }
  endDay(game);
}

/** Stage one plot at each growth stage, so the cover shows seed to harvest. */
function stageAllGrowthStages(game) {
  const stages = [
    { bed: 0, plot: 0, crop: 'carrot', progress: 0.0 },
    { bed: 0, plot: 1, crop: 'strawberry', progress: 0.25 },
    { bed: 1, plot: 0, crop: 'tomato', progress: 0.5 },
    { bed: 1, plot: 1, crop: 'sunflower', progress: 0.75 },
    { bed: 2, plot: 0, crop: 'pumpkin', progress: 1.0 },
  ];
  for (const stage of stages) {
    const plot = game.beds[stage.bed].plots[stage.plot];
    plot.crop = stage.crop;
    plot.progress = stage.progress;
    plot.watered = stage.progress < 1;
    plot.wilted = false;
  }
}

export function buildShotState(scene, seed = 1) {
  const game = createGame(seed);
  const rng = mulberry32(seed);
  if (scene === 'start') {
    game.screen = 'title';
    return game;
  }
  if (scene === 'play') {
    game.screen = 'play';
    for (let day = 1; day <= 13; day += 1) playOneDay(game, rng);
    stageAllGrowthStages(game);
    // A stocked seed pouch, so the inventory reads as a real mid-game.
    game.seeds = { carrot: 6, strawberry: 4, tomato: 5, sunflower: 3, pumpkin: 2 };
    // Mid-watering: the gardener's can is tilted and droplets are flying.
    game.tool = 'water';
    game.watering = { bed: 2, plot: 1, t: 0.45 };
    game.beds[2].plots[1].crop = 'tomato';
    game.beds[2].plots[1].progress = 0.6;
    game.beds[2].plots[1].watered = true;
    game.message = 'Summer! Tomatoes sell for 1.5x — water daily!';
    game.messageUntil = performance.now() + 60000;
    game.hoverPlot = { bed: 2, plot: 1 };
    return game;
  }
  // 'end': play a whole year, then show the final score screen.
  game.screen = 'play';
  for (let day = 1; day <= 40; day += 1) playOneDay(game, rng);
  game.screen = 'end';
  return game;
}

export function applyShotToGame(game, scene, seed = 1) {
  const shot = buildShotState(scene, seed);
  Object.assign(game, shot);
  return game;
}
