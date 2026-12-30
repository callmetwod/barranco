export const SEGMENT_LENGTH = 4;   // comprimento de um trecho da mina
export const SEGMENTS = 6;         // até onde dá para avançar
export const BREATH_SECONDS = 8;   // quanto o ar dura
export const HOLD_DELAY_MS = 260;  // a partir daqui o toque vira "segurar"
export const SWIPE_PX = 55;        // arrasto para olhar para trás
export const segmentZ = i => -i * SEGMENT_LENGTH;
