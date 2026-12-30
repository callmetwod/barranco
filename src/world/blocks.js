// Uma grade só para tudo que se vê de perto: blocos de uns 2,5 cm, cor chapada com pequena variação,
// como pixel art. A parede usa a mesma medida numa textura.
import { voxelize, mesh, hash } from '../voxel.js';

export const BLOCK_PIXEL = .024;

// cubos de x0..x1, y0..y1, z0..z1 (índices inteiros, inclusive), cada um num tom da paleta
export function cubes(list, [x0, x1], [y0, y1], [z0, z1], palette) {
  for (let i = x0; i <= x1; i++) for (let j = y0; j <= y1; j++) for (let k = z0; k <= z1; k++) {
    list.push({
      col: palette[Math.floor(hash(i + 31, j + 57, k + 11) * .999 * palette.length)],
      min: [i, j, k], max: [i + 1, j + 1, k + 1],
      f: (x, y, z) => x > i && x < i + 1 && y > j && y < j + 1 && z > k && z < k + 1,
    });
  }
  return list;
}

// junta os cubos numa malha só; o cubo (0,0,0) fica centrado na origem
export function build(list, material) {
  const part = mesh(voxelize(list, 100), 1, material);
  part.scale.setScalar(BLOCK_PIXEL);
  part.position.setScalar(-BLOCK_PIXEL / 2);
  return part;
}

// textura de 8x8 pixels para um bloco de parede: cada pixel tem a mesma medida dos cubos
export function pixelTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 8;
  const context = canvas.getContext('2d');
  for (let x = 0; x < 8; x++) for (let y = 0; y < 8; y++) {
    const v = Math.round(185 + hash(x, y, 5) * 70);
    context.fillStyle = `rgb(${v},${v},${v})`;
    context.fillRect(x, y, 1, 1);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.NearestMipmapLinearFilter;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  return texture;
}
