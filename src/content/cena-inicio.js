// A tela inicial: a boca da mina à noite, com o equipamento, a placa da loja e a caderneta.
// Conteúdo do jogo: não é coberto pela licença MIT (veja LICENSE-CONTEUDO.md).
import { voxelize, mesh } from '../voxel.js';
import { itens, nivel1, slab, ell, cap, paint, grime } from './modelos.js';
import { icones } from './icones.js';
import { cantosDoTerreiro } from './arredores.js';
import { HOME, TITLE, ENTER, grams, SETTINGS } from './textos.js';
import { PRICES } from '../config.js';
import { ledger } from '../ui.js';

const V = THREE.Vector3;
const hash = (a, b = 0) => {
  const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return s - Math.floor(s);
};
const pick = (list, a, b) => list[Math.floor(hash(a, b) * list.length)];
const basic = color => new THREE.MeshBasicMaterial({ color, fog: false });

function buildScene(scene, mat) {
  const put = (list, size, position = [0, 0, 0], parent = scene) => {
    const model = mesh(voxelize(list, 100 / size), 64, mat);
    model.position.set(...position);
    model.castShadow = model.receiveShadow = true;
    parent.add(model);
    return model;
  };
  const box = (w, h, d, material, position, parent = scene) => {
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    b.position.set(...position);
    parent.add(b);
    return b;
  };

  // luz
  const moon = new THREE.DirectionalLight(0x6c86cc, 0.7);
  moon.position.set(70, 140, 70);
  const spot = new THREE.SpotLight(0xffa860, 0.75, 500, 0.55, 0.8, 1);
  spot.position.set(-70, 90, 130);
  spot.target.position.set(0, 20, -14);
  spot.castShadow = true;
  spot.shadow.mapSize.set(1024, 1024);
  spot.shadow.bias = -0.002;
  scene.add(new THREE.AmbientLight(0x2c2c48, 0.9), moon, spot, spot.target);

  // estrelas
  const star = [basic(0x46506c), basic(0x8792b4)];
  for (let i = 0; i < 90; i++) box(0.9, 0.9, 0.9, star[i % 4 ? 0 : 1], [(hash(i, 1) - 0.5) * 240, 70 + hash(i, 2) * 150, -130]);

  // chão
  {
    const list = [];
    for (let i = -7; i < 23; i++)
      for (let j = 0; j < 14; j++)
        list.push(
          slab(
            [-96 + i * 12.8, -5 - hash(i, j) * 1.6, -14 + j * 11],
            [13, 8, 11.4],
            pick([0x2a1c12, 0x23170f, 0x332316, 0x1f150e], i + 3, j),
          ),
        );
    list.push(grime(0x140c07, 6, 0.22, 5), grime(0x4a3420, 7, 0.05, 3));
    put(list, 3.4);
  }
  // morro de pedra com a boca
  {
    const list = [];
    for (let i = 0; i < 260; i++) {
      const u = hash(i, 1) * 2 - 1,
        x = u * 92,
        y = hash(i, 2) * (108 - Math.abs(u) * 46);
      if (Math.abs(x) < 31 && y < 62) continue;
      list.push(
        ell(
          [x, y, hash(i, 3) * 10 - 8 - y * 0.12],
          [8 + hash(i, 4) * 11, 6 + hash(i, 5) * 9, 7 + hash(i, 6) * 7],
          pick([0x3c2e26, 0x2f241e, 0x4d3c2e, 0x241b16, 0x352a28], i, 7),
        ),
      );
    }
    // as encostas de lado, que só a tela larga vê
    for (let i = 0; i < 150; i++) {
      const lado = i % 2 ? 1 : -1,
        x = lado * (88 + hash(i, 81) * 85);
      list.push(
        ell(
          [x, hash(i, 82) * (58 - Math.abs(x) * 0.16), hash(i, 83) * 10 - 14],
          [9 + hash(i, 84) * 11, 7 + hash(i, 85) * 9, 7 + hash(i, 86) * 7],
          pick([0x3c2e26, 0x2f241e, 0x4d3c2e, 0x241b16], i, 87),
        ),
      );
    }
    list.push(grime(0x17100c, 2, 0.2, 5), grime(0x2c3620, 11, 0.06, 4), grime(0x6a5a48, 12, 0.025, 2));
    put(list, 3, [0, 0, -22]);
  }
  // três quadros de escora que somem no escuro
  [
    [0, 1],
    [-24, 0.86],
    [-46, 0.74],
  ].forEach(([z, k], n) => {
    const list = [
      slab([-27 * k, 28 * k, 0], [7, 58 * k, 7], 0x4a2c14),
      slab([27 * k, 28 * k, 0], [7, 58 * k, 7], 0x432812),
      slab([0, 60 * k, 0], [68 * k, 8, 9], 0x553419),
      cap([-24 * k, 46 * k, 1], [-12 * k, 58 * k, 1], 2.2, 2.2, 0x3a2210),
      cap([24 * k, 46 * k, 1], [12 * k, 58 * k, 1], 2.2, 2.2, 0x3a2210),
      grime(0x1c1008, 8 + n, 0.22, 3),
      grime(0x6a4a2a, 30 + n, 0.05, 2),
    ];
    for (const x of [-27 * k, 27 * k]) for (const y of [8, 46 * k]) list.push(paint(slab([x, y, 0], [9, 2, 12], 0x6d6a66)));
    put(list, 1.7, [0, 0, z - 8]);
  });
  box(80, 80, 2, basic(0x000000), [0, 30, -82]);
  cantosDoTerreiro(scene, mat);
  // trilho, dormentes, cascalho e raízes
  {
    const list = [];
    for (let z = -62; z <= 62; z += 11) list.push(slab([0, 0, z], [25, 1.6, 4.5], pick([0x3a2412, 0x2e1c0e], z, 1)));
    list.push(slab([-8, 1.6, 0], [1.8, 1.8, 128], 0x6a625a), slab([8, 1.6, 0], [1.8, 1.8, 128], 0x6a625a), grime(0x6a3214, 4, 0.14, 3));
    put(list, 1.3);
  }
  {
    const list = [];
    for (let i = 0; i < 26; i++) {
      const x = (hash(i, 21) - 0.5) * 110,
        z = hash(i, 22) * 90 - 16;
      if (Math.abs(x) < 26) continue;
      list.push(
        ell([x, 0.5, z], [1.4 + hash(i, 23) * 2.4, 1 + hash(i, 24) * 1.6, 1.4 + hash(i, 25) * 2.4], pick([0x4a3c30, 0x2f241e], i, 26)),
      );
    }
    put(list, 1.3);
  }
  {
    const list = [];
    for (let i = 0; i < 9; i++) {
      const x = (hash(i, 31) - 0.5) * 60,
        y = 68 + hash(i, 32) * 6;
      list.push(cap([x, y, 0], [x + (hash(i, 33) - 0.5) * 6, y - 7 - hash(i, 34) * 11, 1], 0.8, 0.4, pick([0x3a2a18, 0x4a3a22], i, 35)));
    }
    put(list, 1.1, [0, 0, -2]);
  }
  // mochila de lona com correias de couro
  {
    const canvas = 0xa8863e,
      shade = 0x7d6130,
      leather = 0x6a3418,
      iron = 0x9a9890;
    const backpack = put(
      [
        slab([0, 8.5, 0], [13, 15, 8], canvas),
        ell([0, 16, 0], [6.6, 3, 4.2], canvas),
        slab([0, 16.2, 0.6], [13.4, 3, 8.4], shade),
        slab([0, 5, 4.8], [10.5, 7, 3], canvas),
        slab([0, 8.6, 5], [11, 1.6, 3.6], shade),
        slab([8, 6, 0], [3.4, 8, 6], canvas),
        slab([8, 10.2, 0], [3.8, 1.4, 6.4], shade),
        ...[-3.6, 3.6].flatMap(x => [
          slab([x, 13.5, 4.4], [1.6, 8, 1], leather),
          slab([x, 19, 0], [1.6, 1, 8.6], leather),
          slab([x, 5.5, 6.6], [1.4, 7, 0.8], leather),
          slab([x, 10.4, 5], [2.4, 1.8, 1], iron),
          slab([x, 6, 7.2], [2, 1.6, 0.8], iron),
        ]),
        cap([-3, 19, 0], [0, 21.5, 0], 0.8, 0.8, leather),
        cap([0, 21.5, 0], [3, 19, 0], 0.8, 0.8, leather),
        grime(0x5a4520, 13, 0.16, 2),
        grime(0xc4a458, 17, 0.07, 1.5),
      ],
      0.62,
      [-27, 0, 15],
    );
    backpack.rotation.y = 0.35;
  }

  // lampião (35 cm) e picareta (90 cm) no tamanho de gente; a boca tem 2 m
  const tool = (list, position, height, turn) => {
    const model = mesh(voxelize(list, 66), 48, mat);
    model.castShadow = model.receiveShadow = true;
    const bounds = new THREE.Box3().setFromObject(model),
      center = bounds.getCenter(new V());
    model.position.set(-center.x, -bounds.min.y, -center.z);
    const inner = new THREE.Group(),
      outer = new THREE.Group();
    inner.add(model);
    inner.scale.setScalar(height / (bounds.max.y - bounds.min.y));
    outer.add(inner);
    outer.position.set(...position);
    outer.rotation.y = turn;
    scene.add(outer);
    return outer;
  };
  const gear = {
    lampiao: [nivel1.lampiao, itens.lampiao].map((list, i) => tool(list, [-14, 0, 22], 13 + i * 2, 0.5)),
    picareta: [nivel1.picareta, itens.picareta].map((list, i) => {
      const t = tool(list, [-18, 0, 8], 32 + i * 2, 0.15);
      t.rotation.z = 0.3;
      return t;
    }),
  };
  const lampLight = new THREE.PointLight(0xff9a38, 1.3, 62, 1.5);
  lampLight.position.set(-13, 13, 33);
  scene.add(lampLight);
  const halo = (() => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 64;
    const g = canvas.getContext('2d'),
      gradient = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gradient.addColorStop(0, 'rgba(255,190,90,.85)');
    gradient.addColorStop(0.35, 'rgba(255,120,30,.25)');
    gradient.addColorStop(1, 'rgba(255,90,0,0)');
    g.fillStyle = gradient;
    g.fillRect(0, 0, 64, 64);
    const sprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: new THREE.CanvasTexture(canvas),
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        depthTest: false,
        transparent: true,
        fog: false,
      }),
    );
    sprite.renderOrder = 2;
    scene.add(sprite);
    return sprite;
  })();
  const flameY = 5;
  const flames = [
    [1, 0xff7a18],
    [0.75, 0xffb030],
    [0.45, 0xffe27a],
  ].map(([w, color], i) => {
    const material = new THREE.MeshBasicMaterial({ color, fog: false, depthTest: false, transparent: true, opacity: 0.92 });
    const flame = box(w, i === 2 ? 0.8 : 1, w, material, [-14, flameY + i * 0.8, 24]);
    flame.renderOrder = 3;
    return flame;
  });
  halo.position.set(-14, flameY + 0.6, 25);

  // placa da loja
  const sign = new THREE.Group();
  sign.position.set(30, 0, 8);
  sign.rotation.y = -0.2;
  scene.add(sign);
  put([slab([0, 8, -1.5], [2.2, 18, 2], 0x3a2412), grime(0x1c1008, 4, 0.2, 2)], 1, [0, 0, 0], sign);
  const board = document.createElement('canvas');
  board.width = 384;
  board.height = 192;
  const texture = new THREE.CanvasTexture(board);
  const paintSign = () => {
    const g = board.getContext('2d');
    g.clearRect(0, 0, 384, 192);
    g.fillStyle = '#5a3a1e';
    g.beginPath();
    g.moveTo(8, 14);
    g.lineTo(318, 8);
    g.lineTo(380, 94);
    g.lineTo(320, 184);
    g.lineTo(6, 176);
    g.closePath();
    g.fill();
    for (let i = 0; i < 260; i++) {
      g.fillStyle = pick(['#452a14', '#6a4626', '#331f0e'], i, 50);
      g.fillRect(8 + hash(i, 51) * 310, 14 + hash(i, 52) * 160, 6 + hash(i, 53) * 26, 5);
    }
    g.fillStyle = '#0f0904';
    g.fillRect(8, 92, 316, 4);
    for (const [x, y] of [
      [24, 30],
      [24, 160],
      [296, 30],
      [296, 160],
    ]) {
      g.fillStyle = '#1a1410';
      g.fillRect(x - 5, y - 5, 11, 11);
      g.fillStyle = '#8a8078';
      g.fillRect(x - 3, y - 3, 4, 4);
    }
    g.textAlign = 'center';
    g.fillStyle = '#eaddb8';
    g.font = '96px Fell, serif';
    g.fillText(HOME.sign, 164, 84);
    g.font = '600 60px Jost, sans-serif';
    g.fillStyle = '#d8a24a';
    g.fillText(HOME.distance, 172, 164);
    texture.needsUpdate = true;
  };
  const face = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 9),
    new THREE.MeshLambertMaterial({ map: texture, transparent: true, emissive: 0x2a1c10, emissiveMap: texture }),
  );
  face.position.set(0, 18, 0.8);
  face.castShadow = true;
  sign.add(face);
  paintSign();
  Promise.all([document.fonts.load('96px Fell'), document.fonts.load('60px Jost')]).then(paintSign, () => {});

  // brasas do lampião e poeira no ar
  const points = (n, size, color, opacity) => {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    const cloud = new THREE.Points(
      geometry,
      new THREE.PointsMaterial({ color, size, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending }),
    );
    cloud.frustumCulled = false;
    scene.add(cloud);
    return geometry.attributes.position;
  };
  const embers = points(7, 0.8, 0xff9030, 0.85),
    dust = points(45, 0.8, 0x9aa4c0, 0.3);

  // olhos vermelhos que aparecem no escuro de vez em quando
  const eyes = new THREE.Group();
  for (const x of [-2.6, 2.6]) box(1.8, 1.1, 1, basic(0xd0200a), [x, 0, 0], eyes);
  eyes.visible = false;
  scene.add(eyes);
  let next = 2.5,
    until = 0,
    visits = 0;

  function animate(t) {
    const f = Math.sin(t * 9) * 0.5 + Math.sin(t * 23) * 0.3 + Math.sin(t * 3.7) * 0.2;
    lampLight.intensity = 1.3 + f * 0.2;
    halo.scale.setScalar(13 + f * 1.5);
    flames.forEach((flame, i) => {
      flame.scale.set(1 - 0.12 * Math.sin(t * 13 + i), 1 + 0.35 * Math.sin(t * 11 + i * 2.1) + 0.2 * f, 1);
      flame.position.x = -14 + Math.sin(t * 7 + i) * 0.1 * i;
    });
    for (let i = 0; i < 7; i++) {
      const u = (t * 0.22 + hash(i, 61)) % 1;
      embers.setXYZ(i, -14 + (hash(i, 62) - 0.5) * 2 + Math.sin(t * 2 + i) * u * 2, flameY + 3 + u * 15, 24 + (hash(i, 63) - 0.5) * 3);
    }
    embers.needsUpdate = true;
    for (let i = 0; i < 45; i++)
      dust.setXYZ(
        i,
        (hash(i, 71) - 0.5) * 120 + Math.sin(t * 0.25 + i) * 5,
        (hash(i, 72) * 90 + t * (0.6 + hash(i, 74))) % 90,
        hash(i, 73) * 90 - 20 + Math.cos(t * 0.2 + i) * 4,
      );
    dust.needsUpdate = true;
    if (!eyes.visible && t > next) {
      eyes.position.set(
        ...[
          [5, 32, -50],
          [-9, 22, -38],
          [7, 44, -56],
        ][visits++ % 3],
      );
      eyes.visible = true;
      until = t + 2.4;
    }
    if (eyes.visible) {
      const left = until - t;
      eyes.scale.y = (left < 1.5 && left > 1.34) || left < 0.12 ? 0.12 : 1;
      if (left <= 0) {
        eyes.visible = false;
        next = t + 4 + hash(visits, 91) * 5;
      }
    }
  }
  return { animate, gear };
}

const SPOTS = [
  { at: [-23, 11, 18], w: 130, h: 136, sheet: 'equip', label: HOME.gear },
  { at: [30, 12, 8], w: 92, h: 116, shop: true, name: HOME.goShop },
];

// `api`: wallet(), account(), levels(), bag(), pay(), enter(), shop()
export function createInicio(root, api) {
  root.innerHTML = `<canvas></canvas><div class="sombra"></div><div class="lua"></div><div class="tags"></div>
    <div class="topo"><div class="ouro"><small>${HOME.gold}</small><b></b></div>
      <button class="ajustes">${SETTINGS.open}</button>
      <button class="divida"><small>${HOME.parcel}</small><b></b><span class="prazo"></span><span class="total"></span></button></div>
    <h1>${TITLE[0] + TITLE.slice(1).toLowerCase()}<small>${HOME.subtitle}</small><em>${HOME.demo}</em></h1>
    <div class="rodape"><div class="seletor"><button class="ant" aria-label="${HOME.prev}">‹</button><button class="escolher">${HOME.choose}<small></small></button><button class="prox" aria-label="${HOME.next}">›</button></div>
      <button class="entrar">${ENTER}</button></div>
    <div class="folha" hidden></div>`;
  const $ = selector => root.querySelector(selector);
  const canvas = $('canvas');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(1.5, devicePixelRatio || 1));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x05060c);
  scene.fog = new THREE.Fog(0x050407, 172, 262);
  const camera = new THREE.PerspectiveCamera(50, 1, 1, 600);
  const { animate, gear } = buildScene(scene, mat);

  let sheet = null,
    mine = 0,
    running = false;

  function header() {
    const d = api.account();
    $('.ouro b').textContent = grams(api.wallet());
    $('.divida b').textContent = grams(d.due);
    $('.prazo').textContent = HOME.deadline(d.left);
    $('.total').textContent = HOME.total(d.total);
    $('.divida').classList.toggle('pronta', api.wallet() >= d.due);
  }

  function panel() {
    const box = $('.folha');
    box.hidden = !sheet;
    if (!sheet) return;
    if (sheet === 'minas') {
      box.innerHTML = `<h2>${HOME.choose}</h2>${HOME.mines.map(m => `<div class="linha${m.open ? ' aberta' : ''}"><b>${m.name}</b><small>${m.note}</small></div>`).join('')}`;
    } else if (sheet === 'equip') {
      const icons = icones(mat),
        levels = api.levels(),
        bag = api.bag(),
        d = api.account();
      const tool = (id, taken) => {
        const level = levels[id],
          note = taken || (level === 2 ? HOME.best : HOME.better(PRICES[id]));
        return `<div class="ferr"><img src="${icons[level === 2 ? id : id + '1']}" alt=""><div><b>${HOME.tools[id][level - 1]}</b><small>${note}</small></div></div>`;
      };
      const ids = Object.keys(bag).filter(id => bag[id]);
      box.innerHTML = `<h2>${HOME.gear}</h2>${tool('lampiao', d.strikes >= 2 && HOME.taken.lampiao)}${tool('picareta', d.strikes >= 1 && HOME.taken.picareta)}
        <h3>${HOME.items}</h3><div class="bolsa">${[0, 1, 2, 3]
          .map(i => {
            const id = ids[i];
            return `<div class="slot${id ? '' : ' vazio'}">${id ? `<img src="${icons[id]}" alt="${id}"><em>${bag[id]}</em>` : ''}</div>`;
          })
          .join('')}</div>`;
    } else {
      const d = api.account(),
        missing = d.due - api.wallet();
      box.innerHTML = `${ledger()}<button class="main pagar"${missing > 0 ? ' disabled' : ''}>${missing > 0 ? HOME.missing(missing) : HOME.pay(d.due)}</button>`;
      box.querySelector('.pagar').onclick = () => api.charge();
    }
    box.insertAdjacentHTML('beforeend', `<button class="volta">${HOME.back}</button>`);
    box.querySelector('.volta').onclick = () => open(null);
  }
  // a folha sobe com as coisas chegando uma a uma, e desce ao fechar
  let closing = null;
  function open(name) {
    const box = $('.folha');
    closing?.cancel();
    closing = null;
    root.classList.toggle('com-folha', !!name);
    if (name) {
      sheet = name;
      panel();
      box.classList.remove('abrindo');
      void box.offsetWidth; // recomeça a animação
      box.classList.add('abrindo');
      [...box.querySelectorAll('h2,h3,.ferr,.slot,.linha,.ledger,.main')].forEach((el, i) => el.style.setProperty('--i', i));
      return;
    }
    closing = box.animate([{ translate: '0 0' }, { translate: '0 100%' }], { duration: 220, easing: 'ease-in', fill: 'forwards' });
    closing.onfinish = () => {
      sheet = null;
      panel();
      closing.cancel();
      closing = null;
    };
  }

  function choose(step) {
    mine = (mine + step + HOME.mines.length) % HOME.mines.length;
    const m = HOME.mines[mine];
    $('.escolher small').textContent = m.open ? m.name : `${m.name} · ${HOME.locked}`;
    $('.entrar').disabled = !m.open;
  }
  $('.ant').onclick = () => choose(-1);
  $('.prox').onclick = () => choose(1);
  $('.escolher').onclick = () => open('minas');
  $('.divida').onclick = () => open('divida');
  $('.ajustes').onclick = () => api.settings();
  $('.entrar').onclick = () => api.enter();

  function resize() {
    const W = canvas.clientWidth,
      H = canvas.clientHeight;
    if (!W || !H) return;
    const aspect = W / H;
    renderer.setSize(W, H, false);
    camera.aspect = aspect;
    camera.position.set(0, 60, 168);
    // olhando um pouco mais baixo, o equipamento sobe e não encosta na escolha de mina
    camera.lookAt(0, H < 680 ? 16 : 26, -10);
    camera.fov = (2 * Math.atan(Math.max(0.4, 0.272 / aspect)) * 180) / Math.PI;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    const tags = $('.tags');
    tags.replaceChildren();
    for (const spot of SPOTS) {
      const p = new V(...spot.at).project(camera),
        button = document.createElement('button');
      button.className = 'lugar';
      button.style.width = spot.w + 'px';
      button.style.height = spot.h + 'px';
      button.style.left = Math.max(spot.w / 2, Math.min(W - spot.w / 2, ((p.x + 1) / 2) * W)) + 'px';
      button.style.top = ((1 - p.y) / 2) * H + 'px';
      if (spot.label) button.innerHTML = `<span>${spot.label}</span>`;
      button.setAttribute('aria-label', spot.name || spot.label);
      button.onclick = () => (spot.shop ? api.shop(button) : open(spot.sheet));
      tags.append(button);
    }
  }
  addEventListener('resize', () => running && resize());

  function frame(now) {
    if (!running) return;
    requestAnimationFrame(frame);
    animate(now / 1000);
    renderer.render(scene, camera);
  }

  return {
    show() {
      root.hidden = false;
      running = true;
      sheet = null;
      closing?.cancel();
      root.classList.remove('com-folha');
      $('.folha').classList.remove('abrindo');
      const levels = api.levels();
      for (const id of ['lampiao', 'picareta']) gear[id].forEach((model, i) => (model.visible = levels[id] === i + 1));
      header();
      panel();
      choose(0);
      resize();
      requestAnimationFrame(frame);
    },
    hide() {
      running = false;
      root.hidden = true;
    },
  };
}
