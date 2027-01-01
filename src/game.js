// Regras da partida: andar, cavar, barulho, respiração e o Corpo-seco.
import { rnd } from './util.js';
import {
  SEGMENTS,
  END_WALL_Z,
  BREATH_SECONDS,
  MINE_AIR_SECONDS,
  MINE_AIR_RECOVERY,
  BAD_AIR,
  segmentZ,
  LIGHT_SECONDS,
  SEGMENT_LENGTH,
  RUSH_GRACE,
  RUSH_BOOST,
  FIRST_VISIT,
  CALM_AFTER_VISIT,
  NOISE_LIMIT,
  VEINS_PER_RUN,
  VEIN_HITS,
  GOLD_PER_HIT,
  DEPTH_VALUE,
  GLINT_RANGE,
  REMEDY_SECONDS,
  REMEDY_AIR,
  PUMP_AIR,
} from './config.js';
import { CENAS_MORTE } from './content/cena-morte.js';
import { startDescent, endDescent, gear } from './debt.js';
import { initAudio, loadSounds } from './audio.js';
import { sfx, FILES } from './content/sons.js';
import { SAY, NEAR, DEATH, ENDING, LEDGER, SHOP } from './content/textos.js';
import { say, updateHud, hideMenu, showEnd, showCaught, showItems, clearHud, bestGold, flashScare } from './ui.js';
import { bag, levels, useItem, wallet } from './wallet.js';

const smooth = k => k * k * (3 - 2 * k);
const STRIDE = SEGMENT_LENGTH / 3; // três passos por trecho
const SINK_SECONDS = 2.4; // quanto ele leva para sumir na parede

export function createGame({ veins, creature, dirt, onHit, onDone }) {
  let state = null,
    ambience = null;
  const taught = new Set(); // cada dica aparece uma vez por visita ao jogo
  const teach = key => {
    if (!taught.has(key)) {
      taught.add(key);
      say(SAY[key], 5);
    }
  };
  const projected = new THREE.Vector3();
  let deaths = Math.floor(Math.random() * CENAS_MORTE.length); // as cenas se revezam

  function start() {
    initAudio();
    loadSounds(FILES);
    const owe = startDescent();
    state = {
      owe: { due: Math.max(0, owe.due - wallet()) }, // o que ainda falta, já contando o bolso
      gear: gear(owe),
      levels: levels(),
      calmCough: 0,
      slipped: false,
      on: true,
      segment: 0,
      z: 0,
      face: 0,
      lamp: true,
      lighting: 0,
      gold: 0,
      noise: 0,
      walk: null,
      heading: 0, // 1 entrando, -1 saindo, 0 parado
      pace: 0, // passadas dadas: o som e o balanço saem daqui
      swing: 0,
      enemy: null,
      calm: FIRST_VISIT,
      visits: 0,
      air: 1,
      holding: false,
      gasped: false,
      exposed: 0,
      time: 0,
      dying: 0,
      held: 0,
      seenBack: false,
      cause: '',
      mineAir: 1,
      cough: 0,
      coughing: 0,
      warned: false,
      felt: false,
      focus: 0,
      vein: null,
      shake: 0,
    };
    hideGold();
    creature.root.visible = false;
    dirt.reset();
    hideMenu();
    say(SAY.start, 5);
    refreshItems();
  }

  function refreshItems() {
    const names = { remedio: SHOP.items.remedio.name, bombinha: SHOP.items.bombinha.name };
    showItems(bag(), names, use);
  }

  function use(id) {
    if (!state || !state.on || !useItem(id)) return;
    if (id === 'remedio') {
      state.calmCough = REMEDY_SECONDS;
      state.coughing = 0;
      state.mineAir = Math.min(1, state.mineAir + REMEDY_AIR);
      say(SAY.remedy);
    } else {
      state.mineAir = Math.min(1, state.mineAir + PUMP_AIR);
      state.air = 1;
      sfx.breathe();
      say(SAY.pump);
    }
    // o ar voltou: os avisos podem aparecer de novo mais tarde
    if (state.mineAir >= BAD_AIR) state.warned = state.felt = false;
    refreshItems();
  }

  const swell = vein => vein.group.scale.setScalar((0.7 + vein.hits * 0.12) * (vein.size || 1));

  // cada descida sorteia onde há ouro, e quanto
  function hideGold() {
    const whole = ([min, max]) => min + Math.floor(Math.random() * (max - min + 1));
    // veio fundo sai mais no sorteio
    const weight = veins.map((v, i) => Math.random() + i * 0.1);
    const order = veins.map((v, i) => i).sort((a, b) => weight[b] - weight[a]);
    const chosen = order.slice(0, whole(VEINS_PER_RUN));
    veins.forEach((vein, i) => {
      vein.hits = chosen.includes(i) ? whole(VEIN_HITS) : 0;
      vein.grams = () => Math.round(whole(GOLD_PER_HIT) * DEPTH_VALUE[i]);
      vein.size = 1 + i * 0.09; // e o veio do fundo é visivelmente maior
      vein.group.visible = vein.hits > 0;
      swell(vein);
    });
  }

  const glintsFrom = (vein, z) => {
    const ahead = z - vein.group.position.z;
    return ahead > GLINT_RANGE[0] && ahead < GLINT_RANGE[1];
  };

  function hush() {
    if (!state) return;
    for (const name of ['breath', 'heart']) {
      if (state[name]) {
        state[name].stop();
        state[name] = null;
      }
    }
  }

  // fecha a conta da descida e devolve o recado anotado no caderno
  function settle(gold) {
    const account = endDescent(gold);
    return LEDGER[account.result](account);
  }

  function end(title, lines, note) {
    hush();
    showEnd(title, lines, onDone, note);
  }

  function spawnEnemy() {
    state.visits++;
    state.focus = 0;
    state.enemy = { z: state.z + 8, mode: 'come', time: 0, seen: 0, rush: 0, nextSound: 0, side: Math.random() < 0.5 ? -1 : 1 };
    // posiciona antes de mostrar, para ele não piscar onde estava da última vez
    creature.root.position.set(state.enemy.side * 0.55, 0, state.enemy.z);
    creature.root.rotation.y = Math.PI;
    creature.root.visible = true;
    creature.animate.reset();
    const lines = NEAR.corpoSeco;
    say(state.face ? SAY.watched : lines[Math.floor(Math.random() * lines.length)]);
    halt(); // ouviu alguma coisa: o garimpeiro trava. Seguir é decisão de quem joga
    state.teachIn = state.visits === 1 ? 0.6 : 0;
  }

  function die(cause) {
    if (!state.on) return;
    Object.assign(state, { on: false, dying: 1.3, lamp: true, lighting: 0, cause });
    creature.root.visible = true;
    creature.animate.reset();
    hush();
    clearHud();
    sfx.scream();
    flashScare();
    if (navigator.vibrate)
      try {
        navigator.vibrate([80, 40, 200]);
      } catch (e) {
        /* sem vibração */
      }
    const gold = state.gold;
    const { title, line } = ENDING.caught(gold);
    const note = settle(0); // a conta fecha já: fechar a página no susto não escapa
    const current = state;
    setTimeout(() => {
      if (current !== state) return;
      hush();
      state.death = CENAS_MORTE[deaths++ % CENAS_MORTE.length];
      showCaught(title, cause, line, onDone, note);
    }, 1400);
  }

  // Quanto mais fundo e mais tempo, pior o ar. Não há barra: a chama e a tosse avisam.
  function updateMineAir(dt) {
    state.coughing = Math.max(0, state.coughing - dt);
    if (state.segment === 0) {
      state.mineAir = Math.min(1, state.mineAir + dt / MINE_AIR_RECOVERY);
      return;
    }
    state.mineAir = Math.max(0, state.mineAir - (dt * (0.4 + 0.2 * state.segment)) / MINE_AIR_SECONDS);
    if (state.mineAir <= 0) {
      faint();
      return;
    }
    if (state.mineAir >= BAD_AIR) return;
    if (state.lamp && !state.warned) {
      state.warned = true;
      say(SAY.badAir, 4);
    } else if (!state.lamp && !state.warned && !state.felt) {
      state.felt = true;
      say(SAY.badAirDark, 4);
    }
    state.calmCough = Math.max(0, state.calmCough - dt);
    state.cough -= dt;
    if (state.cough > 0 || state.holding || state.calmCough > 0) return; // prendendo o ar, ele segura a tosse
    state.cough = 2.5 + state.mineAir * 12 + rnd(0, 1.5);
    state.coughing = 0.5;
    state.noise += 7;
    sfx.cough(state.mineAir < 0.25);
  }

  function faint() {
    state.on = false;
    const { title, lines } = ENDING.fainted(state.gold);
    end(title, lines, settle(0));
  }

  // um toque põe o garimpeiro a andar; ele segue trecho a trecho até alguém mandar parar
  function walk() {
    if (!state || !state.on) return;
    if (state.heading) {
      halt();
      return;
    }
    if (!state.lamp) {
      say(SAY.blind); // no breu ninguém anda
      return;
    }
    state.heading = state.face ? -1 : 1;
    step();
  }

  // para onde estiver, mesmo no meio do trecho
  function halt() {
    state.heading = 0;
    if (!state.walk) return;
    state.walk = null;
    state.segment = Math.round(-state.z / SEGMENT_LENGTH);
  }

  function step() {
    const at = -state.z / SEGMENT_LENGTH;
    const next = state.heading > 0 ? Math.floor(at + 0.01) + 1 : Math.ceil(at - 0.01) - 1;
    if (next < 0) {
      state.on = false;
      bestGold(state.gold); // só conta o ouro que saiu da mina
      const { title, lines } = ENDING.escaped(state.gold);
      end(title, lines, settle(state.gold));
      return;
    }
    if (next > SEGMENTS) {
      state.heading = 0;
      say(SAY.collapsed);
      return;
    }
    const full = 1.3 * (1 + Math.min(1, state.gold / 90)); // ouro pesa
    state.focus = 0;
    state.walk = { from: state.z, to: segmentZ(next), time: 0, duration: full * Math.abs(next - at) };
    state.segment = next;
  }

  function updateWalk(dt) {
    const walk = state.walk;
    if (!walk) return;
    walk.time += dt;
    const k = Math.min(1, walk.time / walk.duration);
    const before = state.z;
    state.z = walk.from + (walk.to - walk.from) * k;
    // cada passada faz som e barulho, no instante em que o pé bate (ver render.js)
    const pace = state.pace + Math.abs(state.z - before) / STRIDE;
    if (Math.floor(pace + 1e-6) > Math.floor(state.pace + 1e-6)) {
      sfx.step(0);
      state.noise += 2.7 + state.gold * 0.04;
    }
    state.pace = pace;
    if (k < 1) return;
    state.walk = null;
    // chegando num veio, com luz para ver, ele para sozinho
    const vein = veins[state.segment - 1];
    if (state.heading > 0 && state.lamp && vein && vein.hits > 0) state.heading = 0;
    else if (state.heading) step();
  }

  function dig(vein) {
    if (state.swing > 0) return;
    if (!state.lamp) {
      say(SAY.tooDark);
      return;
    } // sem luz não se minera
    state.swing = 0.45;
    state.focus = 1.5; // chega perto do veio para cavar
    state.vein = vein;
    const current = state;
    setTimeout(() => {
      if (current !== state || !state.on) return;
      sfx.pick();
      // sem a picareta boa, um golpe resvala antes de cada um que pega: o dobro de barulho
      if (state.gear.rustyPick) {
        state.slipped = !state.slipped;
        if (state.slipped) {
          state.noise += 26;
          state.shake = 0.1;
          say(SAY.rusty);
          return;
        }
      }
      // a picareta 2 arranca o que eram duas batidas, com um barulho só
      const blows = state.levels.picareta === 2 && !state.gear.rustyPick ? Math.min(2, vein.hits) : 1;
      let grams = 0;
      for (let i = 0; i < blows; i++) {
        vein.hits--;
        grams += vein.grams();
      }
      if (state.gold < state.owe.due && state.gold + grams >= state.owe.due) state.enough = true;
      state.gold += grams;
      state.shake = 0.18;
      say('');
      onHit(vein, grams);
      if (navigator.vibrate)
        try {
          navigator.vibrate(25);
        } catch (e) {
          /* sem vibração */
        }
      state.noise += 26;
      swell(vein);
      if (vein.hits <= 0) {
        vein.group.visible = false;
        say(SAY.veinEmpty);
      }
      if (state.enough) {
        state.enough = false;
        say(SAY.enough, 5);
      }
    }, 150);
  }

  // Onde um objeto aparece na tela.
  function onScreen(object, camera) {
    object.getWorldPosition(projected).project(camera);
    return [((projected.x + 1) / 2) * innerWidth, ((1 - projected.y) / 2) * innerHeight];
  }

  function tap(x, y, camera, lamp) {
    if (!state || !state.on) return;
    // o lampião vale mesmo andando, e mesmo apagado (no breu, é o mesmo canto da tela)
    const [lx, ly] = onScreen(lamp, camera);
    if (Math.abs(x - lx) < innerHeight * 0.09 && Math.abs(y - ly) < innerHeight * 0.17) {
      toggleLamp();
      return;
    }
    if (state.heading) {
      halt();
      return;
    }
    const vein = veins[state.segment - 1];
    if (vein && vein.hits > 0 && state.face === 0) {
      projected.copy(vein.group.position).project(camera);
      const sx = Math.max(30, Math.min(innerWidth - 30, ((projected.x + 1) / 2) * innerWidth));
      const sy = ((1 - projected.y) / 2) * innerHeight;
      if (projected.z < 1 && Math.hypot(x - sx, y - sy) < 85) {
        dig(vein);
        return;
      }
    }
    walk();
  }

  function turn() {
    if (!state || !state.on) return;
    halt();
    state.face ^= 1;
    state.focus = 0;
    sfx.turn();
    if (state.face && state.segment > 0 && !state.seenBack) {
      state.seenBack = true;
      say(SAY.wayOut);
    }
  }

  function toggleLamp() {
    if (!state || !state.on || state.lighting) return;
    initAudio();
    state.focus = 0;
    if (state.lamp) {
      state.lamp = false;
      halt();
      say('');
      if (state.enemy) say(SAY.holdStill);
    } else {
      state.lighting = LIGHT_SECONDS; // a luz só volta quando o gesto termina
      sfx.lighter(LIGHT_SECONDS);
    }
  }

  function updateLighting(dt) {
    if (!state.lighting) return;
    state.lighting = Math.max(0, state.lighting - dt);
    if (!state.lighting) state.lamp = true;
  }

  function updateBreath(dt, input) {
    const holding = input.holding();
    if (!holding && state.holding && state.held > 1.5) sfx.breathe(); // soltou o ar
    state.holding = holding;
    if (!holding) {
      state.held = 0;
      state.air = Math.min(1, state.air + dt / 4);
      return;
    }
    if (state.heading) halt(); // prender o ar é ficar parado
    state.held += dt;
    state.air -= dt / (BREATH_SECONDS * (0.6 + 0.4 * state.mineAir));
    if (state.air <= 0) {
      state.air = 0;
      state.holding = false;
      state.gasped = true;
      input.cancelHold();
      sfx.breathe(1);
      say(SAY.gasp);
    }
  }

  // O Corpo-seco vem de trás, ronda ao seu lado e segue para o fundo.
  function updateEnemy(dt) {
    const enemy = state.enemy;
    enemy.time += dt;
    enemy.nextSound -= dt;
    const distance = Math.abs(enemy.z - state.z);
    const pan = (state.face ? -1 : 1) * enemy.side * 0.6;
    if (enemy.nextSound <= 0) {
      enemy.nextSound = enemy.rush ? 0.42 : Math.max(1.15, distance * 0.16);
      sfx.creatureSteps(Math.max(0.04, 0.34 - distance * 0.028) * (1 + enemy.rush * 0.6), pan);
    }
    // o coração do garimpeiro cresce e acelera com o bicho por perto
    state.heart = state.heart || sfx.heartbeat();
    const fear = Math.max(0, Math.min(1, (7 - distance) / 5.5));
    if (state.heart) state.heart.set(fear * 0.9, 0, 1 + fear * 0.5);
    // a respiração cresce quando ele chega perto e some quando se afasta
    state.breath = state.breath || sfx.undeadBreath();
    if (state.breath) state.breath.set(Math.max(0, Math.min(1, (3.6 - distance) / 2.4)) * 0.8, pan);
    if (state.teachIn) {
      state.teachIn = Math.max(0, state.teachIn - dt);
      if (!state.teachIn && state.lamp) teach('teachLamp');
    }
    // anda aos trancos, como quem arrasta o próprio peso
    const lurch = 0.45 + 1.2 * Math.max(0, Math.sin(enemy.time * 3));
    if (enemy.mode === 'come') {
      // a luz chama: acesa, depois de um respiro, ele dispara; apagada, volta a se arrastar
      enemy.seen = state.lamp ? enemy.seen + dt : 0;
      const charging = enemy.seen > RUSH_GRACE;
      if (charging && !enemy.rush) say(SAY.rush);
      enemy.rush = charging ? Math.min(1, enemy.rush + dt / 0.4) : 0;
      enemy.z -= dt * (state.walk && !charging ? 0.35 : 0.7) * (lurch + (1 - lurch) * enemy.rush) * (1 + RUSH_BOOST * enemy.rush);
      if (enemy.z - state.z < 1.4) {
        Object.assign(enemy, { mode: 'here', time: 0 });
        state.exposed = 0;
        state.gasped = false;
      }
    } else if (enemy.mode === 'here') {
      enemy.z = state.z + 1.2 - enemy.time * 0.5; // passa por você e para à frente, olhando
      let cause = null;
      if (state.lamp) cause = DEATH.lamp;
      else if (!state.holding) cause = DEATH.breath;
      if (state.walk) cause = DEATH.steps;
      if (state.gasped) {
        die(DEATH.gasp);
        return;
      }
      if (cause) {
        state.exposed += dt * (state.lamp ? 1.3 : 1);
        if (state.exposed > 1.5) {
          die(cause);
          return;
        }
      }
      if (enemy.time > 6) {
        Object.assign(enemy, { mode: 'go', time: 0 });
        say(SAY.enemyGone);
      }
    } else if (enemy.mode === 'go') {
      enemy.z -= dt * 0.9 * lurch;
      if (enemy.z <= END_WALL_Z + 0.9) {
        // deu na parede: entra na terra
        Object.assign(enemy, { mode: 'sink', time: 0, z: END_WALL_Z + 0.9 });
        sfx.intoEarth();
      } else if ((enemy.time > 3.5 && enemy.z - END_WALL_Z > 2.5) || (Math.abs(enemy.z - state.z) < 1.5 && enemy.time > 1.5)) {
        Object.assign(enemy, { mode: 'sink', time: 0, wall: true });
        sfx.intoEarth();
      }
    } else if (enemy.wall) {
      // pela parede do lado
      dirt.spill(dt, enemy.side * 1.3, enemy.z, enemy.side);
      if (enemy.time > SINK_SECONDS) {
        leave();
        return;
      }
    } else {
      enemy.z = END_WALL_Z + 0.9 - enemy.time * 0.55;
      dirt.spill(dt, enemy.side * 0.55, END_WALL_Z + 0.25);
      if (enemy.time > SINK_SECONDS) {
        leave();
        return;
      }
    }
    const sunk = enemy.mode === 'sink' ? enemy.time / SINK_SECONDS : 0;
    // só vira para o garimpeiro se a luz estiver acesa; no escuro, segue em frente
    const ahead = enemy.z < state.z;
    let facing = ahead && state.lamp && enemy.mode !== 'sink' && enemy.mode !== 'go' ? 0 : Math.PI;
    if (enemy.wall) facing = enemy.side > 0 ? Math.PI / 2 : Math.PI * 1.5; // de cara para a parede
    const into = enemy.wall ? smooth(sunk) * 1.7 : 0;
    // ao cruzar com o garimpeiro, abre passagem para não atravessar a câmera
    const passing = enemy.mode === 'sink' ? 0 : Math.max(0, 1 - Math.abs(enemy.z - state.z) / 1.8);
    creature.root.position.set(
      enemy.side * (0.55 + into + 0.45 * smooth(Math.min(1, passing * 1.6))),
      -sunk * sunk * (enemy.wall ? 0.5 : 1.1),
      enemy.z,
    );
    creature.root.rotation.y += (facing - creature.root.rotation.y) * Math.min(1, dt * 1.8);
    // quanto a cabeça precisa virar para encarar quem está na frente dele
    const toward = Math.atan2(-creature.root.position.x, state.z - enemy.z) - creature.root.rotation.y;
    const angle = Math.atan2(Math.sin(toward), Math.cos(toward));
    const watch = state.lamp && Math.abs(angle) < 0.8;
    creature.animate(dt, { mode: enemy.mode, rush: enemy.mode === 'come' ? enemy.rush : 0, watch, look: angle });
  }

  function leave() {
    state.enemy = null;
    hush();
    creature.root.visible = false;
    state.noise = 0;
    state.calm = rnd(...CALM_AFTER_VISIT);
  }

  function update(dt, input) {
    dirt.update(dt);
    if (!state || !state.on) return;
    state.time += dt;
    updateBreath(dt, input);
    updateLighting(dt);
    updateMineAir(dt);
    if (!state.on) return;
    updateWalk(dt);
    if (!state.on) return;
    state.swing = Math.max(0, state.swing - dt);
    state.focus = Math.max(0, state.focus - dt);
    state.shake = Math.max(0, state.shake - dt);
    const vein = veins[state.segment - 1];
    if (!state.walk && !state.enemy && state.lamp) {
      if (vein && vein.hits > 0 && !state.face) teach('teachDig');
      else if (state.gold > 0 && !state.face) teach('teachBack');
      else if (state.segment > 0 && !state.face && veins.some(v => v.hits > 0 && glintsFrom(v, state.z))) teach('glint');
    }
    ambience = ambience || sfx.ambience();
    if (ambience) ambience.set(0.09);

    if (state.enemy) updateEnemy(dt);
    else {
      state.noise = Math.max(0, state.noise - dt * 0.8);
      if (state.segment > 0) {
        state.calm -= dt;
        const limit = NOISE_LIMIT[Math.min(state.visits, NOISE_LIMIT.length - 1)];
        if (state.noise > limit || state.calm <= 0) spawnEnemy();
      }
    }
    if (state.on) updateHud(dt, state);
  }

  return {
    veins,
    start,
    update,
    tap,
    turn,
    toggleLamp,
    walk,
    use,
    spawnEnemy,
    die,
    get state() {
      return state;
    },
  };
}
