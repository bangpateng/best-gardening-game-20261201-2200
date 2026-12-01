// Sunnypatch Garden — configuration: crops, seasons, layout and economy.
// One file, one job: every number the rules and the renderer share lives here.

export const CANVAS_WIDTH = 1280;
export const CANVAS_HEIGHT = 720;

export const DAYS_PER_SEASON = 10;
export const SEASONS_PER_YEAR = 4;
export const DAYS_PER_YEAR = DAYS_PER_SEASON * SEASONS_PER_YEAR; // 40

export const SEASONS = [
  { name: 'Spring', icon: '🌸', sky: '#bfe8c9', soil: '#7a5230', leaf: '#4caf50', bonus: 'carrot' },
  { name: 'Summer', icon: '☀️', sky: '#ffe9a8', soil: '#8a5a33', leaf: '#2e9e4f', bonus: 'tomato' },
  { name: 'Autumn', icon: '🍂', sky: '#f7c98b', soil: '#6e4526', leaf: '#e07b39', bonus: 'pumpkin' },
  { name: 'Winter', icon: '❄️', sky: '#d7e6f2', soil: '#5d4037', leaf: '#7fa8c9', bonus: null },
];

// Every crop: days to grow, seed price, sell price, favourite season and draw colour.
export const CROPS = [
  { id: 'carrot',     name: 'Carrot',     days: 2, seedPrice: 3, sellPrice: 8,  season: 0, fruit: '#ff7f2a', leaf: '#3e9e4d' },
  { id: 'strawberry', name: 'Strawberry', days: 3, seedPrice: 5, sellPrice: 15, season: 0, fruit: '#e83e5f', leaf: '#2f8f3e' },
  { id: 'tomato',     name: 'Tomato',     days: 3, seedPrice: 6, sellPrice: 18, season: 1, fruit: '#e23b2e', leaf: '#3a9e4a' },
  { id: 'sunflower',  name: 'Sunflower',  days: 2, seedPrice: 4, sellPrice: 11, season: 1, fruit: '#ffc93c', leaf: '#4a9e57' },
  { id: 'pumpkin',    name: 'Pumpkin',    days: 4, seedPrice: 8, sellPrice: 26, season: 2, fruit: '#f08c1e', leaf: '#2e7d32' },
];

export const GROWTH_STAGE_NAMES = ['Seed', 'Sprout', 'Growing', 'Mature', 'Ready!'];
export const STAGE_COUNT = 5;

export const STARTING_COINS = 30;
export const STARTING_SEEDS = { carrot: 4, strawberry: 2, tomato: 2, sunflower: 2, pumpkin: 1 };
export const SEASON_BONUS_MULTIPLIER = 1.5; // sell price in a crop's favourite season
export const WINTER_GROWTH_FACTOR = 0.5;    // crops grow half as fast in winter
export const OFF_SEASON_GROWTH_FACTOR = 0.75;

export const BED_COUNT = 4;
export const PLOTS_PER_BED = 4; // 2 x 2 plots per bed, 16 plots in all

// Garden geometry (canvas pixels).
export const GARDEN = { x: 36, y: 96, bedWidth: 392, bedHeight: 216, gapX: 24, gapY: 20 };
export const PLOT = { size: 84, gap: 14 };

export const TOOLS = ['plant', 'water', 'harvest', 'shovel'];
export const TOOL_LABELS = { plant: 'Plant', water: 'Water', harvest: 'Harvest', shovel: 'Clear' };
export const TOOL_KEYS = { plant: 'P', water: 'W', harvest: 'H', shovel: 'X' };
