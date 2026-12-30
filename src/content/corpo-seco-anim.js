// Jeito de se mexer do Corpo-seco. Conteúdo do jogo: não é coberto pela licença MIT (veja LICENSE-CONTEUDO.md).
// Cada junta persegue um alvo, então as mudanças de pose entram suaves.
import { rnd } from '../util.js';

export function createAnimation(G) {
  let time = 0, stride = 0, twitch = 0, nextTwitch = 1, tilt = 0;
  const rest = G.body.position.y;

  function to(part, axis, target, dt, speed = 10) {
    const rotation = G[part].rotation;
    rotation[axis] += (target - rotation[axis]) * Math.min(1, dt * speed);
  }

  // mode: 'come' (chegando), 'here' (farejando), 'go' (indo), 'sink' (entrando na terra), 'scream' (te pegou)
  return function animate(dt, { mode, look = 0, slow = false }) {
    time += dt;
    const walking = mode === 'come' || mode === 'go';
    const scream = mode === 'scream', sink = mode === 'sink';
    stride += dt * (walking ? (slow ? 2.6 : 4.4) : sink ? 3 : 0);

    // espasmos: de vez em quando a cabeça estala para um lado
    nextTwitch -= dt;
    if (nextTwitch <= 0) { nextTwitch = rnd(.5, 2.2); twitch = .18; tilt = rnd(-.6, .6); }
    twitch = Math.max(0, twitch - dt);

    // manca: um lado demora mais que o outro
    const gait = stride + Math.sin(stride) * .35;
    for (const [side, phase] of [['L', 0], ['R', Math.PI]]) {
      const step = walking || sink ? Math.sin(gait + phase) : 0;
      const lift = walking || sink ? Math.max(0, Math.cos(gait + phase)) : 0;
      to(`leg${side}`, 'x', -step * .45 - lift * .25, dt);
      to(`shin${side}`, 'x', lift * .8, dt);
      // braços arrastam atrasados; no susto, vêm para cima de você
      const drag = Math.sin(gait + phase + Math.PI - .7);
      const armX = scream ? -1.25 + rnd(-.1, .1) : sink ? -1.3 + Math.sin(gait + phase) * .4
        : walking ? drag * .38 : Math.sin(time * 1.3 + phase) * .06;
      const foreX = scream ? -.5 : sink ? -.3 : walking ? -.15 - Math.max(0, drag) * .5 : -.25;
      to(`arm${side}`, 'x', armX, dt, scream ? 18 : 7);
      to(`fore${side}`, 'x', foreX, dt, scream ? 18 : 6);
      to(`arm${side}`, 'z', (side === 'L' ? -1 : 1) * (scream ? .35 : .04), dt);
    }

    const breath = Math.sin(time * (mode === 'here' ? 2.1 : 3));
    G.body.position.y = rest + (walking ? Math.abs(Math.cos(gait)) * .025 : 0) + breath * .006;
    G.body.scale.set(1 + breath * .025, 1, 1 + breath * .04);   // o peito enche
    to('body', 'x', scream ? .1 : sink ? .55 : mode === 'here' ? .22 : .05, dt, 5);
    to('body', 'z', walking ? Math.sin(gait) * .1 : 0, dt);

    const snap = twitch > 0 ? tilt : 0;
    to('head', 'y', scream ? rnd(-.15, .15) : look, dt, scream ? 30 : 4);
    to('head', 'z', scream ? rnd(-.25, .25) : snap + Math.sin(time * .9) * .12, dt, 30);
    to('head', 'x', scream ? -.25 : mode === 'here' ? -.15 + Math.sin(time * 5) * .07 : -.05, dt, 8);

    // queixo: ofega, bate os dentes e escancara
    const pant = .12 + Math.max(0, breath) * .28;
    const chatter = twitch > 0 ? Math.abs(Math.sin(time * 40)) * .3 : 0;
    to('jaw', 'x', scream ? .95 + rnd(-.15, .15) : pant + chatter, dt, 25);
  };
}
