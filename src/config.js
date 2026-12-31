export const SEGMENT_LENGTH = 4;   // comprimento de um trecho da mina
export const SEGMENTS = 6;         // até onde dá para avançar
export const BREATH_SECONDS = 8;   // quanto o ar dura
export const MINE_AIR_SECONDS = 90;  // quanto o ar da mina dura no 3º trecho (mais fundo, menos)
export const MINE_AIR_RECOVERY = 20; // segundos perto da saída para se recuperar
export const BAD_AIR = .6;           // abaixo disso a chama e o corpo começam a avisar
export const HOLD_DELAY_MS = 260;  // a partir daqui o toque vira "segurar"
export const SWIPE_PX = 55;        // arrasto para olhar para trás
export const segmentZ = i => -i * SEGMENT_LENGTH;
export const END_WALL_Z = segmentZ(SEGMENTS) - 4.3;   // a mina acaba aqui

// O bicho: demora a aparecer no começo e vai ficando mais atento a cada visita.
export const FIRST_VISIT = 45;              // segundos dentro da mina até a primeira visita
export const CALM_AFTER_VISIT = [30, 50];   // sossego entre uma visita e outra
export const NOISE_LIMIT = [150, 110, 80];    // barulho que chama: 1ª, 2ª, 3ª em diante

// Ouro é raro. As quantidades são em décimos de grama.
export const VEINS_PER_RUN = [1, 3];        // quantos trechos têm ouro
export const VEIN_HITS = [1, 3];            // picaretadas que o veio aguenta
export const GOLD_PER_HIT = [2, 8];         // 0,2 g a 0,8 g na boca da mina
export const DEPTH_VALUE = [1, 1.3, 1.8, 2.5, 3.5, 5];   // quanto vale cada picaretada, trecho a trecho: o fundo paga muito mais
export const GLINT_RANGE = [4.5, 13];       // de que distância o ouro lá na frente pisca no escuro

// O caderno do atravessador, em décimos de grama. Números ainda em balanceamento.
export const DEBT_TOTAL = 5000;    // 500 g deixados pelo pai
export const DEBT_GROWTH = 30;     // +3 g a cada descida
export const PARCEL_FIRST = 150;   // 15 g para pagar dentro do prazo
export const PARCEL_STEP = 50;     // cada parcela em dia, a seguinte é 5 g maior
export const PARCEL_RUNS = 5;      // descidas de prazo
export const STRIKES_LIMIT = 3;    // 1ª falta: picareta; 2ª: lampião; 3ª: recomeça
export const LOG_LINES = 3;        // linhas de movimento que cabem na página

export const SNUFF_SECONDS = .45;    // a chama apagando
export const LIGHT_SECONDS = 1.2;    // tirar o isqueiro e reacender: a luz não volta na hora
