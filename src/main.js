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
import { showMenu, popGold } from './ui.js';
import { createChips } from './world/chips.js';
import { TITLE, TAGLINE } from './content/textos.js';

function boot() {
  const stage = createScene($('view'));
  const { veins, gold, exit, candle } = buildMine(stage.scene);
  const hands = createHands(stage.camera);

  const creature = createCorpoSeco();
  creature.root.visible = false;
  stage.scene.add(creature.root);
  buildDecor(stage.scene);

  const chips = createChips(stage.scene);
  const onHit = (vein, grams) => {
    chips.burst(vein.group.position, vein.side);
    popGold(grams, innerWidth / 2, innerHeight * 0.4);
  };
  const game = createGame({ veins, creature, dirt: createDirt(stage.scene), onHit });
  const input = createInput($('view'), {
    onTap: (x, y) => game.tap(x, y, stage.camera, hands.lamp),
    onSwipe: game.turn,
    onToggleLamp: game.toggleLamp,
    onStep: () => game.state && game.step(game.state.face ? -1 : 1),
  });
  const draw = createView(stage, hands, creature, exit, gold, candle, veins);
  const dust = createDust(stage.scene);
  const shadow = createShadow(stage.scene, creature);
  let clock = 0;

  let last = performance.now();
  function loop(now) {
    requestAnimationFrame(loop);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    game.update(dt, input);
    draw(dt, game.state);
    chips.update(dt);
    clock += dt;
    shadow();
    const state = game.state;
    dust.update(clock, !state || state.lamp);
    stage.renderer.render(stage.scene, stage.camera);
  }
  showMenu(TITLE, [TAGLINE], game.start);
  requestAnimationFrame(loop);

  // usado pelos testes automáticos
  if (location.search.includes('test')) Object.assign(window, { __game: game, __camera: stage.camera });
}

try {
  boot();
} catch (error) {
  $('panel').textContent = 'Não foi possível abrir o jogo neste aparelho.';
  throw error;
}
