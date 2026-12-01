// The rules of Sunnypatch Garden: planting, watering, harvesting, the shop,
// the season calendar and the day-end growth step. Pure functions over the state.

import {
  CROPS, DAYS_PER_YEAR, OFF_SEASON_GROWTH_FACTOR, SEASON_BONUS_MULTIPLIER,
  SEASONS, STAGE_COUNT, WINTER_GROWTH_FACTOR,
} from './config.js';
import { countReady, plotAt, seasonIndex } from './state.js';

export function cropById(id) {
  return CROPS.find((crop) => crop.id === id);
}

export function growthStage(plot) {
  if (!plot.crop) return -1;
  return Math.min(STAGE_COUNT - 1, Math.floor(plot.progress * STAGE_COUNT));
}

export function isReady(plot) {
  return plot.crop !== null && plot.progress >= 1;
}

export function sellPrice(game, cropId) {
  const crop = cropById(cropId);
  const season = SEASONS[seasonIndex(game)];
  const bonus = season.bonus === cropId ? SEASON_BONUS_MULTIPLIER : 1;
  return Math.round(crop.sellPrice * bonus);
}

export function growthFactor(game, cropId) {
  const crop = cropById(cropId);
  const season = seasonIndex(game);
  if (season === 3) return WINTER_GROWTH_FACTOR; // winter slows everything
  if (crop.season !== season) return OFF_SEASON_GROWTH_FACTOR;
  return 1;
}

/** Plant the selected seed in an empty plot. Returns a message for the player. */
export function plantSeed(game, bed, plot) {
  const target = plotAt(game, bed, plot);
  if (target.crop) return { ok: false, message: 'That plot is already planted.' };
  const crop = cropById(game.selectedCrop);
  if (game.seeds[crop.id] <= 0) return { ok: false, message: `No ${crop.name} seeds — buy more below!` };
  game.seeds[crop.id] -= 1;
  target.crop = crop.id;
  target.progress = 0;
  target.watered = false;
  target.wilted = false;
  game.plantedTotal += 1;
  return { ok: true, message: `${crop.name} planted. Water it!` };
}

/** Water a planted plot. Returns a message for the player. */
export function waterPlot(game, bed, plot) {
  const target = plotAt(game, bed, plot);
  if (!target.crop) return { ok: false, message: 'Nothing to water there yet.' };
  if (target.watered) return { ok: false, message: 'Already watered today.' };
  if (isReady(target)) return { ok: false, message: 'It is ready — harvest it!' };
  target.watered = true;
  target.wilted = false;
  game.wateredTotal += 1;
  game.watering = { bed, plot, t: 0 };
  return { ok: true, message: 'Watered! It will grow overnight.' };
}

/** Harvest a ready crop and sell it at once. Returns a message for the player. */
export function harvestPlot(game, bed, plot) {
  const target = plotAt(game, bed, plot);
  if (!target.crop) return { ok: false, message: 'Nothing growing here.' };
  if (!isReady(target)) return { ok: false, message: 'Not ripe yet — keep watering!' };
  const crop = cropById(target.crop);
  const price = sellPrice(game, crop.id);
  game.coins += price;
  game.coinsEarned += price;
  game.harvest[crop.id] += 1;
  game.harvestedTotal += 1;
  if (!game.bestCrop || game.harvest[game.bestCrop] < game.harvest[crop.id]) game.bestCrop = crop.id;
  target.crop = null;
  target.progress = 0;
  target.watered = false;
  target.wilted = false;
  return { ok: true, message: `${crop.name} sold for ${price} coins!` };
}

/** Clear a plot (shovel): removes a crop or a wilted plant. */
export function clearPlot(game, bed, plot) {
  const target = plotAt(game, bed, plot);
  if (!target.crop) return { ok: false, message: 'That plot is already empty.' };
  const crop = cropById(target.crop);
  target.crop = null;
  target.progress = 0;
  target.watered = false;
  target.wilted = false;
  return { ok: true, message: `${crop.name} cleared.` };
}

/** Buy one seed of a crop, if the player can afford it. */
export function buySeed(game, cropId) {
  const crop = cropById(cropId);
  if (game.coins < crop.seedPrice) {
    return { ok: false, message: `Need ${crop.seedPrice} coins for a ${crop.name} seed.` };
  }
  game.coins -= crop.seedPrice;
  game.seeds[cropId] += 1;
  return { ok: true, message: `Bought 1 ${crop.name} seed.` };
}

/**
 * End the day: watered crops grow (faster in their favourite season, slower in
 * winter), unwatered crops wilt and stall. Returns the day summary.
 */
export function endDay(game) {
  let grown = 0;
  let wilted = 0;
  for (const bed of game.beds) {
    for (const plot of bed.plots) {
      if (!plot.crop) continue;
      const crop = cropById(plot.crop);
      if (plot.watered) {
        const before = growthStage(plot);
        plot.progress = Math.min(1, plot.progress + growthFactor(game, plot.crop) / crop.days);
        if (growthStage(plot) > before) grown += 1;
      } else if (!isReady(plot)) {
        plot.wilted = true;
        wilted += 1;
      }
      plot.watered = false;
    }
  }
  const ready = countReady(game);
  const seasonBefore = seasonIndex(game);
  game.day += 1;
  const seasonChanged = game.day <= DAYS_PER_YEAR && seasonIndex(game) !== seasonBefore;
  const summary = { grown, wilted, ready, seasonChanged, day: game.day };
  game.lastSummary = summary;
  return summary;
}

export function applyTool(game, bed, plot) {
  if (game.tool === 'plant') return plantSeed(game, bed, plot);
  if (game.tool === 'water') return waterPlot(game, bed, plot);
  if (game.tool === 'harvest') return harvestPlot(game, bed, plot);
  return clearPlot(game, bed, plot);
}
