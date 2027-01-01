// Jeito de se mexer do Corpo-seco. Conteúdo do jogo: não é coberto pela licença MIT (veja LICENSE-CONTEUDO.md).
// Mãos e pés cravam no chão do mundo e só saem dali para dar o próximo passo (cinemática inversa),
// então o corpo se arrasta em quatro apoios sem deslizar.
import { rnd } from '../util.js';

const U = 0.0135; // unidade do modelo -> unidade do boneco
const CROUCH = 4 * U; // anda um pouco agachado, para alcançar o chão

// cada membro: peça de cima, peça de baixo, pivôs e ponta (em unidades do modelo)
const LIMBS = [
  { up: 'legL', low: 'shinL', a: [-5.5, 37, -3], b: [-10, 23, 9], end: [-9, 2, 3], pair: 0, lift: 0.09 },
  { up: 'armR', low: 'foreR', a: [10, 66, 5], b: [20, 41, -1], end: [17, 5, 22], pair: 0, lift: 0.13, hand: true },
  { up: 'legR', low: 'shinR', a: [5.5, 37, -3], b: [10, 23, 9], end: [9, 2, 3], pair: 1, lift: 0.012 }, // essa perna só arrasta
  { up: 'armL', low: 'foreL', a: [-10, 66, 5], b: [-20, 38, -1], end: [-17, 3, 22], pair: 1, lift: 0.13, hand: true },
];

const vec = p => new THREE.Vector3(p[0] * U, p[1] * U, p[2] * U);
const smooth = k => k * k * (3 - 2 * k);

// base ortonormal a partir da direção do osso e do lado para onde a junta dobra
function basis(matrix, direction, pole) {
  const x = direction.clone().normalize();
  const y = pole.clone().addScaledVector(x, -pole.dot(x)).normalize();
  return matrix.makeBasis(x, y, new THREE.Vector3().crossVectors(x, y));
}

function prepare(limb) {
  const a = vec(limb.a),
    b = vec(limb.b),
    end = vec(limb.end);
  const v1 = b.clone().sub(a),
    v2 = end.clone().sub(b);
  const line = end.clone().sub(a).normalize();
  const pole = v1.clone().addScaledVector(line, -v1.dot(line)).normalize();
  const transposed = direction => basis(new THREE.Matrix4(), direction, pole).transpose();
  return {
    ...limb,
    pole,
    l1: v1.length(),
    l2: v2.length(),
    rest1: transposed(v1),
    rest2: transposed(v2),
    home: end,
    pos: new THREE.Vector3(),
    from: new THREE.Vector3(),
    to: new THREE.Vector3(),
    step: 1,
    duration: 0.25,
  };
}

const matrix = new THREE.Matrix4(),
  inverse = new THREE.Quaternion();

// dobra as duas peças para a ponta chegar no alvo (dado no mundo)
function reach(G, limb, target) {
  const upper = G[limb.up],
    lower = G[limb.low];
  const goal = upper.parent.worldToLocal(target.clone()).sub(upper.position);
  const d = Math.max(Math.abs(limb.l1 - limb.l2) + 0.01, Math.min(limb.l1 + limb.l2 - 0.005, goal.length()));
  const direction = goal.clone().normalize();
  const a = (limb.l1 * limb.l1 - limb.l2 * limb.l2 + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, limb.l1 * limb.l1 - a * a));
  const side = limb.pole.clone().addScaledVector(direction, -limb.pole.dot(direction)).normalize();
  const joint = direction.clone().multiplyScalar(a).addScaledVector(side, h);
  upper.quaternion.setFromRotationMatrix(basis(matrix, joint, limb.pole).multiply(limb.rest1));
  inverse.copy(upper.quaternion).invert();
  const rest = direction.multiplyScalar(d).sub(joint).applyQuaternion(inverse);
  lower.quaternion.setFromRotationMatrix(basis(matrix, rest, limb.pole.clone().applyQuaternion(inverse)).multiply(limb.rest2));
}

export function createAnimation(G, root) {
  const limbs = LIMBS.map(prepare);
  const bodyY = G.body.position.y,
    legY = G.legL.position.y;
  const spring = {};
  const last = new THREE.Vector3(),
    velocity = new THREE.Vector3(),
    target = new THREE.Vector3();
  let time = 0,
    turn = 0,
    twitch = 0,
    nextTwitch = 1,
    tilt = 0,
    here = 0,
    fidget = 2,
    rest = 0,
    mouth = 0,
    fresh = true;

  // mola: a junta passa um pouquinho do ponto e volta, como carne
  function sway(part, axis, goal, dt, stiffness = 40, damping = 9) {
    const key = part + axis;
    const s = spring[key] || (spring[key] = { x: 0, v: 0 });
    s.v += ((goal - s.x) * stiffness - s.v * damping) * dt;
    s.x += s.v * dt;
    G[part].rotation[axis] = s.x;
  }

  const world = (local, out) => root.localToWorld(out.copy(local));

  function startStep(limb, offsetX = 0, offsetZ = 0, rush = 0) {
    limb.step = 0;
    limb.duration = rnd(0.42, 0.6) * (limb.hand ? 1.1 : 1) * (1 - 0.6 * rush); // correndo, passada curta e sem hesitar
    limb.from.copy(limb.pos);
    world(limb.home, limb.to).addScaledVector(velocity, limb.duration * 1.1);
    limb.to.x += offsetX;
    limb.to.z += offsetZ;
  }

  // mode: 'come' (chegando), 'here' (farejando), 'go' (indo), 'sink' (entrando na terra), 'scream' (te pegou)
  function animate(dt, { mode, watch = false, look = 0, rush = 0, foot = null }) {
    time += dt;
    const scream = mode === 'scream',
      sink = mode === 'sink',
      planted = !scream && !sink;
    here = mode === 'here' ? here + dt : 0;
    root.updateMatrixWorld(true);

    // velocidade do corpo, para o próximo apoio cair à frente
    if (fresh || last.distanceTo(root.position) > 1) velocity.set(0, 0, 0);
    else velocity.lerp(target.copy(root.position).sub(last).divideScalar(Math.max(dt, 0.001)).setY(0), 0.3);
    last.copy(root.position);

    const stepping = limbs.filter(limb => limb.step < 1);
    rest = rush ? 0 : stepping.length ? rnd(0, 0.22) : rest - dt; // hesita entre um passo e outro
    if (planted && !stepping.length && rest <= 0) {
      const error = limb => world(limb.home, target).setY(limb.pos.y).distanceTo(limb.pos);
      const worst = pair => Math.max(...limbs.filter(l => l.pair === pair).map(error));
      const pair = worst(turn) > 0.15 ? turn : worst(1 - turn) > 0.28 ? 1 - turn : -1;
      if (pair >= 0) {
        limbs.filter(l => l.pair === pair).forEach(l => startStep(l, 0, 0, rush));
        turn = 1 - pair;
      } else if (here > 1 && (fidget -= dt) < 0) {
        // parado, ele tateia o chão
        const hand = limbs[Math.random() < 0.5 ? 1 : 3];
        startStep(hand, rnd(-0.2, 0.2), rnd(-0.25, 0.25));
        hand.duration = 0.7;
        fidget = rnd(0.8, 2.2);
      }
    }

    let lifted = 0;
    for (const limb of limbs) {
      if (planted) {
        if (fresh || world(limb.home, target).distanceTo(limb.pos) > 1.6) {
          world(limb.home, limb.pos);
          limb.step = 1;
        } else if (limb.step < 1) {
          limb.step = Math.min(1, limb.step + dt / limb.duration);
          limb.pos.lerpVectors(limb.from, limb.to, smooth(limb.step));
          const arc = Math.sin(limb.step * Math.PI);
          limb.pos.y += arc * limb.lift;
          lifted += arc * (limb.pair ? -1 : 1);
        }
      } else {
        limb.step = 1;
        const side = Math.sign(limb.a[0]),
          wave = Math.sin(time * (scream ? 23 : 5) + side * 1.7);
        if (limb.hand) {
          // no susto, as mãos vêm na sua cara; na terra, cavam a parede
          target.copy(vec(scream ? [side * (25 + wave * 2), 62 + wave * 3, 40] : [side * 15, 46 + wave * 20, 36 + wave * 6]));
        } else {
          target.copy(limb.home);
          if (sink) target.y += Math.max(0, wave) * 0.12;
        }
        limb.pos.lerp(root.localToWorld(target), Math.min(1, dt * (scream ? 14 : 7)));
      }
    }

    // um pé levado à força para um ponto (pisar em alguma coisa)
    if (foot) limbs[2].pos.copy(foot);

    // o corpo pende para o lado apoiado e afunda no meio do passo
    const breath = Math.sin(time * 1.6);
    G.body.position.y = bodyY - CROUCH - Math.abs(lifted) * 0.035 + breath * 0.008;
    G.legL.position.y = G.legR.position.y = legY - CROUCH;
    G.body.scale.set(1 + breath * 0.025, 1, 1 + breath * 0.045);

    nextTwitch -= dt;
    if (nextTwitch <= 0) {
      nextTwitch = rnd(1.8, 4.5);
      twitch = 0.2;
      tilt = rnd(-0.45, 0.45);
    }
    twitch = Math.max(0, twitch - dt);

    // com a luz acesa ele levanta a cara e encara; no escuro, cabeça caída, farejando
    const stare = watch ? look : 0;
    sway('body', 'x', scream ? 0.12 : sink ? 0.6 : mode === 'here' ? 0.2 : 0.1, dt, 12, 7);
    sway('body', 'y', lifted * 0.06, dt, 14, 6);
    sway('body', 'z', lifted * 0.12, dt, 30, 7);
    sway('head', 'y', stare, dt, 10, 6);
    sway('head', 'z', scream ? rnd(-0.4, 0.4) : twitch > 0 ? tilt : 0.14, dt, scream ? 300 : 70, 11);
    sway('head', 'x', scream ? -0.3 : sink ? -0.6 : watch ? -0.22 : 0.22 + Math.sin(time * 1.7) * 0.07, dt, 14, 7);

    // a boca cai devagar, fica pendurada e fecha num estalo
    mouth = (mouth + dt / 2.4) % 1;
    const gape = mouth < 0.55 ? smooth(mouth / 0.55) : mouth < 0.82 ? 1 : mouth < 0.9 ? 1 - (mouth - 0.82) / 0.08 : 0;
    sway('jaw', 'x', scream || sink ? 0.95 : gape * 0.75, dt, 400, 24);

    root.updateMatrixWorld(true);
    for (const limb of limbs) reach(G, limb, limb.pos);
    fresh = false;
  }

  animate.reset = () => {
    fresh = true;
    here = 0;
    for (const key in spring) spring[key] = { x: 0, v: 0 };
  };
  animate.limbs = limbs;
  return animate;
}
