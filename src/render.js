// Traduz o estado da partida em câmera, luz e mãos.
import { rnd } from './util.js';
import { SEGMENT_LENGTH, BAD_AIR } from './config.js';

export function createView({ camera, ambient, lantern }, hands, creature) {
  let yaw = 0, time = 0;
  const goodLight = new THREE.Color(0xffa850), badLight = new THREE.Color(0x5874c8);
  const goodFlame = new THREE.Color(0xffd27a), badFlame = new THREE.Color(0x4a6cff);

  return function draw(dt, state) {
    time += dt;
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

    const flicker = 1 + Math.sin(time * 13) * .05 + Math.sin(time * 29) * .04;
    const quality = Math.min(1, state.mineAir / BAD_AIR);   // 1 = ar bom, 0 = nada
    const gutter = 1 - (1 - quality) * Math.max(0, Math.sin(time * 7) * Math.sin(time * 2.3)) * .5;
    lantern.intensity = state.lamp ? 1.6 * flicker * gutter * (.4 + .6 * quality) : 0;
    lantern.distance = 9 * (.55 + .45 * quality);
    lantern.color.copy(badLight).lerp(goodLight, quality);
    hands.flame.material.color.copy(badFlame).lerp(goodFlame, quality);
    hands.flame.scale.y = (.35 + .65 * quality) * gutter;
    ambient.intensity = state.lamp ? .1 : .035;
    hands.flame.visible = state.lamp;
    lantern.position.set(state.face ? .35 : -.35, 1.3, state.z + (state.face ? .6 : -.6));

    const swing = state.swing > 0 ? Math.sin((1 - state.swing / .45) * Math.PI) : 0;
    hands.pickaxe.position.set(Math.min(.24, .32 * camera.aspect), -.3 + swing * .08, -.62);
    hands.pickaxe.rotation.set(-.3 - swing * 1.2, 0, -.35 + swing * .3);

    if (state.dying > 0) {   // o bicho na sua cara
      state.dying -= dt;
      const direction = state.face ? 1 : -1;
      creature.root.position.set(0, .22 + rnd(-.02, .02), state.z + direction * .95);
      creature.root.rotation.y = state.face ? Math.PI : 0;
      creature.G.head.rotation.z = rnd(-.2, .2);
      lantern.intensity = 2.2;
      lantern.position.set(0, 1.6, state.z);
    }
  };
}
