import { createScene } from './scene.js';
import { buildMine } from './world/mine.js';
import { buildDecor, createDust, createShadow } from './world/decor.js';
import { createDirt } from './world/dirt.js';
import { createHands } from './world/hands.js';
import { createCorpoSeco } from './content/corpo-seco.js';
import { createInput } from './input.js';
import { ajustarTela } from './tela.js';
import { createGame } from './game.js';
import { createView } from './render.js';
import { popGold, hideMenu, showDemoEnd } from './ui.js';
import { DEMO_END } from './content/textos.js';
import { createChips } from './world/chips.js';
import { createInicio } from './content/cena-inicio.js';
import { createLoja } from './content/cena-loja.js';
import { createAbertura } from './content/cena-abertura.js';
import { load, store } from './save.js';
import { account, pending, charge, collect, demoDone } from './debt.js';
import { createCobranca } from './content/cena-cobranca.js';
import { wallet, levels, bag, owned, buy } from './wallet.js';
import { $ } from './util.js';
import { passar } from './transicao.js';
import { initAudio, loadSounds, freeze } from './audio.js';
import { createAjustes } from './ajustes.js';
import { CENA, clima } from './content/sons.js';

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
  let inMine = false,
    loja = null;
  const game = createGame({
    veins,
    creature,
    dirt: createDirt(stage.scene),
    onHit,
    onDone: () => {
      const leave = () => {
        inMine = false;
        hideMenu();
        $('gold').style.display = 'none';
      };
      // fim do prazo: antes de voltar pra casa, o seco cobra
      if (pending())
        return passar($('panel'), () => {
          leave();
          cobrar();
        });
      leave();
      inicio.show();
    },
  });
  const inicio = createInicio($('inicio'), {
    wallet,
    account,
    levels,
    bag,
    settings: () => ajustes.open('home'),
    charge: () =>
      passar($('inicio'), () => {
        inicio.hide();
        cobrar();
      }),
    enter: () => {
      inicio.hide();
      inMine = true;
      game.start();
    },
    // a loja só é montada quando alguém vai até lá
    shop: placa =>
      passar(
        $('inicio'),
        () => {
          inicio.hide();
          loja ||= createLoja($('loja'), {
            wallet,
            levels,
            bag,
            owned,
            buy,
            leave: () =>
              passar($('loja'), () => {
                loja.hide();
                inicio.show();
              }),
          });
          loja.show();
        },
        placa,
      ),
  });
  const playing = () => inMine && !!game.state?.on;
  ajustarTela();
  let paused = false;
  const ajustes = createAjustes($('ajustes'), {
    replay: () =>
      passar($('inicio'), () => {
        ajustes.close();
        inicio.hide();
        abrir();
      }),
    closed: () => {
      paused = false;
      freeze(false);
    },
  });
  function pause() {
    if (paused || !playing()) return;
    paused = true;
    freeze(true);
    ajustes.open('mine');
  }
  $('pausa').onclick = pause;
  // deitou o celular no meio da descida: a mina espera
  matchMedia('(orientation: landscape) and (max-height: 520px) and (pointer: coarse)').addEventListener(
    'change',
    e => e.matches && pause(),
  );
  document.addEventListener('visibilitychange', () => document.hidden && pause());
  addEventListener('keydown', e => {
    if (e.key !== 'p' && e.key !== 'Escape') return;
    if (paused) ajustes.close();
    else pause();
  });

  let abertura = null;
  function abrir() {
    abertura ||= createAbertura($('abertura'), {
      done: () => {
        store({ opening: true });
        passar($('abertura'), () => {
          abertura.hide();
          inicio.show();
        });
      },
    });
    abertura.show();
  }
  function casa() {
    inicio.show();
    if (demoDone() && !load().demoEnd) showDemoEnd(DEMO_END);
  }
  let cobranca = null;
  function cobrar() {
    cobranca ||= createCobranca($('cobranca'), {
      charge,
      collect,
      account,
      levels,
      leave: () =>
        passar($('cobranca'), () => {
          cobranca.hide();
          casa();
        }),
    });
    cobranca.show();
  }
  const input = createInput($('view'), {
    onTap: (x, y) => game.tap(x, y, stage.camera, hands.lamp),
    onSwipe: game.turn,
    onToggleLamp: game.toggleLamp,
    onStep: game.walk,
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
    clima(!inMine);
    $('pausa').hidden = !playing() || paused;
    // na tela inicial e na loja a mina nem é desenhada; na pausa, tudo para
    if (!inMine || paused) return;
    game.update(dt, input);
    draw(dt, game.state);
    chips.update(dt);
    clock += dt;
    shadow();
    const state = game.state;
    dust.update(clock, !state || state.lamp);
    stage.renderer.render(stage.scene, stage.camera);
  }
  // o navegador só libera som depois de um toque
  const unlock = () => {
    initAudio();
    loadSounds(CENA);
  };
  // no iPhone quem libera é o clique, no Android o toque já basta
  for (const type of ['pointerdown', 'click']) document.addEventListener(type, unlock, true);
  // recarregou a página com a cobrança em aberto: ele continua esperando
  if (pending()) cobrar();
  // na primeira vez, a história antes da mina
  else if (!load().opening) abrir();
  else casa();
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
