// Textos do Barranco. Conteúdo do jogo: não é coberto pela licença MIT (veja LICENSE-CONTEUDO.md).
export const TITLE = 'BARRANCO';
export const TAGLINE = 'Pegue o ouro e saia vivo.';
export const WARNING = 'Barulho chama o que mora aqui. Use fone.';
export const ENTER = 'Entrar na mina';
export const AGAIN = 'Descer de novo';
export const BEST = 'Seu melhor garimpo:';
export const HOWTO_TITLE = 'Como jogar';
export const HOWTO = [
  '<b>Toque no veio de ouro</b> para cavar',
  '<b>Toque no fundo escuro</b> para avançar',
  '<b>Arraste para o lado</b> para olhar para trás',
  '<b>Toque no lampião</b> para apagar e acender',
  '<b>Segure o dedo</b> para prender a respiração',
  '<b>Pague a parcela no prazo:</b> só vale o ouro que sai da mina',
];

export const SAY = {
  start: 'Toque no fundo escuro para avançar.',
  teachDig: 'Ouro na parede! Toque nele para cavar.',
  teachBack: 'A saída ficou atrás. Arraste para o lado para olhar.',
  teachLamp: 'Ele segue a luz. Toque no lampião.',
  watched: 'Você se sente vigiado.',
  enemyGone: 'Ele passou…',
  badAir: 'A chama está estranha…',
  tooDark: 'Não dá pra cavar no escuro.',
  badAirDark: 'O ar está ficando pesado…',
  collapsed: 'Fim da mina. Daqui, só voltando.',
  glint: 'Alguma coisa brilha lá na frente…',
  enough: 'Já dá para pagar. Agora é sair vivo.',
  rusty: 'A picareta enferrujada resvalou.',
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

// O caderno do atravessador: a dívida que o pai deixou.
const descents = n => (n === 1 ? '1 descida' : `${n} descidas`);
const remaining = n => (n === 0 ? 'vence nesta descida' : n === 1 ? 'resta 1 descida' : `restam ${descents(n)}`);
export const LEDGER = {
  title: 'Conta do seu pai',
  total: 'Deve ao todo',
  parcel: 'Parcela',
  deadline: left => (left === 1 ? 'é a última descida do prazo' : `prazo: ${descents(left)}`),
  interest: days => (days > 1 ? `juros de ${days} dias` : 'juros do dia'),
  payment: 'ouro entregue',
  taken: ['levou a picareta boa', 'levou o vidro do lampião'],
  hud: ({ due, left }) => `Parcela ${grams(due)} · ${remaining(left)}`,
  paid: ({ due, returned }) =>
    `Parcela paga.${returned ? (returned === 1 ? ' Ele devolveu a picareta boa.' : ' Ele devolveu o vidro do lampião.') : ''} A próxima é de ${grams(due)}.`,
  owing: ({ due, left }) => `Faltam ${grams(due)} da parcela, ${remaining(left)}.`,
  seized: ({ strikes }) =>
    strikes === 1
      ? 'Não pagou. Levaram a sua picareta e deixaram uma enferrujada.'
      : 'Não pagou de novo. Levaram o vidro do lampião. Na próxima, tomam tudo.',
  collected: () => 'Terceira falta. Tomaram tudo, e a conta recomeça.',
  free: () => 'Conta quitada. Você não deve mais nada a ninguém.',
};

export const ENDING = {
  caught: gold => ({ title: 'ELE TE ACHOU', line: `Ficaram ${grams(gold)} de ouro na mina.` }),
  fainted: gold => ({
    title: 'VOCÊ APAGOU',
    lines: ['O ar da mina acabou. Quando a chama azular, volte.', `Ficaram ${grams(gold)} de ouro lá dentro.`],
  }),
  escaped: gold => ({ title: 'VOCÊ SAIU', lines: [`Viu a luz do dia com <b>${grams(gold)}</b> de ouro.`] }),
};
