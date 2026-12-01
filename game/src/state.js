// Game state for Sunnypatch Garden: the one object the rules mutate and the
// renderer draws. No DOM, no storage — a fresh state is a fresh garden.

import {
  BED_COUNT, CROPS, DAYS_PER_SEASON, PLOTS_PER_BED,
  STARTING_COINS, STARTING_SEEDS,
} from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_SUMMARY = 'summary';
export const SCREEN_END = 'end';

export function emptyPlot() {
  return { crop: null, progress: 0, watered: false, wilted: false };
}

export function createGame(seed = 1) {
  const beds = [];
  for (let b = 0; b < BED_COUNT; b += 1) {
    const plots = [];
    for (let p = 0; p < PLOTS_PER_BED; p += 1) plots.push(emptyPlot());
    beds.push({ plots });
  }
  const seeds = {};
  const harvest = {};
  for (const crop of CROPS) {
    seeds[crop.id] = STARTING_SEEDS[crop.id] ?? 0;
    harvest[crop.id] = 0;
  }
  return {
    seed,
    screen: SCREEN_TITLE,
    day: 1, // 1..40 across the year
    coins: STARTING_COINS,
    coinsEarned: 0,
    harvestedTotal: 0,
    plantedTotal: 0,
    wateredTotal: 0,
    beds,
    seeds,
    harvest,
    selectedCrop: 'carrot',
    tool: 'plant',
    hoverPlot: null, // { bed, plot } under the mouse, or null
    watering: null,  // { bed, plot, t } while droplets fly
    message: '',
    messageUntil: 0,
    lastSummary: null, // { grown, harvested, earned, seasonChanged } for the day-end card
    muted: false,
    bestCrop: null,
  };
}

export function seasonIndex(game) {
  return Math.floor((game.day - 1) / DAYS_PER_SEASON) % 4;
}

export function dayInSeason(game) {
  return ((game.day - 1) % DAYS_PER_SEASON) + 1;
}

export function seasonProgress(game) {
  return dayInSeason(game) / DAYS_PER_SEASON;
}

export function isYearOver(game) {
  return game.day > 40;
}

export function plotAt(game, bed, plot) {
  return game.beds[bed].plots[plot];
}

export function countPlanted(game) {
  let n = 0;
  for (const bed of game.beds) for (const plot of bed.plots) if (plot.crop) n += 1;
  return n;
}

export function countReady(game) {
  let n = 0;
  for (const bed of game.beds) {
    for (const plot of bed.plots) {
      if (plot.crop && plot.progress >= 1) n += 1;
    }
  }
  return n;
}
