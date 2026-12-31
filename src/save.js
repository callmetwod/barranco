// O que fica guardado no aparelho, num registro só e com versão.
const KEY = 'barranco.save';
export const VERSION = 1;
let memory = null; // quando o navegador não deixa guardar, vale até fechar a página

const get = key => {
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch (e) {
    return null;
  }
};
const object = d => d && typeof d === 'object' && !Array.isArray(d);

// antes da versão 1 eram chaves soltas
function legacy() {
  const ledger = get('barranco.caderno'),
    best = get('barranco.best');
  return { version: VERSION, ...(object(ledger) ? { ledger } : {}), ...(Number.isInteger(best) ? { best } : {}) };
}

// Quando o formato mudar: subir VERSION e converter aqui, um passo por versão.
export function load() {
  let d = get(KEY) || memory;
  if (!object(d) || !Number.isInteger(d.version)) d = legacy();
  return d;
}

export function store(part) {
  memory = { ...load(), ...part, version: VERSION };
  try {
    localStorage.setItem(KEY, JSON.stringify(memory));
  } catch (e) {
    /* sem armazenamento */
  }
  return memory;
}
