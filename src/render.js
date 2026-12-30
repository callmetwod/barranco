// Traduz o estado da partida em câmera, luz e mãos.
import { rnd } from './util.js';
import { SEGMENT_LENGTH } from './config.js';

export function createView({ camera, ambient, lantern }, hands, creature) {
  let yaw = 0, time = 0;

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
    camera.position.set(state.walk ? Math.sin(time * 4.5) * .03 : 0, 1.45 + bob, state.z);
    camera.rotation.set(-.08, yaw, 0);

    const flicker = 1 + Math.sin(time * 13) * .05 + Math.sin(time * 29) * .04;
    lantern.intensity = state.lamp ? 1.6 * flicker : 0;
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
