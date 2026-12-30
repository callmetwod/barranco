// Traduz o estado da partida em câmera, luz e mãos.
import { rnd } from './util.js';
import { SEGMENT_LENGTH, BAD_AIR } from './config.js';

export function createView({ camera, ambient, lantern }, hands, creature, exit, gold) {
  let yaw = 0, time = 0, lowered = 0;
  const daylight = exit.material.color.clone();
  const goldShine = gold.emissive.clone();

  // a luz de fora só se vê de perto; no fundo da mina é breu dos dois lados
  function fadeExit(z) {
    const near = Math.max(0, Math.min(1, 1 + z / SEGMENT_LENGTH));
    exit.visible = near > 0;
    exit.material.color.copy(daylight).multiplyScalar(near);
  }
  const goodLight = new THREE.Color(0xffa850), badLight = new THREE.Color(0x5874c8);

  return function draw(dt, state) {
    time += dt;
    fadeExit(state ? state.z : -SEGMENT_LENGTH);
    if (!state) {   // fundo do menu
      camera.position.set(0, 1.45, -SEGMENT_LENGTH);
      camera.rotation.set(-.08, 0, 0);
      lantern.position.set(-.35, 1.3, -SEGMENT_LENGTH - .6);
      return;
    }
    yaw += (state.face * Math.PI - yaw) * Math.min(1, dt * 9);
    const bob = state.walk ? Math.sin(time * 9) * .05 : Math.sin(time * 1.7) * (state.holding ? 0 : .008);
    const jolt = Math.sin(state.coughing * 25) * state.coughing * .08;   // tosse
    camera.position.set(state.walk ? Math.sin(time * 4.5) * .03 : 0, 1.45 + bob - Math.abs(jolt), state.z);
    camera.rotation.set(-.08 - jolt, yaw, 0);

    const flicker = 1 + Math.sin(time * 13) * .06 + Math.sin(time * 29) * .05
      - Math.max(0, Math.sin(time * .9) * Math.sin(time * 2.7) - .7) * 1.1;   // chama nervosa
    const quality = Math.min(1, state.mineAir / BAD_AIR);   // 1 = ar bom, 0 = nada
    const gutter = 1 - (1 - quality) * Math.max(0, Math.sin(time * 7) * Math.sin(time * 2.3)) * .5;
    const lit = state.lamp || state.dying > 0;
    const { power, dark } = hands.update(dt, { lit, lighting: state.lighting, quality, flicker: gutter * flicker, time });

    // lampião apagado = breu total: só sobram os olhos
    ambient.intensity = dark ? 0 : .05 * Math.min(1, power + .2);
    hands.pickaxe.visible = !dark && state.dying <= 0 && !state.lighting;   // no susto, só ele
    hands.lamp.visible = !dark && state.dying <= 0;
    if (dark) { exit.visible = false; gold.emissive.setHex(0); } else gold.emissive.copy(goldShine);

    lantern.intensity = 2.1 * flicker * gutter * (.4 + .6 * quality) * power;
    lantern.distance = 8 * (.55 + .45 * quality);
    lantern.color.copy(badLight).lerp(goodLight, quality);
    lantern.position.set(state.face ? .35 : -.35, 1.3, state.z + (state.face ? .6 : -.6));

    const swing = state.swing > 0 ? Math.sin((1 - state.swing / .45) * Math.PI) : 0;
    // com ele do lado, o garimpeiro abaixa a picareta (e dá para ver o bicho)
    lowered += ((state.enemy && state.enemy.mode === 'here' ? 1 : 0) - lowered) * Math.min(1, dt * 4);
    hands.pickaxe.position.set(Math.min(.18, .24 * camera.aspect), -.24 + swing * .08 - lowered * .22, -.62);
    hands.pickaxe.rotation.set(-.12 - swing * 1.2, -.3, -.06 + swing * .25);

    if (state.dying > 0) {   // o bicho na sua cara
      state.dying -= dt;
      const direction = state.face ? 1 : -1;
      creature.root.position.set(0, .02 + rnd(-.02, .02), state.z + direction * 1.3);
      creature.root.rotation.y = state.face ? Math.PI : 0;
      creature.animate(dt, { mode: 'scream' });
      lantern.intensity = 2.2;
      lantern.position.set(0, 1.6, state.z);
    }
  };
}
