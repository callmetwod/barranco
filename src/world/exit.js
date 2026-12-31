// A boca da mina: um vão roído na rocha e o clarão de fora.
import { CELL, relief, rockHeight, rockNoise } from './rock.js';

export const MOUTH_Z = 2.3;

// a saída é só um clarão: nada lá fora se enxerga de dentro do escuro
function blaze(stops) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const g = canvas.getContext('2d'),
    gradient = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  for (const [at, color] of stops) gradient.addColorStop(at, color);
  g.fillStyle = gradient;
  g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(canvas);
}

export function buildExit(scene) {
  const daylight = new THREE.Mesh(
    new THREE.PlaneGeometry(2.6, 3.1),
    new THREE.MeshBasicMaterial({
      map: blaze([
        [0, '#fffdf2'],
        [0.45, '#ffeab4'],
        [1, '#d9a45c'],
      ]),
      fog: false,
    }),
  );
  daylight.position.set(0, 1.3, MOUTH_Z + 0.55);
  daylight.rotation.y = Math.PI;
  scene.add(daylight);
  // o halo vaza para dentro do túnel e come a borda do vão
  const halo = new THREE.Mesh(
    new THREE.PlaneGeometry(4.2, 4.4),
    new THREE.MeshBasicMaterial({
      map: blaze([
        [0, 'rgba(255,240,205,.8)'],
        [0.3, 'rgba(255,225,170,.6)'],
        [0.55, 'rgba(255,200,125,.25)'],
        [1, 'rgba(255,190,110,0)'],
      ]),
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      fog: false,
    }),
  );
  halo.position.z = 1.45;
  halo.onBeforeRender = () => halo.material.color.copy(daylight.material.color); // some junto com o clarão
  daylight.add(halo);

  const rock = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  const lumps = rockHeight(51, 3);
  scene.add(
    new THREE.Mesh(
      relief({
        u0: -18,
        u1: 18,
        v0: -1,
        v1: 33,
        at: (u, v, d) => [u * CELL, v * CELL, MOUTH_Z - d * CELL],
        relief: lumps,
        paint: (u, v) => (rockNoise(u / 6, v / 5, 53) > 0.55 ? 0x4a3020 : 0x34231a),
        // o vão: um rombo torto, sem forma de porta
        skip: (u, v) => {
          const x = ((u + 0.5) * CELL) / 0.8,
            y = (v * CELL - 0.9) / 1.25,
            rough = (rockNoise(u / 2.5, v / 2.5, 57) - 0.5) * 0.7;
          return Math.hypot(x, y) < 1 + rough;
        },
      }),
      rock,
    ),
  );
  return daylight;
}
