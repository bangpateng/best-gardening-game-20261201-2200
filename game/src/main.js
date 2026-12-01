// Sunnypatch Garden — entry point: the game loop, the canvas, and the wiring
// between the player's mouse/keyboard and the rules. Nothing else lives here.

import { CANVAS_HEIGHT, CANVAS_WIDTH } from './config.js';
import { handleClick, handleKey, handleMouseMove } from './input.js';
import { render } from './render.js';
import { applyShotToGame } from './shots.js';
import { createGame } from './state.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = CANVAS_WIDTH;
canvas.height = CANVAS_HEIGHT;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') ?? 1) || 1;

let game = createGame(seed);
if (shot === 'start' || shot === 'play' || shot === 'end') {
  applyShotToGame(game, shot, seed);
  // Screenshot mode: draw once, fully settled, and stop the loop.
  game.watering = game.watering ?? null;
  render(ctx, game, performance.now());
  document.title = `Sunnypatch Garden — ${shot}`;
} else {
  canvas.addEventListener('click', (event) => {
    game = handleClick(game, event.clientX, event.clientY, canvas);
  });
  canvas.addEventListener('mousemove', (event) => {
    handleMouseMove(game, event.clientX, event.clientY, canvas);
  });
  window.addEventListener('keydown', (event) => {
    if ([' ', 'ArrowUp', 'ArrowDown'].includes(event.key)) event.preventDefault();
    game = handleKey(game, event.key);
  });

  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    if (game.watering) {
      game.watering.t += dt / 0.7;
      if (game.watering.t >= 1) game.watering = null;
    }
    render(ctx, game, now);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
