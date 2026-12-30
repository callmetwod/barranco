# Arquitetura

| Arquivo | Responsabilidade |
|---|---|
| `src/main.js` | Liga as partes e roda o laço do jogo |
| `src/game.js` | Regras e estado da partida |
| `src/render.js` | Leva o estado para câmera, luz e mãos |
| `src/input.js` | Toque, arrasto, segurar e teclado |
| `src/ui.js` | Textos, barras e telas |
| `src/audio.js` | Sons sintetizados |
| `src/scene.js` | Renderizador, câmera e luzes |
| `src/world/` | Túnel, veios e mãos |
| `src/models/` | Personagens em voxel |
| `src/voxel.js` | Formas simples → blocos → malha |
| `src/config.js` | Números de ajuste |

## Cuidados

- As regras ficam em `game.js`; o desenho fica em `render.js`.
- Antes de subir, rode `npm test`.
- Cuide do peso: blocos repetidos usam `InstancedMesh`.
