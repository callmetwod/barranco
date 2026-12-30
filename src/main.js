import { $ } from './util.js';
import { createScene } from './scene.js';
import { buildMine } from './world/mine.js';
import { buildDecor, createDust, createShadow } from './world/decor.js';
import { createDirt } from './world/dirt.js';
import { createHands } from './world/hands.js';
import { createCorpoSeco } from './content/corpo-seco.js';
import { createInput } from './input.js';
import { createGame } from './game.js';
import { createView } from './render.js';
import { showMenu } from './ui.js';
import { TITLE, TAGLINE } from './content/textos.js';

function boot() {
  const stage = createScene($('view'));
  const { veins, gold, exit } = buildMine(stage.scene);
  const hands = createHands(stage.camera);

  const creature = createCorpoSeco();
  creature.root.visible = false;
  stage.scene.add(creature.root, creature.hair);
  buildDecor(stage.scene);

  const game = createGame({ veins, creature, dirt: createDirt(stage.scene) });
  const input = createInput($('view'), {
    onTap: (x, y) => game.tap(x, y, stage.camera, hands.lamp),
    onSwipe: game.turn,
    onToggleLamp: game.toggleLamp,
    onStep: () => game.state && game.step(game.state.face ? -1 : 1),
  });
  const draw = createView(stage, hands, creature, exit, gold);
  const dust = createDust(stage.scene);
  const shadow = createShadow(stage.scene, creature);
  let clock = 0;

  let last = performance.now();
  function loop(now) {
    requestAnimationFrame(loop);
    const dt = Math.min(.05, (now - last) / 1000);
    last = now;
    game.update(dt, input);
    draw(dt, game.state);
    clock += dt;
    creature.hair.visible = creature.root.visible;
    shadow();
    const state = game.state;
    dust.update(clock, state ? state.z : -4, state ? state.face : 0, !state || state.lamp);
    stage.renderer.render(stage.scene, stage.camera);
  }
  showMenu(TITLE, [TAGLINE], game.start);
  requestAnimationFrame(loop);

  // usado pelos testes automáticos
  if (location.search.includes('test')) window.__game = game;
}

try {
  boot();
} catch (error) {
  $('panel').textContent = 'Não foi possível abrir o jogo neste aparelho.';
  throw error;
}
