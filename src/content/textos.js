// Textos do Barranco. Conteúdo do jogo: não é coberto pela licença MIT (veja LICENSE-CONTEUDO.md).
export const TITLE = 'BARRANCO';
export const TAGLINE = 'Pegue o ouro e saia vivo.';
export const WARNING = 'Barulho chama o que mora aqui. Use fone.';
export const ENTER = 'Entrar na mina';

export const SAY = {
  start: 'Toque no fundo escuro para avançar.',
  watched: 'Você se sente vigiado.',
  enemyGone: 'Ele passou…',
  badAir: 'A chama está estranha…',
  tooDark: 'Não dá pra cavar no escuro.',
  badAirDark: 'O ar está ficando pesado…',
  collapsed: 'A mina desabou daqui para frente. Volte.',
  veinEmpty: 'Esse veio acabou.',
  wayOut: 'Para sair, é por aqui.',
  holdStill: 'Segure o dedo na tela e não respire.',
  gasp: 'Você puxou o ar alto demais.',
};

// Cada criatura se anuncia do seu jeito.
export const NEAR = {
  corpoSeco: ['Você ouve passos atrás de você.', 'Alguma coisa se arrasta atrás de você.', SAY.watched],
};

export const DEATH = {
  lamp: 'Ele vai atrás de luz. Apague o lampião quando ouvir.',
  breath: 'Ele ouviu a sua respiração. Segure o dedo na tela.',
  steps: 'Ele ouviu os seus passos.',
  gasp: 'O ar acabou. Prenda só quando ele chegar perto.',
};

// o ouro é contado em décimos de grama
export const grams = value => `${(value / 10).toFixed(1).replace('.', ',')} g`;

export const ENDING = {
  caught: gold => ({ title: 'ELE TE ACHOU', line: `Ficaram ${grams(gold)} de ouro na mina.` }),
  fainted: gold => ({
    title: 'VOCÊ APAGOU',
    lines: ['O ar da mina acabou. Quando a chama azular, volte.', `Ficaram ${grams(gold)} de ouro lá dentro.`],
  }),
  escaped: gold => ({ title: 'VOCÊ SAIU', lines: [`Viu a luz do dia com <b>${grams(gold)}</b> de ouro.`] }),
};
