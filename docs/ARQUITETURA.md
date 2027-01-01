# Arquitetura

| Arquivo | Responsabilidade |
|---|---|
| `src/main.js` | Liga as partes e roda o laço do jogo |
| `src/game.js` | Regras e estado da partida |
| `src/debt.js` | O caderno do atravessador: juros, parcela e o que ele toma (guardado no aparelho) |
| `src/wallet.js` | Ouro guardado, melhorias e itens (compra e uso) |
| `src/content/cena-inicio.js` | Tela inicial: boca da mina, equipamento, loja e caderneta |
| `src/content/cena-loja.js` | Loja: vendeiro, prateleiras, balança e pagamento |
| `src/content/vendeiro.js` e `modelos.js` | O seco e os objetos em voxel |
| `src/save.js` | O que fica guardado no aparelho, com versão |
| `src/render.js` | Leva o estado para câmera, luz e mãos |
| `src/input.js` | Toque, arrasto, segurar e teclado |
| `src/ui.js` | Textos, barras e telas |
| `src/audio.js` | Toca as gravações |
| `src/scene.js` | Renderizador, câmera e luzes |
| `src/world/` | Túnel, saída, veios, objetos e lascas |
| `src/world/hands.js` | Picareta, lampião, isqueiro e a animação deles |
| `src/world/held.js` | Monta as mãos e o cabo a partir das formas de `content/hand-shapes.js` |
| `src/models/` | Montagem dos personagens em voxel |
| `src/content/` | Criaturas, mãos, textos e sons do Barranco (direitos reservados) |
| `src/voxel.js` | Formas simples → blocos → malha |
| `src/config.js` | Números de ajuste |

## Cuidados

- As regras ficam em `game.js`; o desenho fica em `render.js`.
- Antes de subir, rode `npm run check`.
- Testes: `tests/unit/` (regras, sem navegador) e `tests/e2e/` (jogo no navegador). `scripts/` tem o servidor local e o build.
- Cuide do peso: blocos repetidos usam `InstancedMesh`.
