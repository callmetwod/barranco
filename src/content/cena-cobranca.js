// A cobrança: o seco estende a mão, puxa a balança e, se o ouro não pesa, pede uma coisa.
// Conteúdo do jogo: não é coberto pela licença MIT (veja LICENSE-CONTEUDO.md).
import { voxelize, mesh } from '../voxel.js';
import { createVendeiro } from './vendeiro.js';
import { itens, nivel1, saquinho, maoQueEntrega } from './modelos.js';
import { CHARGE, grams } from './textos.js';
import { initAudio, loadSounds, speak, hasSound } from '../audio.js';
import { VOICE, CENA, cena } from './sons.js';

const V = THREE.Vector3;
const clamp = k => Math.max(0, Math.min(1, k));
const ease = k => {
  k = clamp(k);
  return k * k * (3 - 2 * k);
};
const span = (t, a, b) => ease((t - a) / (b - a));
const mix = (a, b, k) => a + (b - a) * k;
// sobe entre a e b, volta entre c e d
const held = (p, a, b, c, d) => span(p, a, b) * (1 - span(p, c, d));

// de perto para cobrar; recua quando a balança entra
const NEAR = { pos: [0, 70, 172], look: [0, 37, 0], h: 43, w: 34 },
  FAR = { pos: [0, 80, 195], look: [0, 35, 0], h: 47, w: 42 };
const HAND = new V(9, 33, 52), // palma aberta esperando
  REST = new V(27, 9, 58), // onde ele larga o saquinho
  POUR = new V(27, 55, 44), // despejando no prato
  GRIP = new V(-1.5, -12, 6),
  TILT = 0.24;

export function createCobranca(root, api) {
  root.innerHTML = `<header><span class="titulo"></span><span class="valor"></span><span class="nota"></span></header>
    <div class="cena"><canvas></canvas><div class="fala"></div></div>
    <footer><button class="main"></button><button class="voltar">${CHARGE.back}</button></footer>`;
  const $ = selector => root.querySelector(selector);
  const canvas = $('canvas');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(1.5, devicePixelRatio || 1));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x030202);
  scene.fog = new THREE.Fog(0x030202, 190, 330);
  const { pose, mat, cam } = createVendeiro(scene);

  // parede de tábuas no fundo, bem apagada
  const planks = [0x2c1a0d, 0x21130a, 0x341f10].map(color => new THREE.MeshLambertMaterial({ color }));
  for (let i = -8; i < 24; i++) {
    const plank = new THREE.Mesh(new THREE.BoxGeometry(13, 190, 3), planks[(i + 9) % 3]);
    plank.position.set(-105 + i * 14, 60, -38);
    plank.receiveShadow = true;
    scene.add(plank);
  }

  // modelo centrado, com a base no zero
  function object(list, scale) {
    const model = mesh(voxelize(list, 66), 48, mat);
    model.castShadow = model.receiveShadow = true;
    const box = new THREE.Box3().setFromObject(model),
      center = box.getCenter(new V());
    model.position.set(-center.x, -box.min.y, -center.z);
    const inner = new THREE.Group(),
      outer = new THREE.Group();
    inner.add(model);
    inner.scale.setScalar(scale);
    outer.add(inner);
    scene.add(outer);
    return outer;
  }
  // ferramenta ou lampião que vai para o prato
  function offering(list, flat) {
    const model = mesh(voxelize(list, 66), 48, mat);
    model.castShadow = true;
    const inner = new THREE.Group(),
      outer = new THREE.Group();
    inner.add(model);
    if (flat) {
      model.rotation.x = -Math.PI / 2;
      inner.rotation.y = -Math.PI / 2 + 0.2;
    }
    inner.scale.setScalar(0.4);
    const box = new THREE.Box3().setFromObject(inner),
      center = box.getCenter(new V());
    inner.position.set(-center.x, -box.min.y, -center.z);
    outer.add(inner);
    outer.visible = false;
    scene.add(outer);
    return outer;
  }
  const things = {
    picareta: [offering(nivel1.picareta, true), offering(itens.picareta, true)],
    lampiao: [offering(nivel1.lampiao), offering(itens.lampiao)],
  };
  const pouch = object(saquinho, 0.68);
  const pouchLight = new THREE.PointLight(0xffc27a, 0.5, 45);
  pouchLight.position.set(-6, 24, 18);
  pouch.add(pouchLight);
  const giver = mesh(voxelize(maoQueEntrega, 66), 48, mat);
  giver.scale.setScalar(0.55);
  scene.add(giver);

  // balança grande
  const brass = new THREE.MeshLambertMaterial({ color: 0x8a6a2e }),
    brassDark = new THREE.MeshLambertMaterial({ color: 0x6d5222 }),
    lead = new THREE.MeshLambertMaterial({ color: 0x4a4d55 });
  const box = (w, h, d, material) => {
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    b.castShadow = b.receiveShadow = true;
    return b;
  };
  const scales = new THREE.Group(),
    beam = new THREE.Group();
  const post = box(3, 30, 3, brass),
    foot = box(16, 2.5, 10, brassDark);
  post.position.y = 15;
  foot.position.y = 1.2;
  beam.position.y = 31;
  beam.add(box(40, 2, 2, brass));
  const pans = [-1, 1].map(side => {
    const pan = new THREE.Group();
    for (const dx of [-6, 6]) {
      const wire = box(0.6, 14.5, 0.6, brass);
      wire.position.set(dx / 2, -7, 0);
      wire.rotation.z = dx > 0 ? 0.4 : -0.4;
      pan.add(wire);
    }
    const plate = box(15, 1.6, 12, brass);
    plate.position.y = -14;
    pan.add(plate);
    pan.position.x = side * 20;
    beam.add(pan);
    return pan;
  });
  for (const [w, h, y] of [
    [9, 7, 4],
    [4, 2, 8.5],
    [6, 1.5, 10],
  ]) {
    const weight = box(w, h, w * 0.8, lead);
    weight.position.y = y - 13.5;
    pans[0].add(weight);
  }
  const nuggets = [0xe0b02c, 0xffd35a, 0xb98a1a].map(color => new THREE.MeshLambertMaterial({ color, emissive: 0x4a3000 }));
  const heap = Array.from({ length: 60 }, (_, i) => {
    const nugget = box(2.3, 2.3, 2.3, nuggets[i % 3]);
    const row = i < 30 ? 0 : i < 48 ? 1 : 2,
      k = i - [0, 30, 48][row],
      cols = [6, 6, 4][row];
    nugget.userData.at = new V((k % cols) * 2.2 - (cols - 1) * 1.1, -12.2 + row * 2.1, Math.floor(k / cols) * 2.2 - [4.4, 2.2, 1.1][row]);
    nugget.rotation.y = i;
    pans[1].add(nugget);
    return nugget;
  });
  scales.add(post, foot, beam);
  scales.position.set(0, 8.5, 44);
  scene.add(scales);
  const spot = new THREE.SpotLight(0xffb060, 0.9, 260, 0.35, 0.8, 1);
  spot.position.set(0, 110, 110);
  spot.target.position.set(0, 14, 45);
  scene.add(spot, spot.target);

  let S = null,
    running = false;

  function camera(k, m) {
    const W = canvas.clientWidth,
      H = canvas.clientHeight;
    if (!W || !H) return;
    renderer.setSize(W, H, false);
    cam.aspect = W / H;
    const far = 1 - k,
      pos = new V(...NEAR.pos).lerp(new V(...FAR.pos), m),
      look = new V(...NEAR.look).lerp(new V(...FAR.look), m);
    pos.y += far * 12;
    pos.z += far * 70;
    cam.position.copy(pos);
    cam.lookAt(look);
    const half = Math.max(mix(NEAR.h, FAR.h, m), mix(NEAR.w, FAR.w, m) / cam.aspect);
    cam.fov = (2 * Math.atan(half / pos.distanceTo(look)) * 180) / Math.PI;
    cam.updateProjectionMatrix();
  }

  let voice = null,
    next = null, // fala esperando o som ficar pronto
    since = 0;
  // batem na porta até alguém atender
  let knocking = 0,
    knocked = 0;
  function answer() {
    clearInterval(knocking);
    knocking = 0;
  }
  function knock() {
    if (!hasSound('batida') || performance.now() - knocked < 3200) return false;
    knocked = performance.now();
    cena.knock();
    return true;
  }

  function hush() {
    voice?.stop();
    voice = next = null;
  }
  function say(text, id) {
    const el = $('.fala');
    if (el.textContent === text) return;
    hush();
    next = id ? `seco-${id}` : null;
    since = performance.now();
    el.style.visibility = next ? 'hidden' : 'visible';
    el.textContent = text;
    el.classList.remove('nova');
    void el.offsetWidth;
    el.classList.add('nova');
  }
  function button(text, off) {
    const b = $('.main');
    if (b.textContent !== text) b.textContent = text;
    b.disabled = !!off;
  }
  const show = (title, value, note) => {
    $('.titulo').textContent = title;
    $('.valor').textContent = value;
    $('.nota').textContent = note;
  };

  // grava o resultado e mostra o que aconteceu
  function finish() {
    S.done = true;
    const { due, short, held: purse, item, strikes } = S.charge;
    const result = api.collect();
    say(CHARGE.lines.done, 'feito');
    button(CHARGE.done, false);
    if (short) {
      const note = item === 'tudo' ? CHARGE.restart : purse ? CHARGE.withGold(purse) : '';
      show(CHARGE.took, CHARGE.items[item].name, note);
    } else if (result.result === 'free') show(CHARGE.free, grams(due), '');
    else show(CHARGE.paid, grams(due), (strikes && CHARGE.returned[strikes - 1]) || CHARGE.next(result.due, result.left));
  }

  $('.main').onclick = () => {
    if (S.gate) {
      // recarregou a página e atendeu de primeira: a batida ainda não tinha tocado
      const wait = knocked > S.since ? 0 : 1300;
      answer();
      button('Atender', true);
      setTimeout(
        () => {
          knock();
          setTimeout(start, wait);
        },
        wait ? 150 : 0,
      );
      return;
    }
    if (S.done) return api.leave();
    initAudio(); // recarregou a página: o toque libera o som
    if (!S.paid) {
      S.paid = performance.now();
      $('.voltar').hidden = true;
      button('…', true);
    } else if (S.asked && !S.gave) {
      S.gave = performance.now();
      button('…', true);
    }
  };
  $('.voltar').onclick = () => api.leave();

  const rightPan = () => 39.5 - 13.2 + 20 * Math.sin(beam.rotation.z);
  function frame(now) {
    if (!running) return;
    requestAnimationFrame(frame);
    const { due, have, short, item } = S.charge;
    const t = (now - S.t0) / 1000,
      p = S.paid ? ((now - S.paid) / 1000) * 1.15 : 0,
      q = S.gave ? (now - S.gave) / 1000 : 0,
      share = have / due;
    const m = span(p, 1.9, 3.2);
    camera(1 - (1 - clamp(t / 1.6)) ** 3, m);
    canvas.style.opacity = span(t, 0.15, 1.3);
    // o botão só vale depois de um respiro: ele aparece sozinho, debaixo do dedo
    if (!S.paid && t > 1.2) $('.main').disabled = false;
    pouch.visible = giver.visible = false;
    pouch.rotation.z = 0;
    spot.intensity = mix(0.5, 1.3, m);
    let extra = { arm: 1, to: HAND.clone(), k: span(t, 1.2, 2.2), fingers: -0.3 };
    scales.visible = p > 2;
    scales.position.x = mix(-110, 0, span(p, 2.25, 3.2));
    let weight = 0;

    if (S.paid) {
      if (p < 1.15) {
        // a sua mão põe o saquinho na palma dele
        const rise = span(p, 0, 0.7);
        const at = new V(22, -8, 96).lerp(HAND.clone().add(new V(-1, -8, 5)), rise);
        pouch.visible = giver.visible = true;
        pouch.position.copy(at);
        giver.position.copy(at);
        giver.position.y -= 2 + span(p, 0.85, 1.4) * 38;
        giver.position.z += span(p, 0.85, 1.4) * 40;
        extra = { arm: 1, to: HAND, k: 1, fingers: -0.3 + span(p, 0.75, 1) };
      } else if (p < 2.1) {
        // leva o saco até o canto do balcão
        const down = span(p, 1.15, 1.7);
        pouch.visible = true;
        pouch.position
          .copy(HAND)
          .add(new V(-1, -8, 5))
          .lerp(REST, down);
        giver.visible = p < 1.4;
        giver.position.copy(HAND).add(new V(-1, -10 - span(p, 0.85, 1.4) * 38, 5 + span(p, 0.85, 1.4) * 40));
        extra = {
          arm: 1,
          to: HAND.clone().lerp(REST.clone().sub(GRIP), down),
          k: 1 - span(p, 1.75, 2.1),
          fingers: 0.7 * (1 - span(p, 1.65, 1.85)),
        };
      } else if (p < 3.6) {
        // puxa a balança para o meio do balcão
        pouch.visible = true;
        pouch.position.copy(REST);
        extra = {
          arm: 0,
          to: new V(scales.position.x - 6, 24, 46),
          k: held(p, 2.05, 2.35, 3.25, 3.6),
          fingers: 0.6 * held(p, 2.25, 2.4, 3.2, 3.35),
        };
      } else if (p < 6.5) {
        // pega o saco e despeja
        const lift = span(p, 4, 4.7),
          at = REST.clone().lerp(POUR, lift);
        at.y += Math.sin(lift * Math.PI) * 8;
        pouch.visible = p < 6.15;
        pouch.position.copy(at);
        pouch.rotation.z = 2.1 * span(p, 4.5, 4.95);
        extra = { arm: 1, to: at.clone().sub(GRIP), k: held(p, 3.6, 4, 5.9, 6.45), fingers: 0.75 };
      } else extra = null;

      const shown = Math.round(heap.length * share * span(p, 4.75, 5.95));
      heap.forEach((nugget, i) => {
        nugget.visible = i < shown;
        const fall = clamp((p - 4.75 - (i / (heap.length * share)) * 1.1) / 0.26);
        nugget.position.copy(nugget.userData.at);
        nugget.position.y += (1 - fall * fall) * 22;
      });
      weight = share * span(p, 4.75, 5.95);
      if (shown > S.shown && now - S.clink > 70) {
        S.clink = now;
        S.shown = shown;
        cena.nugget();
      }

      if (p > 1.5 && p < 6.6) say(CHARGE.lines.weigh, 'pesar');
      if (p > 6.6 && !S.done) {
        if (!short) finish();
        else if (!S.asked) {
          S.asked = true;
          say(CHARGE.items[item].line, item);
          button(CHARGE.items[item].button, false);
          $('.nota').textContent = CHARGE.missing(due - have);
        }
      }
    } else heap.forEach(nugget => (nugget.visible = false));

    if (S.gave) {
      // a sua mão põe no prato o que ele pediu
      const go = span(q, 0, 0.9),
        set = span(q, 0.9, 1.3),
        leave = span(q, 1.45, 2.1);
      weight += (1 - share) * span(q, 1.2, 1.5);
      const levels = api.levels();
      const offered = (item === 'tudo' ? ['picareta', 'lampiao'] : [item]).map(id => [id, things[id][levels[id] - 1]]);
      for (const [id, thing] of offered) {
        const lamp = id === 'lampiao';
        const over = new V(lamp && item === 'tudo' ? 22 : lamp ? 20 : 14.5, rightPan() + 16, lamp ? 46 : 52),
          at = new V(14, -8, 110).lerp(over, go);
        at.y = mix(at.y, rightPan() + 2.5, set);
        thing.visible = true;
        thing.position.copy(at);
        thing.scale.setScalar(mix(1, lamp ? (item === 'tudo' ? 1.1 : 1.3) : 0.95, go));
        // a picareta fica de viés, para a cabeça dela aparecer
        if (!lamp) thing.rotation.set(0, 0.75 * go, 0.16 * go);
        giver.visible = q < 2.1;
        giver.position.copy(at).add(new V(3, -3 - leave * 40, 5 + leave * 45));
      }
      if (q > 2.3 && !S.done) finish();
    }

    beam.rotation.z += (TILT * (1 - weight) - beam.rotation.z) * 0.12;
    pans.forEach(pan => (pan.rotation.z = -beam.rotation.z));
    // primeiro bate no balcão, depois fica te encarando de cabeça erguida
    if (next && t > 0.9 && (voice = speak(next))) next = null;
    // a legenda entra com a voz; sem som, entra sozinha depois de um instante
    if (!next || now - since > 1800) $('.fala').style.visibility = 'visible';

    // cada barulho no instante em que a coisa acontece
    const once = (key, when, sound) => {
      if (when && !S.did[key]) {
        S.did[key] = true;
        sound();
      }
    };
    once('slam', t > 1.55, cena.slam);
    once('give', p > 0.7, () => cena.pouch(0.8));
    once('rest', p > 1.7, () => cena.pouch(0.5));
    once('drag', p > 2.25, cena.drag);
    once('weigh', p > 4.9, () => cena.creak(0));
    once('put', q > 1.25, () => {
      cena.drop();
      cena.creak(1);
    });
    const talk = voice ? voice.level() * 4 : 0;
    pose('cobra', t < 0.5 ? 0 : t < 3 ? t - 0.5 : 2.5 + Math.sin(t * 0.9) * 0.4, extra, voice || t > 3 ? talk : undefined);
    renderer.render(scene, cam);
  }

  function start() {
    root.classList.remove('porta');
    running = true;
    S = { charge: api.charge(), t0: performance.now(), paid: 0, gave: 0, asked: false, done: false, did: {}, shown: 0, clink: 0 };
    const { due, held: purse, early } = S.charge;
    show(early ? CHARGE.early : CHARGE.title, '', '');
    // quanto deve e quanto tem, um embaixo do outro, sem adivinhação
    $('.valor').innerHTML = [
      [CHARGE.owe, due],
      [CHARGE.have, purse],
    ]
      .map(([name, value], i) => `<span class="conta${i && S.charge.short ? ' pouco' : ''}"><small>${name}</small>${grams(value)}</span>`)
      .join('');
    $('.voltar').hidden = !early;
    $('.fala').textContent = '';
    say(early ? CHARGE.lines.early : CHARGE.lines.due, early ? 'adiantado' : 'venceu');
    button(S.charge.short ? CHARGE.less : CHARGE.pay(due), true);
    initAudio();
    loadSounds([...VOICE, ...CENA]);
    beam.rotation.z = TILT;
    for (const pair of Object.values(things)) for (const thing of pair) thing.visible = false;
    requestAnimationFrame(frame);
  }

  return {
    show() {
      root.hidden = false;
      initAudio();
      loadSounds(CENA);
      // pagando adiantado, é você quem vai até ele; no fim do prazo, é ele que bate
      if (api.charge().early) return start();
      S = { gate: true, since: performance.now() };
      root.classList.add('porta');
      $('.voltar').hidden = true;
      show('', '', '');
      say('Bateram na porta.');
      button('Atender', false);
      answer();
      knocking = setInterval(knock, 200);
    },
    hide() {
      answer();
      hush();
      running = false;
      root.hidden = true;
    },
  };
}
