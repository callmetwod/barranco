// Textos do Barranco. Conteúdo do jogo: não é coberto pela licença MIT (veja LICENSE-CONTEUDO.md).
import { PC } from '../tela.js';

// no computador se clica, no celular se toca
const aqui = (celular, computador) => (PC ? computador : celular);

export const TITLE = 'BARRANCO';
export const TAGLINE = 'Pegue o ouro e saia vivo.';
export const WARNING = 'Barulho chama o que mora aqui. Use fone.';
export const ENTER = 'Entrar na mina';
export const AGAIN = 'Continuar';
export const PAY = 'Pagar';
export const MISSING = 'Faltam';
export const BEST = 'Seu melhor garimpo:';
export const HOWTO_TITLE = 'Como jogar';
export const HOWTO = [
  aqui('<b>Toque no ouro da parede</b> para cavar', '<b>Clique no ouro da parede</b> para cavar'),
  '<b>Quanto mais fundo</b>, mais vale o ouro, e pior o ar',
  aqui('<b>Toque para andar</b>, toque de novo para parar', '<b>Clique para andar</b> (ou W), clique de novo para parar'),
  aqui('<b>Arraste para o lado</b> para olhar para trás', '<b>A, D ou arrastar o mouse</b> para olhar para trás'),
  aqui('<b>Toque no lampião</b> para apagar e acender', '<b>Clique no lampião</b> (ou L) para apagar e acender'),
  aqui('<b>Segure o dedo</b> para prender a respiração', '<b>Segure Espaço</b> (ou o botão do mouse) para prender a respiração'),
  '<b>Só o ouro que sai da mina é seu.</b> Gaste na loja ou pague a parcela',
  '<b>No fim do prazo ele cobra</b> sozinho; se faltar ouro, leva o que houver e mais alguma coisa',
];

export const SAY = {
  start: aqui('Toque para andar. Toque de novo para parar.', 'Clique para andar. Clique de novo para parar.'),
  teachDig: aqui('Ouro na parede! Toque nele para cavar.', 'Ouro na parede! Clique nele para cavar.'),
  teachBack: aqui('A saída ficou atrás. Arraste para o lado para olhar.', 'A saída ficou atrás. Aperte A ou D para olhar.'),
  teachLamp: aqui('Ele segue a luz. Toque no lampião.', 'Ele segue a luz. Clique no lampião.'),
  watched: 'Você se sente vigiado.',
  blind: 'Eu não enxergo um palmo à minha frente, não dá pra ir assim.',
  rush: 'Ele viu a luz! Apague!',
  enemyGone: 'Ele passou…',
  badAir: 'A chama está estranha…',
  tooDark: 'Não dá pra cavar no escuro.',
  badAirDark: 'O ar está ficando pesado…',
  collapsed: 'Fim da mina. Daqui, só voltando.',
  glint: 'Alguma coisa brilha lá na frente…',
  enough: 'Já dá para pagar. Agora é sair vivo.',
  rusty: 'A picareta enferrujada resvalou.',
  veinEmpty: 'Acabou o ouro desse ponto.',
  wayOut: 'Para sair, é por aqui.',
  holdStill: aqui('Segure o dedo na tela e não respire.', 'Segure Espaço e não respire.'),
  remedy: 'O remédio segura a tosse por um tempo.',
  pump: 'Você enche o peito de novo.',
  gasp: 'Você puxou o ar alto demais.',
};

// Cada criatura se anuncia do seu jeito.
export const NEAR = {
  corpoSeco: ['Você ouve passos atrás de você.', 'Alguma coisa se arrasta atrás de você.', SAY.watched],
};

export const DEATH = {
  lamp: 'Ele vai atrás de luz. Apague o lampião quando ouvir.',
  breath: aqui('Ele ouviu a sua respiração. Segure o dedo na tela.', 'Ele ouviu a sua respiração. Segure Espaço.'),
  steps: 'Ele ouviu os seus passos.',
  gasp: 'O ar acabou. Prenda só quando ele chegar perto.',
};

// o ouro é contado em décimos de grama
export const grams = value => `${(value / 10).toFixed(1).replace('.', ',')} g`;

// O caderno do atravessador: a dívida que o pai deixou.
const descents = n => (n === 1 ? '1 descida' : `${n} descidas`);
export const LEDGER = {
  title: 'Conta do seu pai',
  parcel: 'Falta para a parcela',
  days: left => (left === 0 ? 'O prazo acabou' : left === 1 ? 'Última descida do prazo' : `Você tem ${descents(left)}`),
  short: d => `parcela ${grams(d.due)}, ${d.left === 1 ? 'última descida' : `${d.left} descidas`}`,
  total: total => `Dívida toda: ${grams(total)}. Cresce a cada descida.`,
  taken: ['levou a picareta boa', 'levou o vidro do lampião'],
  paid: ({ due, returned }) =>
    `Parcela paga.${returned ? (returned === 1 ? ' Ele devolveu a picareta boa.' : ' Ele devolveu o vidro do lampião.') : ''} A próxima é de ${grams(due)}.`,
  owing: ({ ready }) => (ready ? 'Já dá para pagar a parcela.' : ''), // a folha já mostra quanto falta
  due: () => 'Acabou o prazo. O seco está te esperando.',
  free: () => 'Conta quitada. Você não deve mais nada a ninguém.',
};

export const ENDING = {
  caught: gold => ({ title: 'Ele te achou', line: gold ? `perdeu ${grams(gold)} · ` : '' }),
  fainted: gold => ({
    title: 'Você apagou',
    cause: 'O ar da mina acabou. Quando a chama azular, volte.',
    line: gold ? `perdeu ${grams(gold)} · ` : '',
  }),
  escaped: () => ({ title: 'Você saiu', brought: 'Você trouxe' }),
};

// Pausa (na mina) e ajustes (na tela inicial).
export const SETTINGS = {
  open: 'Ajustes',
  pause: 'Pausa',
  resume: 'Voltar ao jogo',
  back: 'Voltar',
  volume: 'Volume',
  less: 'Abaixar o volume',
  more: 'Aumentar o volume',
  vibration: 'Vibração',
  on: 'Ligada',
  off: 'Desligada',
};

// Quem paga a terceira parcela chega ao fim da demo.
export const DEMO_END = {
  title: 'Fim da demo',
  text: 'Você pagou três parcelas. A dívida continua, e o seu pai ainda está lá embaixo.',
  left: total => `Ainda deve ${grams(total)}`,
  button: 'Continuar jogando',
};

// A loja do seco.
export const SHOP = {
  purse: 'Ouro total',
  back: 'Voltar',
  drop: 'Deixar',
  pay: 'Pagar',
  weighing: 'Pesando…',
  missing: value => `Faltam ${grams(value)}`,
  hello: 'Chega mais.',
  yourGold: 'Teu ouro. Por enquanto.',
  broke: 'Isso aí não paga nem o cheiro.',
  sold: 'Anotado. É teu.',
  items: {
    remedio: { name: 'Remédio', effect: 'Segura a tosse por um minuto. Um uso.', pitch: 'Pra tosse que a mina dá.' },
    bombinha: { name: 'Bombinha', effect: 'Devolve o ar na descida. Um uso.', pitch: 'Peito fechado? Dura pouco.' },
    lampiao: { name: 'Lampião 2', effect: 'Chama maior, clareia mais longe.', pitch: 'A chama dele não engasga fácil.' },
    picareta: { name: 'Picareta 2', effect: 'Tira o ouro em menos batidas.', pitch: 'Duas pontas. Menos batida.' },
  },
};

// A abertura. As falas do garimpeiro e do seco vão ser dubladas.
export const OPENING = {
  start: 'Começar',
  skip: 'Pular',
  lines: {
    mae: 'Mãe… faz seis meses que a senhora se foi.',
    pai: 'O pai desceu no barranco e não voltou.',
    divida: 'Dívida não morre, moço.',
    nina: 'A Nina piorou.',
    remedio: 'E remédio custa ouro.',
    prometi: 'Eu sei que prometi nunca pisar naquele barranco,',
    jeito: 'mas não tem outro jeito.',
    perdoa: 'Me perdoa…',
    encontrar: 'Vou te encontrar, pai…',
  },
};

// A tela inicial.
export const HOME = {
  subtitle: 'Uma história de garimpo',
  demo: 'Versão demo',
  replay: 'Ver a abertura',
  gold: 'Ouro total:',
  parcel: 'Parcela da dívida:',
  deadline: left => `Prazo: ${left === 1 ? '1 descida' : `${left} descidas`}`,
  total: value => `Dívida total: ${grams(value)}`,
  gear: 'Equipamento',
  goShop: 'Ir pra loja',
  sign: 'LOJA',
  distance: '1,3 km ➞',
  choose: 'Escolher mina',
  prev: 'Mina anterior',
  next: 'Próxima mina',
  locked: 'trancada',
  mines: [
    { name: 'Mina do Corpo-seco', note: '“Quem entra de luz acesa ele enxerga.”', open: true },
    { name: 'Segunda mina', note: 'Trancada. Em breve.', open: false },
  ],
  items: 'Itens',
  tools: { lampiao: ['Lampião velho', 'Lampião 2'], picareta: ['Picareta velha', 'Picareta 2'] },
  better: value => `Melhor na loja: ${grams(value)}`,
  best: 'O melhor que o seco vende.',
  taken: { lampiao: 'Ele levou o vidro. Pague a parcela.', picareta: 'Ele levou a boa. Essa está enferrujada.' },
  missing: value => `Faltam ${grams(value)}`,
  pay: value => `Pagar ${grams(value)}`,
  back: 'Voltar',
};

// A cobrança: quando o prazo acaba, o seco vem. As falas vão ser dubladas.
export const CHARGE = {
  title: 'Acabou o prazo',
  early: 'Parcela',
  owe: 'Você deve',
  have: 'Você tem',
  missing: value => `Faltam ${grams(value)}`,
  pay: value => `Pagar ${grams(value)}`,
  less: 'Pôr o que tem',
  back: 'Voltar',
  done: 'Continuar',
  paid: 'Pago',
  took: 'Ele levou',
  free: 'Quitado',
  lines: { due: 'Venceu, moço. Cadê o meu?', early: 'Veio adiantado? Então me dá.', weigh: 'Deixa eu pesar.', done: 'Feito.' },
  // o que ele pede quando falta ouro
  items: {
    picareta: { line: 'Tá faltando. Põe a picareta aí.', button: 'Pôr a picareta', name: 'a picareta' },
    lampiao: { line: 'Tá faltando. Põe o lampião aí.', button: 'Pôr o lampião', name: 'o vidro do lampião' },
    tudo: { line: 'Agora chega. Põe tudo aí.', button: 'Entregar tudo', name: 'tudo' },
  },
  withGold: value => `e os ${grams(value)} que você tinha`,
  next: (due, runs) => `Próxima: ${grams(due)} em ${runs} descidas`,
  returned: ['Ele devolveu a picareta boa.', 'Ele devolveu o vidro do lampião.'],
  restart: 'A conta recomeça.',
};
