// A última coisa que o garimpeiro vê, do chão. Pego: duas cenas que se revezam (o lampião caído, ou ele pisando nele).
// Sem ar: ele cai sozinho, e a chama azula até quase sumir.
// Conteúdo do jogo: não é coberto pela licença MIT (veja LICENSE-CONTEUDO.md).
import { voxelize, mesh } from '../voxel.js';
import { itens, nivel1 } from './modelos.js';
import { sfx } from './sons.js';

export const CENAS_MORTE = ['caido', 'pisado'];
const Z = -9; // meio da mina: sempre tem chão e fundo para os dois
const SIZE = 0.0062; // o lampião do jogo, em metros
const STOMP = 1.5; // segundos até o pé descer
const PREY = [0.22, Z - 1.85]; // onde o lampião ficou, na frente dele
const ease = k => {
  k = Math.max(0, Math.min(1, k));
  return k * k * (3 - 2 * k);
};

export function createCenaMorte({ scene, camera, ambient, lantern }, creature) {
  const material = new THREE.MeshLambertMaterial({ vertexColors: true });
  const flame = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.04, 0.022), new THREE.MeshBasicMaterial({ color: 0xffc060, fog: false }));
  const lamps = [];
  const foot = new THREE.Vector3();
  const cold = new THREE.Color(0x6a96ff);
  // cacos: vidro e lata voando na pisada
  const pieces = [0xcfe0e8, 0x9a7a3a, 0x3a342c].map(color => new THREE.MeshLambertMaterial({ color, emissive: 0x1a1206 }));
  const shard = new THREE.BoxGeometry(0.018, 0.012, 0.018);
  const shards = Array.from({ length: 26 }, (_, i) => {
    const m = new THREE.Mesh(shard, pieces[i % 3]);
    m.visible = false;
    scene.add(m);
    return { m, v: new THREE.Vector3() };
  });
  let time = 0,
    broken = false,
    current = null;

  function smash() {
    broken = true;
    sfx.smash();
    shards.forEach(({ m, v }, i) => {
      const turn = (i / shards.length) * Math.PI * 2 + Math.random();
      const speed = 0.25 + Math.random() * 0.7;
      m.position.set(PREY[0], 0.1, PREY[1]);
      m.rotation.set(turn, turn * 2, 0);
      m.visible = true;
      v.set(Math.cos(turn) * speed, 0.5 + Math.random() * 1.1, Math.sin(turn) * speed);
    });
  }

  function lamp(level) {
    if (!lamps[level]) {
      lamps[level] = mesh(voxelize(level === 2 ? itens.lampiao : nivel1.lampiao, 66), 48, material);
      scene.add(lamps[level]);
    }
    return lamps[level];
  }

  function hide() {
    current = null;
    flame.visible = false;
    lamps.forEach(l => (l.visible = false));
    shards.forEach(({ m }) => (m.visible = false));
  }

  function begin(state) {
    hide();
    current = state.death;
    time = 0;
    broken = false;
    camera.children.forEach(child => (child.visible = false)); // sem mãos: ele largou tudo
    creature.root.visible = current !== 'apagou';
    creature.animate.reset();
    flame.material.color.setHex(0xffc060);
    scene.add(flame);
    flame.visible = true;
    const light = lamp(state.levels.lampiao);
    light.visible = true;
    light.scale.setScalar(SIZE);
    light.rotation.set(0, 0, 0);
    if (current !== 'pisado') creature.root.position.set(0.16, 0, Z - 2.75);
    else creature.root.position.set(0.02, 0, Z - 2.3);
    creature.root.rotation.y = 0;
  }

  function draw(dt, state) {
    if (current !== state.death) begin(state);
    time += dt;
    const light = lamp(state.levels.lampiao);
    // a chama vai morrendo, sem nunca sumir: a cena tem de continuar legível
    const dying = Math.max(0.55, 1 - time * 0.06) * (1 + Math.sin(time * 13) * 0.08 + Math.sin(time * 29) * 0.06);
    ambient.intensity = 0.04;
    lantern.color.setHex(0xff9a40);
    if (current !== 'pisado') {
      camera.position.set(0, 0.2, Z);
      camera.rotation.set(0.1, 0, 0.14);
      light.position.set(-0.17, 0.08, Z - 1.05);
      light.rotation.set(0, 0.5, 1.45);
      flame.position.set(-0.15, 0.08, Z - 1.02);
      lantern.position.set(-0.2, 0.3, Z - 0.95);
      lantern.distance = 3.2;
      lantern.intensity = 1.8 * dying;
      flame.scale.setScalar(dying);
      if (current === 'apagou') suffocate(dying);
      else creature.animate(dt, { mode: 'here', watch: true, look: 0 });
    } else stomp(dt, light, dying);
  }

  // sem ar, a chama azula e encolhe
  function suffocate(dying) {
    const blue = ease(time / 2.5),
      left = Math.max(0.65, 1 - time * 0.06);
    lantern.color.setHex(0xff9a40).lerp(cold, blue);
    flame.material.color.setHex(0xffc060).lerp(cold, blue);
    flame.scale.setScalar(left * 1.3);
    lantern.intensity = 3.4 * left * dying;
  }

  // ele ergue o pé, segura um instante e desce em cima do lampião
  function stomp(dt, light, dying) {
    camera.position.set(0, 0.36, Z);
    camera.rotation.set(0.07, 0, 0.08);
    const lift = ease((time - 0.4) / 0.7),
      fall = ease((time - STOMP + 0.12) / 0.12);
    foot.set(
      creature.root.position.x + 0.19 + (PREY[0] - creature.root.position.x - 0.19) * lift,
      0.04 + lift * 0.48 * (1 - fall) + fall * 0.07,
      creature.root.position.z + 0.07 + (PREY[1] - creature.root.position.z - 0.07) * lift,
    );
    if (!broken && time >= STOMP) smash();
    creature.animate(dt, { mode: 'here', watch: true, look: 0, foot: time > 0.4 ? foot : null });

    if (broken) {
      light.scale.set(SIZE * 1.25, SIZE * 0.3, SIZE * 1.25);
      light.rotation.set(0, 0, 0.25);
      light.position.set(PREY[0], 0.05, PREY[1]);
    } else light.position.set(PREY[0], 0.14, PREY[1]);
    for (const { m, v } of shards) {
      if (!m.visible || (m.position.y <= 0.012 && v.y < 0)) continue;
      v.y -= 4 * dt;
      m.position.addScaledVector(v, dt);
      m.position.y = Math.max(0.012, m.position.y);
      m.rotation.x += dt * 9;
    }
    // o querosene derramado pega, dá um clarão e vai baixando
    const since = time - STOMP;
    const fire = broken ? Math.max(0.65, 1.6 - since * 0.45) : 1;
    flame.position.set(PREY[0] + (broken ? 0.09 : 0), broken ? 0.03 : 0.14, PREY[1] + 0.06);
    flame.scale.setScalar(fire * dying);
    lantern.position.set(PREY[0] - 0.25, broken ? 0.35 : 0.6, PREY[1] + 0.15);
    lantern.distance = 4;
    lantern.intensity = 2 * dying * fire;
  }

  return { draw, hide };
}
