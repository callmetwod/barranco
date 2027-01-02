// A loja: o seco atrás do balcão, as prateleiras, a balança e o pagamento em saquinho.
// Conteúdo do jogo: não é coberto pela licença MIT (veja LICENSE-CONTEUDO.md).
import { voxelize, mesh } from '../voxel.js';
import { itens, saquinho, maoQueEntrega, slab, ell, cap, drum, paint, grime } from './modelos.js';
import { createVendeiro, DUR } from './vendeiro.js';
import { icones } from './icones.js';
import { SHOP, grams } from './textos.js';
import { PRICES } from '../config.js';

const V = THREE.Vector3;
const IDS = ['lampiao', 'bombinha', 'remedio', 'picareta'];
const SHELF = { lampiao: [-45, 56, -19], bombinha: [-46, 30, -19], remedio: [46, 30, -19], picareta: [42.5, 56, -19] };
const MESA = [-7, 9.5, 51],
  BAL = [22, 8.5, 37];
const PAN = [BAL[0] + 9, 16.5, BAL[2]]; // prato onde vai o saquinho
const GRIP = new V(-1.5, -12, 6); // onde o saco fica em relação ao punho do vendeiro

const clamp = k => Math.max(0, Math.min(1, k));
const ease = k => {
  k = clamp(k);
  return k * k * (3 - 2 * k);
};
const span = (t, a, b) => ease((t - a) / (b - a));
const hash = (a, b) => {
  const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return s - Math.floor(s);
};

function buildScene(scene, mat) {
  const add = (object, parent = scene) => {
    parent.add(object);
    return object;
  };
  const box = (w, h, d, material) => {
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    b.castShadow = true;
    return b;
  };
  const lambert = color => new THREE.MeshLambertMaterial({ color });
  // um objeto que se pega: cubinho de 0,76 cm, com a base no zero
  const object = (list, scale = 0.5) => {
    const model = mesh(voxelize(list, 66), 48, mat);
    model.castShadow = model.receiveShadow = true;
    const bounds = new THREE.Box3().setFromObject(model),
      center = bounds.getCenter(new V());
    model.position.set(-center.x, -bounds.min.y, -center.z);
    const inner = new THREE.Group(),
      outer = new THREE.Group();
    inner.add(model);
    inner.scale.setScalar(scale);
    outer.add(inner);
    outer.userData.h = (bounds.max.y - bounds.min.y) * scale;
    return add(outer);
  };
  const models = Object.fromEntries(IDS.map(id => [id, object(itens[id], id === 'picareta' ? 0.45 : 0.5)]));
  models.picareta.children[0].rotation.y = 0.15;

  // picuá em cima do balcão
  const picua = object([
    drum(0, 22, 7, 0xb89a4a),
    ell([0, 22, 0], [7, 5, 7], 0xb89a4a),
    drum(25, 31, 3, 0x8a8f96),
    drum(31, 35, 4, 0x8a1c12),
    ell([0, 8, 0], [7.6, 9, 7.6], 0xe0b02c),
  ]);
  picua.position.set(36, 8.5, 56);

  // balança de dois pratos: o peso da mercadoria de um lado, o saco do outro
  const iron = lambert(0x8a6a2e),
    scales = add(new THREE.Group()),
    beam = new THREE.Group();
  const post = box(2, 13, 2, iron),
    base = box(9, 1.5, 6, iron);
  post.position.y = 6.5;
  base.position.y = 0.7;
  beam.position.y = 13.5;
  beam.add(box(19, 1, 1, iron));
  const pans = [-1, 1].map(side => {
    const group = new THREE.Group(),
      wire = box(0.4, 6, 0.4, iron),
      plate = box(7, 1, 6, iron);
    wire.position.y = -3;
    plate.position.y = -6;
    group.add(wire, plate);
    group.position.x = side * 9;
    beam.add(group);
    return group;
  });
  const weight = box(3.5, 3, 3, lambert(0x55585e));
  weight.position.y = -4;
  pans[0].add(weight);
  scales.add(post, base, beam);
  scales.position.set(...BAL);

  for (const [x, y] of [
    [-46, 55],
    [-46, 29],
    [46, 55],
    [46, 29],
  ]) {
    const shelf = box(18, 2, 14, lambert(0x2a1809));
    shelf.position.set(x, y, -20);
    shelf.receiveShadow = true;
    add(shelf);
  }

  const fill = new THREE.PointLight(0xffb362, 0.45, 170);
  fill.position.set(10, 50, 80);
  add(fill);

  // pano e foco de luz onde o item pousa
  const cloth = add(new THREE.Group());
  for (const [w, h, d, color] of [
    [30, 0.8, 24, 0x3c0f0a],
    [26, 1, 20, 0x571a10],
  ]) {
    const layer = box(w, h, d, lambert(color));
    layer.position.y = h / 2;
    layer.receiveShadow = true;
    cloth.add(layer);
  }
  cloth.position.set(MESA[0], 8.5, MESA[2]);
  const spot = new THREE.SpotLight(0xffc27a, 0, 200, 0.3, 0.7, 1);
  spot.position.set(-14, 80, 90);
  spot.target.position.set(-8, 12, 50);
  spot.castShadow = true;
  spot.shadow.bias = -0.002;
  scene.add(spot, spot.target);

  // a picareta se mostra deitada na mesa
  const flat = (() => {
    const model = mesh(voxelize(itens.picareta, 66), 48, mat);
    model.castShadow = model.receiveShadow = true;
    const inner = new THREE.Group(),
      outer = new THREE.Group();
    model.rotation.x = -Math.PI / 2;
    inner.add(model);
    inner.rotation.y = -Math.PI / 2 + 0.22;
    inner.scale.setScalar(0.45);
    outer.add(inner);
    const bounds = new THREE.Box3().setFromObject(inner),
      center = bounds.getCenter(new V());
    inner.position.set(-center.x, -bounds.min.y, -center.z);
    outer.scale.setScalar(1.08);
    outer.position.set(...MESA);
    outer.visible = false;
    return add(outer);
  })();

  const pouch = object(saquinho, 0.68);
  const pouchLight = new THREE.PointLight(0xffc27a, 0.55, 45);
  pouchLight.position.set(-6, 24, 18);
  pouch.add(pouchLight);
  const giver = (() => {
    const model = mesh(voxelize(maoQueEntrega, 66), 48, mat);
    model.scale.setScalar(0.5);
    return add(model);
  })();
  pouch.visible = giver.visible = false;

  // parede dos fundos: tábuas, pregos e tralha de garimpo (fundo, cubo de 3,4 cm)
  const tones = [0x5a3a20, 0x452a14, 0x6a4626, 0x3a2210, 0x533a24],
    planks = [];
  for (let i = -8; i < 24; i++) {
    const x = -105 + i * 14;
    planks.push(slab([x, 60, 0], [12.5, 180, 3.4], tones[Math.floor(hash(i, 1) * 5)]), slab([x + 7, 60, -3], [3, 180, 3], 0x100804));
    for (const y of [12, 96]) planks.push(paint(slab([x, y + hash(i, y) * 6, 0], [3, 3, 9], 0x6a5a4a)));
  }
  planks.push(
    slab([0, 100, 3], [440, 8, 3.4], 0x24160b),
    slab([0, 12, 3], [440, 6, 3.4], 0x24160b),
    grime(0x1b1008, 5, 0.16, 7),
    grime(0x50361f, 8, 0.07, 3),
  );
  const wall = mesh(voxelize(planks, 100 / 3.4), 64, mat);
  wall.position.z = -36;
  wall.receiveShadow = true;
  add(wall);

  const prop = (list, position) => {
    const model = mesh(voxelize(list, 100 / 1.7), 48, mat);
    model.position.set(...position);
    model.castShadow = model.receiveShadow = true;
    add(model);
  };
  const ring = (R, r, col, z = 0) => ({
    col,
    min: [-R - r, -R - r, z - r],
    max: [R + r, R + r, z + r],
    f: (x, y, zz) => (Math.hypot(x, y) - R) ** 2 + (zz - z) ** 2 <= r * r,
  });
  const disc = (R, col, z, h) => ({
    col,
    min: [-R, -R, z - h],
    max: [R, R, z + h],
    f: (x, y, zz) => x * x + y * y <= R * R && Math.abs(zz - z) <= h,
  });
  prop(
    [disc(12, 0x4a3a2a, 0, 1.6), ring(12, 1.8, 0x6d5a44, 1), paint(disc(5, 0x2a1c10, 1, 3)), grime(0x6a2a10, 4, 0.18, 3)],
    [-22, 111, -31],
  );
  prop([ring(8, 1.5, 0x8a6a3a), ring(5.5, 1.4, 0x7a5a30, 1.5), cap([7, -4, 1], [10, -20, 1], 1.4, 1.4, 0x8a6a3a)], [20, 112, -31]);
  prop(
    [
      cap([0, -24, 0], [0, 14, 0], 1.5, 1.5, 0x6a4222),
      slab([0, 18, 0], [11, 11, 2], 0x6d7078),
      cap([-4, -25, 0], [4, -25, 0], 1.6, 1.6, 0x6a4222),
      grime(0x7a3c1c, 6, 0.25, 3),
    ],
    [-30, 62, -31],
  );
  prop(
    [
      slab([0, 0, 0], [17, 22, 1.6], 0x9a8a66),
      ...[6, 2, -2, -6].map((y, i) => paint(slab([i % 2, y, 0], [11 - i, 1.7, 5], 0x3a2a1a))),
      paint(slab([0, 9, 0], [4, 2, 5], 0x8a1c12)),
      grime(0x6a5a3a, 2, 0.2, 2),
    ],
    [29, 66, -32],
  );
  const back = new THREE.PointLight(0xff8a30, 0.9, 130),
    back2 = new THREE.PointLight(0xffa04a, 0.55, 120);
  back.position.set(34, 78, -12);
  back2.position.set(-36, 30, -12);
  scene.add(back, back2);

  return { models, flat, beam, pans, spot, pouch, giver };
}

// `api`: wallet(), levels(), bag(), owned(id), buy(id), leave()
export function createLoja(root, api) {
  root.innerHTML = `<div class="loja-topo"><button class="ouro"><small>${SHOP.purse}</small><b></b></button></div>
    <div class="loja-cena"><canvas></canvas><div class="tags"></div><div class="fala" role="status"></div></div>
    <div class="loja-painel"></div>`;
  const $ = selector => root.querySelector(selector);
  const canvas = $('canvas');
  const renderer = new THREE.WebGLRenderer({ antialias: true, canvas });
  renderer.setPixelRatio(Math.min(1.5, devicePixelRatio || 1));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x050302);
  scene.fog = new THREE.Fog(0x050302, 190, 300);
  const vendeiro = createVendeiro(scene);
  const { mat, cam, pose } = vendeiro;
  const stage = buildScene(scene, mat);
  const { models, flat, beam, pans, spot, pouch, giver } = stage;
  const icons = icones(mat);

  const S = { shown: 0, sel: null, flight: 0, paying: 0, mode: 'parado', t: 0, arriving: null, running: false };
  let hush = 0,
    last = 0;
  const say = (text, mode = 'fala') => {
    const line = $('.fala');
    line.textContent = text;
    line.classList.add('ve');
    Object.assign(S, { mode, t: 0 });
    clearTimeout(hush);
    hush = setTimeout(() => line.classList.remove('ve'), 3800);
  };
  const hud = () => ($('.ouro b').textContent = grams(S.shown));
  const sold = id => api.owned(id) || S.arriving === id;

  function panel() {
    const box = $('.loja-painel');
    if (!S.sel) {
      const bag = api.bag(),
        levels = api.levels();
      const slots = IDS.map(id => {
        const n = levels[id] ? levels[id] - 1 : bag[id];
        const shown = n && S.arriving !== id;
        return `<div class="slot${shown ? ' cheio' : ''}" data-id="${id}">${shown ? `<img src="${icons[id]}" alt="${SHOP.items[id].name}">` : ''}${shown && id in bag ? `<em>${n}</em>` : ''}</div>`;
      }).join('');
      box.innerHTML = `<div class="bolsa">${slots}</div><button class="main sair">${SHOP.back}</button>`;
      box.querySelector('.sair').onclick = api.leave;
      return;
    }
    const item = SHOP.items[S.sel],
      price = PRICES[S.sel],
      missing = price - api.wallet();
    box.innerHTML = `<div class="carta"><img src="${icons[S.sel]}" alt=""><div><h2>${item.name}</h2><p>${item.effect}</p></div><strong>${grams(price)}</strong></div>
      <div class="linha"><button class="deixar">${SHOP.drop}</button><button class="main pagar${missing > 0 ? ' falta' : ''}">${missing > 0 ? SHOP.missing(missing) : SHOP.pay}</button></div>`;
    box.querySelector('.deixar').onclick = drop;
    box.querySelector('.pagar').onclick = () => (missing > 0 ? say(SHOP.broke, 'cobra') : pay());
  }
  function drop() {
    if (S.paying) return;
    S.sel = null;
    S.flight = 0;
    arrange();
    panel();
  }
  function choose(id) {
    if (S.paying || S.sel === id || sold(id)) return;
    S.sel = null;
    arrange();
    Object.assign(S, { sel: id, flight: 0 });
    say(SHOP.items[id].pitch);
    panel();
    labels();
  }
  // um toque paga: o saquinho vai da sua mão para a balança
  function pay() {
    S.paying = performance.now();
    S.before = api.wallet();
    for (const button of root.querySelectorAll('.loja-painel button')) button.disabled = true;
    $('.pagar').textContent = SHOP.weighing;
  }
  function close() {
    const id = S.sel;
    S.paying = 0;
    pouch.visible = giver.visible = false;
    const bought = api.buy(id);
    const at = models[id].position.clone();
    at.y += 10;
    at.project(cam);
    const rect = canvas.getBoundingClientRect(),
      x = rect.left + ((at.x + 1) / 2) * rect.width,
      y = rect.top + ((1 - at.y) / 2) * rect.height;
    Object.assign(S, { sel: null, flight: 0, shown: api.wallet(), arriving: bought ? id : null });
    hud();
    arrange();
    panel();
    if (!bought) return;
    // o item voa da mesa para o inventário
    const target = root.querySelector(`.slot[data-id="${id}"]`).getBoundingClientRect(),
      image = document.createElement('img');
    image.src = icons[id];
    image.className = 'voa';
    root.append(image);
    const dx = target.left + target.width / 2 - x,
      dy = target.top + target.height / 2 - y;
    image.style.left = x + 'px';
    image.style.top = y + 'px';
    image.animate(
      [
        { transform: 'translate(-50%,-50%) scale(2)' },
        { transform: `translate(-50%,-50%) translate(${dx * 0.4}px,${dy * 0.4 - 90}px) scale(1.7)`, offset: 0.45 },
        { transform: `translate(-50%,-50%) translate(${dx}px,${dy}px) scale(1)` },
      ],
      { duration: 750, easing: 'ease-in-out', fill: 'forwards' },
    ).onfinish = () => {
      image.remove();
      S.arriving = null;
      if (!S.sel) panel();
      arrange();
      root.querySelector(`.slot[data-id="${id}"]`)?.classList.add('chegou');
    };
    say(SHOP.sold);
  }

  function arrange() {
    for (const id of IDS) {
      const model = models[id];
      model.visible = !sold(id);
      model.position.set(...SHELF[id]);
      model.rotation.set(0, id === 'picareta' ? -1 : 0, 0);
      model.scale.setScalar(1);
    }
    flat.visible = false;
    labels();
  }
  // plaquetas de preço e áreas de toque nas prateleiras
  function labels() {
    const box = $('.tags');
    box.replaceChildren();
    const W = canvas.clientWidth,
      H = canvas.clientHeight;
    if (!W) return;
    cam.updateMatrixWorld();
    const add = (position, html, kind, id) => {
      const p = new V(...position).project(cam),
        button = document.createElement('button');
      button.className = kind;
      button.innerHTML = html;
      button.setAttribute('aria-label', SHOP.items[id].name);
      button.style.left = Math.max(34, Math.min(W - 34, ((p.x + 1) / 2) * W)) + 'px';
      button.style.top = ((1 - p.y) / 2) * H + 'px';
      button.onclick = () => choose(id);
      box.append(button);
    };
    for (const id of IDS) {
      if (sold(id) || S.sel === id) continue;
      const [x, y, z] = SHELF[id];
      add([x, y - 5, z + 8], `<span>${grams(PRICES[id])}</span>`, 'preco', id);
      add([x, y + models[id].userData.h / 2, z], '', 'area', id);
    }
  }
  const DIST = 210;
  // `k` vai de 0 (na porta) a 1 (no balcão)
  function aim(k) {
    const far = 1 - k;
    cam.position.set(0, 128 + far * 26, DIST + far * 85);
    cam.lookAt(0, 38 + far * 10, 0);
    // um passo de cada lado enquanto chega
    cam.position.y += Math.sin(far * Math.PI * 4) * far * 5;
  }
  function resize() {
    const W = canvas.clientWidth,
      H = canvas.clientHeight;
    if (!W || !H) return;
    renderer.setSize(W, H, false);
    aim(1);
    cam.aspect = W / H;
    cam.fov = (2 * Math.atan(Math.max(60, 50.5 / cam.aspect) / DIST) * 180) / Math.PI;
    cam.updateProjectionMatrix();
    labels();
  }
  addEventListener('resize', () => S.running && resize());
  $('.ouro').onclick = () => say(SHOP.yourGold);

  // a entrega, em segundos: a sua mão sobe com o saco, ele pega, leva à balança e solta
  const handover = new V(15, 30, 38),
    from = new V(16, -2, 98),
    taken = handover.clone().add(GRIP),
    onPan = new V(...PAN).sub(GRIP),
    hand = new V(),
    at = new V();
  function delivery(t) {
    const rise = span(t, 0, 0.6),
      carry = span(t, 0.8, 1.55),
      back = span(t, 1.65, 2.1);
    // punho do vendeiro: vai até o saco, carrega até o prato e volta
    hand.copy(handover).lerp(onPan, carry);
    hand.y += Math.sin(carry * Math.PI) * 11;
    const reach = span(t, 0.15, 0.62) * (1 - back);
    const grip = t > 0.68 && t < 1.6 ? 0.6 : -0.25;
    pouch.visible = true;
    if (t < 0.72) at.copy(from).lerp(taken, rise);
    else if (t < 1.6) at.copy(hand).add(GRIP);
    else at.set(...PAN);
    pouch.position.copy(at);
    // a sua mão solta o saco e desce
    const leave = span(t, 0.75, 1.25);
    giver.visible = t < 1.3;
    giver.position.copy(from).lerp(taken, rise);
    giver.position.y -= 1 + leave * 34;
    giver.position.z += leave * 46;
    S.shown = Math.round(S.before - PRICES[S.sel] * span(t, 0.65, 1.7));
    hud();
    return { arm: 1, to: hand, k: reach, fingers: grip };
  }

  function frame(now) {
    if (!S.running) return;
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    S.t += dt;
    const walk = clamp((now - S.entered) / 1300);
    aim(1 - (1 - walk) ** 3);
    // o seco só repara em você quando chega
    if (!S.greeted && walk > 0.6) {
      S.greeted = true;
      if (!S.sel) say(SHOP.hello, 'olha');
    }
    if (S.mode !== 'parado' && S.t >= DUR[S.mode]) Object.assign(S, { mode: 'parado', t: 0 });
    if (S.sel) {
      S.flight = Math.min(1, S.flight + dt * 1.8);
      const k = ease(S.flight),
        model = models[S.sel],
        a = SHELF[S.sel];
      model.position.set(
        a[0] + (MESA[0] - a[0]) * k,
        a[1] + (MESA[1] - a[1]) * k + Math.sin(k * Math.PI) * 16,
        a[2] + (MESA[2] - a[2]) * k,
      );
      model.rotation.y = S.flight < 1 ? k * 0.4 : 0.4 + Math.sin(now / 1600) * 0.35;
      model.scale.setScalar(1 + 0.28 * k);
      if (S.sel === 'picareta') {
        const landed = S.flight >= 1;
        model.visible = !landed;
        flat.visible = landed;
        model.rotation.z = k * 1.5;
      }
    }
    spot.intensity += ((S.sel ? 1.5 : 0) - spot.intensity) * Math.min(1, dt * 6);
    let extra = null,
      settled = 0;
    if (S.paying) {
      const t = (now - S.paying) / 1000;
      extra = delivery(t);
      settled = span(t, 1.45, 1.75);
      if (t >= 2.75) close();
    }
    // o prato com o peso desce quando você escolhe; o saco equilibra
    const tilt = S.sel ? 0.26 * (1 - settled) : 0.03 * Math.sin(now / 900);
    beam.rotation.z += (tilt - beam.rotation.z) * Math.min(1, dt * 8);
    for (const pan of pans) pan.rotation.z = -beam.rotation.z;
    pose(S.mode, S.t, extra);
    renderer.render(scene, cam);
  }

  return {
    show() {
      root.hidden = false;
      Object.assign(S, { sel: null, flight: 0, paying: 0, arriving: null, shown: api.wallet(), running: true });
      pouch.visible = giver.visible = false;
      hud();
      panel();
      resize();
      arrange();
      $('.fala').classList.remove('ve');
      last = performance.now();
      Object.assign(S, { entered: last, greeted: false, mode: 'parado', t: 0 });
      // as plaquetas aparecem quando o passo termina
      const tags = $('.tags');
      tags.classList.remove('chegando');
      void tags.offsetWidth;
      tags.classList.add('chegando');
      aim(0);
      requestAnimationFrame(frame);
    },
    hide() {
      S.running = false;
      root.hidden = true;
      root.querySelector('.voa')?.remove();
    },
  };
}
