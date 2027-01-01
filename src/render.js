// Traduz o estado da partida em câmera, luz e mãos.
import { rnd } from './util.js';
import { createCenaMorte } from './content/cena-morte.js';
import { SEGMENT_LENGTH, BAD_AIR, GLINT_RANGE, GOOD_LAMP } from './config.js';

const ease = k => k * k * (3 - 2 * k);
// golpe em três tempos: levanta a ferramenta, desce de uma vez e volta devagar
function swingPose(left) {
  if (left <= 0) return { raise: 0, strike: 0 };
  const k = 1 - left / 0.45;
  if (k < 0.28) return { raise: ease(k / 0.28), strike: 0 };
  if (k < 0.46) {
    const hit = (k - 0.28) / 0.18;
    return { raise: 1 - hit, strike: hit * hit };
  }
  return { raise: 0, strike: 1 - ease((k - 0.46) / 0.54) };
}

export function createView(stage, hands, creature, exit, gold, candle, veins) {
  const { camera, ambient, lantern } = stage;
  const death = createCenaMorte(stage, creature);
  const home = new THREE.Vector3(); // onde a mão da picareta descansa
  let yaw = 0,
    time = 0,
    lowered = 0,
    stride = 0,
    focus = 0;
  const daylight = exit.material.color.clone();
  const goldShine = gold.emissive.clone();

  // a luz de fora só se vê de perto; no fundo da mina é breu dos dois lados
  function fadeExit(z) {
    const near = Math.max(0, Math.min(1, 1 + z / SEGMENT_LENGTH));
    exit.visible = near > 0;
    exit.material.color.copy(daylight).multiplyScalar(near);
  }
  // pisca de vez em quando; entre uma piscada e outra fica só uma brasa
  function glints(z, lit) {
    veins.forEach((vein, i) => {
      const ahead = z - vein.group.position.z;
      vein.glint.visible = lit && vein.hits > 0 && ahead > GLINT_RANGE[0] && ahead < GLINT_RANGE[1];
      if (!vein.glint.visible) return;
      const flash = Math.pow(Math.max(0, Math.sin(time * 2.2 + i * 1.9)), 10);
      vein.glint.material.opacity = (0.55 + 0.45 * flash) * Math.min(1, (GLINT_RANGE[1] - ahead) / 3 + 0.3);
      vein.glint.scale.setScalar(ahead * (0.03 + 0.05 * flash) * (vein.size || 1));
    });
  }
  const goodLight = new THREE.Color(0xffa850),
    badLight = new THREE.Color(0x5874c8);

  return function draw(dt, state) {
    time += dt;
    fadeExit(state ? state.z : -SEGMENT_LENGTH);
    if (!state) {
      // fundo do menu
      camera.position.set(0, 1.45, -SEGMENT_LENGTH);
      camera.rotation.set(-0.08, 0, 0);
      lantern.position.set(-0.35, 1.3, -SEGMENT_LENGTH - 0.6);
      death.hide();
      return;
    }
    if (state.death) {
      exit.visible = false;
      veins.forEach(vein => (vein.glint.visible = false));
      death.draw(dt, state);
      return;
    }
    death.hide();
    yaw += (state.face * Math.PI - yaw) * Math.min(1, dt * 9);
    // o pé bate quando a passada fecha: a cabeça está no ponto mais baixo nesse instante
    const gait = state.pace * Math.PI;
    // `stride` entra e sai aos poucos: parar não dá tranco na câmera
    const bob = (Math.abs(Math.sin(gait)) - 0.6) * 0.07 * stride + Math.sin(time * 1.7) * (state.holding ? 0 : 0.008) * (1 - stride);
    const jolt = Math.sin(state.coughing * 25) * state.coughing * 0.08; // tosse
    camera.position.set(Math.sin(gait) * 0.03 * stride, 1.45 + bob - Math.abs(jolt), state.z);
    camera.rotation.set(-0.08 - jolt, yaw, 0);
    // cavando, o garimpeiro dá um passo até o veio e olha para ele
    focus += ((state.focus > 0 ? 1 : 0) - focus) * Math.min(1, dt * 7);
    if (state.vein && focus > 0.001) {
      const at = state.vein.group.position,
        k = focus * focus * (3 - 2 * focus);
      const x = at.x * 0.3,
        z = state.z + (at.z + 1.25 - state.z) * k;
      camera.position.x += x * k;
      camera.position.z = z;
      // mira um pouco abaixo e ao lado, para o veio aparecer acima das mãos
      camera.rotation.y += (Math.atan2(-(at.x - x), -(at.z - z)) + 0.02) * k;
      camera.rotation.x -= 0.24 * k;
    }
    if (state.shake > 0) {
      camera.position.x += rnd(-1, 1) * state.shake * 0.07;
      camera.position.y += rnd(-1, 1) * state.shake * 0.07;
    }

    // o bicho disparando: a chama falha, é o aviso para apagar
    const panic = state.enemy?.rush && Math.sin(time * 37) * Math.sin(time * 23) > 0 ? 1 - 0.65 * state.enemy.rush : 1;
    const flicker =
      1 + Math.sin(time * 13) * 0.06 + Math.sin(time * 29) * 0.05 - Math.max(0, Math.sin(time * 0.9) * Math.sin(time * 2.7) - 0.7) * 1.1; // chama nervosa
    const quality = Math.min(1, state.mineAir / BAD_AIR); // 1 = ar bom, 0 = nada
    const gutter = 1 - (1 - quality) * Math.max(0, Math.sin(time * 7) * Math.sin(time * 2.3)) * 0.5;
    const lit = state.lamp || state.dying > 0;
    const { power, dark } = hands.update(dt, {
      lit,
      lighting: state.lighting,
      quality,
      flicker: gutter * flicker * panic,
      time,
      rusty: state.gear.rustyPick,
      good: state.levels,
    });

    // lampião apagado = breu total: só sobram os olhos
    ambient.intensity = dark ? 0 : 0.05 * Math.min(1, power + 0.2);
    hands.pickaxe.visible = !dark && state.dying <= 0 && !state.lighting; // no susto, só ele
    hands.lamp.visible = !dark && state.dying <= 0;
    candle.visible = !dark;
    glints(camera.position.z, !dark && state.lamp);
    if (dark) {
      exit.visible = false;
      gold.emissive.setHex(0);
    } else gold.emissive.copy(goldShine).multiplyScalar(1 + Math.pow(Math.max(0, Math.sin(time * 2.6)), 12) * 1.3); // o brilho pisca: chama o olho

    const glass = state.gear.weakLamp ? 0.65 : 1; // sem o vidro, a luz alcança menos
    // o lampião 2 treme menos e vai mais longe (sem o vidro, ele também sofre)
    const better = state.levels.lampiao === 2 ? GOOD_LAMP : 1;
    const steady = better > 1 ? 0.4 + 0.6 * flicker : flicker;
    lantern.intensity = 2.1 * steady * panic * gutter * (0.4 + 0.6 * quality) * power * (0.4 + 0.6 * glass);
    lantern.distance = 8 * (0.55 + 0.45 * quality) * glass * better;
    lantern.color.copy(badLight).lerp(goodLight, quality);
    lantern.position.set(state.face ? 0.35 : -0.35, 1.3, camera.position.z + (state.face ? 0.6 : -0.6));

    // passos: a mão desenha um oito, no mesmo compasso da câmera (entra e sai aos poucos)
    stride += ((state.walk ? 1 : 0) - stride) * Math.min(1, dt * 7);
    const side = Math.sin(gait) * stride,
      step = Math.abs(Math.cos(gait)) * stride;
    const breath = state.holding ? 0 : Math.sin(time * 1.7);
    // virando o corpo, o que está na mão chega atrasado
    const drag = Math.max(-1, Math.min(1, state.face * Math.PI - yaw)) * 0.035;

    const { raise, strike } = swingPose(state.swing);
    // com ele do lado, o garimpeiro abaixa a picareta (e dá para ver o bicho)
    lowered += ((state.enemy && state.enemy.mode === 'here' ? 1 : 0) - lowered) * Math.min(1, dt * 4);
    home.set(Math.min(0.4, 0.284 * camera.aspect) - 0.014, -0.279, -0.62);
    hands.pickaxe.position.set(
      home.x - strike * (0.06 - focus * 0.02) + side * 0.022 + drag,
      home.y + raise * 0.05 + strike * (0.04 + focus * 0.11) - step * 0.03 + breath * 0.004 - lowered * 0.2,
      home.z - strike * 0.07,
    );
    hands.pickaxe.rotation.set(raise * 0.4 - strike * 0.85, strike * 0.25, strike * 0.3 - raise * 0.15 + side * 0.07 + breath * 0.008);
    hands.settle(home);

    // o lampião pende da mão: balança junto, um pouco atrasado
    hands.lamp.position.x += Math.sin(gait - 0.6) * stride * 0.014 + drag;
    hands.lamp.position.y += -step * 0.02 + breath * 0.003;
    hands.lamp.rotation.z += Math.sin(gait - 1.2) * stride * 0.09;

    if (state.dying > 0) {
      // o bicho na sua cara: chega num bote
      state.dying -= dt;
      const direction = state.face ? 1 : -1;
      const since = 1.3 - state.dying,
        lunge = ease(Math.min(1, since / 0.22));
      creature.root.position.set(rnd(-0.02, 0.02), 0.02 + rnd(-0.02, 0.02), state.z + direction * (2.1 - lunge * 0.9));
      creature.root.rotation.y = state.face ? Math.PI : 0;
      creature.animate(dt, { mode: 'scream' });
      const tremor = 0.05 * Math.max(0, 1 - since);
      camera.position.x += rnd(-tremor, tremor);
      camera.position.y += rnd(-tremor, tremor);
      // luz de baixo, para o rosto ter sombra
      lantern.intensity = 2.3 + rnd(-0.4, 0.4);
      lantern.distance = 6;
      lantern.color.setHex(0xff8a48);
      lantern.position.set(-0.45, 1.25, state.z + direction * 0.35);
    }
  };
}
