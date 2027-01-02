// Saiu vivo: as duas mãos em concha e o ouro caindo dentro. O monte é do tamanho do que saiu.
// Conteúdo do jogo: não é coberto pela licença MIT (veja LICENSE-CONTEUDO.md).
import { voxelize, mesh } from '../voxel.js';
import { ell, cap, grime } from './modelos.js';

const PELE = 0x9a6a48,
  MANGA = 0x4a3a28,
  DURA = 1.6; // segundos de ouro caindo
const rnd = n => Math.abs(Math.sin(n * 12.9898) * 43758.5453) % 1;

function maos() {
  const list = [];
  for (const d of [-1, 1])
    list.push(
      ell([d * 10, 0, 1], [10.5, 4.5, 12], PELE),
      ...[3.5, 8.5, 13.5, 18.5].flatMap((x, i) => {
        const back = i === 3 ? 3 : 0;
        return [
          cap([d * x, 0, -7 + back], [d * x, 2, -16 + back], 2.5, 2.3, PELE),
          cap([d * x, 2, -16 + back], [d * x, 8, -19 + back], 2.3, 2, PELE),
        ];
      }),
      cap([d * 18, 0, 8], [d * 22, 7, -1], 3.4, 2.5, PELE),
      cap([d * 11, -2, 10], [d * 17, -10, 30], 7, 8, PELE),
      cap([d * 16, -9, 28], [d * 30, -24, 56], 10, 12, MANGA),
      cap([d * 30, -24, 56], [d * 44, -40, 90], 12, 13, MANGA),
    );
  list.push(grime(0x5a3a24, 15, 0.16, 3));
  return list;
}

// os lugares de cada pepita, de baixo para cima e do meio para a borda
function lugares(max) {
  const spots = [],
    size = 1.8;
  for (let y = 0; y < 5; y++) {
    const r = 9 * (1 - y / 5.8),
      layer = [];
    for (let x = -r; x <= r; x += size * 0.9) for (let z = -r; z <= r; z += size * 0.9) if (x * x + z * z <= r * r) layer.push([x, z]);
    layer.sort((a, b) => Math.hypot(...a) - Math.hypot(...b));
    for (const [x, z] of layer) spots.push([x, y * size * 0.8, z]);
  }
  return spots.slice(0, max);
}

export function createSaida() {
  const canvas = document.createElement('canvas');
  canvas.className = 'saida';
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(1.5, devicePixelRatio || 1));
  renderer.shadowMap.enabled = true;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x040302);
  const camera = new THREE.PerspectiveCamera(40, 1, 1, 600);
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
  scene.add(new THREE.HemisphereLight(0x504038, 0x080504, 0.45));
  const key = new THREE.SpotLight(0xffb866, 1.5, 320, 0.6, 0.8, 1);
  key.position.set(-55, 85, 70);
  key.castShadow = true;
  const fill = new THREE.DirectionalLight(0xffd0a0, 0.45);
  fill.position.set(30, 40, 100);
  const rim = new THREE.PointLight(0x6a80b0, 0.5, 160);
  rim.position.set(45, 45, -20);
  scene.add(key, key.target, fill, rim);

  const hands = mesh(voxelize(maos(), 66), 48, mat);
  hands.castShadow = hands.receiveShadow = true;
  const box = new THREE.Box3().setFromObject(hands);
  // a largura sem os braços, que saem da tela
  const k = 0.52;
  hands.scale.setScalar(k);
  hands.position.y = -box.min.y * k;
  scene.add(hands);
  // o fundo da concha, nas mesmas medidas do modelo
  const s = 100 / 66,
    concha = new THREE.Vector3(0, 20, 0);
  const probe = new THREE.Raycaster(new THREE.Vector3(5 * k, 200, -1 * k * s), new THREE.Vector3(0, -1, 0));
  scene.updateMatrixWorld(true);
  const hit = probe.intersectObject(hands)[0];
  if (hit) concha.set(0, hit.point.y + 0.6, hit.point.z);

  const golds = [0xe0b02c, 0xffd35a, 0xb98a1a].map(color => new THREE.MeshLambertMaterial({ color, emissive: 0x3a2400 }));
  const cube = new THREE.BoxGeometry(1.8, 1.8, 1.8);
  const nuggets = lugares(160).map(([x, y, z], i) => {
    const n = new THREE.Mesh(cube, golds[i % 3]);
    n.userData.at = new THREE.Vector3(x + rnd(i) * 0.5, concha.y + y + rnd(i + 7) * 0.3, concha.z + z);
    n.rotation.set(rnd(i) * 0.5, rnd(i + 1) * 3, rnd(i + 2) * 0.4);
    n.castShadow = n.receiveShadow = true;
    scene.add(n);
    return n;
  });

  let frameId = 0;
  function size() {
    const W = canvas.clientWidth,
      H = canvas.clientHeight;
    if (!W || !H) return;
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    const wide = W > H;
    camera.fov = wide ? 40 : Math.max(40, (2 * Math.atan(0.205 / camera.aspect) * 180) / Math.PI);
    camera.position.set(0, concha.y + 66, concha.z + 62);
    camera.lookAt(0, concha.y - (wide ? 9 : 6), concha.z + 3);
    camera.updateProjectionMatrix();
  }

  return {
    canvas,
    // `gold` em décimos de grama; `count` recebe quanto já caiu, de 0 a 1
    start(gold, count) {
      cancelAnimationFrame(frameId);
      const total = gold ? Math.min(nuggets.length, Math.round(10 + gold * 0.55)) : 0;
      let begin = 0;
      const frame = now => {
        if (!canvas.isConnected || !canvas.getClientRects().length) return;
        frameId = requestAnimationFrame(frame);
        begin ||= now;
        const t = (now - begin) / 1000;
        nuggets.forEach((n, i) => {
          const u = Math.min(1, Math.max(0, (t - (i / Math.max(1, total)) * DURA) / 0.35));
          n.visible = i < total && u > 0;
          n.position.copy(n.userData.at);
          n.position.y += (1 - u * u) * 17;
        });
        count(Math.min(1, t / (DURA + 0.35)));
        size();
        renderer.render(scene, camera);
      };
      frameId = requestAnimationFrame(frame);
    },
  };
}
