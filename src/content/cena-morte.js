// Depois que ele te pega: a última coisa que o garimpeiro vê, do chão. Duas cenas, que se revezam.
// Conteúdo do jogo: não é coberto pela licença MIT (veja LICENSE-CONTEUDO.md).
import { voxelize, mesh } from '../voxel.js';
import { itens, nivel1 } from './modelos.js';

export const CENAS_MORTE = ['caido', 'levado'];
const Z = -9; // meio da mina: sempre tem chão e fundo para os dois

export function createCenaMorte({ scene, camera, ambient, lantern }, creature) {
  const material = new THREE.MeshLambertMaterial({ vertexColors: true });
  const flame = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.04, 0.022), new THREE.MeshBasicMaterial({ color: 0xffc060, fog: false }));
  const lamps = [];
  const hand = new THREE.Vector3();
  let time = 0,
    current = null;

  function lamp(level) {
    if (!lamps[level]) {
      lamps[level] = mesh(voxelize(level === 2 ? itens.lampiao : nivel1.lampiao, 66), 48, material);
      lamps[level].scale.setScalar(0.0062);
      scene.add(lamps[level]);
    }
    return lamps[level];
  }

  function hide() {
    current = null;
    flame.visible = false;
    lamps.forEach(l => (l.visible = false));
  }

  function begin(state) {
    hide();
    current = state.death;
    time = 0;
    camera.children.forEach(child => (child.visible = false)); // sem mãos: ele largou tudo
    creature.root.visible = true;
    creature.animate.reset();
    scene.add(flame);
    flame.visible = true;
    lamp(state.levels.lampiao).visible = true;
    if (current === 'caido') creature.root.position.set(0.16, 0, Z - 2.75);
    else creature.root.position.set(-0.1, 0, Z - 2.3);
    creature.root.rotation.y = current === 'caido' ? 0 : Math.PI - 0.2;
  }

  function draw(dt, state) {
    if (current !== state.death) begin(state);
    time += dt;
    const light = lamp(state.levels.lampiao);
    // a chama vai morrendo, sem nunca sumir: a cena tem de continuar legível
    const dying = Math.max(0.55, 1 - time * 0.06) * (1 + Math.sin(time * 13) * 0.08 + Math.sin(time * 29) * 0.06);
    ambient.intensity = 0.04;
    lantern.color.setHex(0xff9a40);
    if (current === 'caido') {
      camera.position.set(0, 0.2, Z);
      camera.rotation.set(0.1, 0, 0.14);
      light.position.set(-0.17, 0.08, Z - 1.05);
      light.rotation.set(0, 0.5, 1.45);
      flame.position.set(-0.15, 0.08, Z - 1.02);
      lantern.position.set(-0.2, 0.3, Z - 0.95);
      lantern.distance = 3.2;
      lantern.intensity = 1.8 * dying;
      creature.animate(dt, { mode: 'here', watch: true, look: 0 });
    } else {
      camera.position.set(0, 0.3, Z);
      camera.rotation.set(0.1, 0, 0.12);
      // vai embora arrastando o lampião, e a luz vai junto
      creature.root.position.z = Math.max(Z - 3.6, creature.root.position.z - dt * 0.15);
      creature.animate(dt, { mode: 'go' });
      // arrastado pela mão, um passo atrás dele: fica entre nós e o bicho
      creature.G.foreL.localToWorld(hand.set(0.04, -0.36, 0.24));
      light.position.set(Math.min(0.5, Math.max(0.3, hand.x)), 0.17, creature.root.position.z + 0.55);
      light.rotation.set(0, 0, 0.35 + Math.sin(time * 3) * 0.08);
      flame.position.set(light.position.x - 0.015, light.position.y - 0.005, light.position.z + 0.035);
      lantern.position.set(light.position.x, 0.75, light.position.z - 0.15);
      lantern.distance = 4.2;
      lantern.intensity = 3.2 * dying;
    }
    flame.scale.setScalar(dying);
  }

  return { draw, hide };
}
