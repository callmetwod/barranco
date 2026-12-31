# Barranco

[![testes](https://github.com/callmetwod/barranco/actions/workflows/test.yml/badge.svg)](https://github.com/callmetwod/barranco/actions/workflows/test.yml)

Terror em primeira pessoa numa mina de ouro abandonada no interior do Brasil.
Roda no navegador do celular, sem instalar nada, e se joga com um dedo.

> **Estado atual:** protótipo (0.1). Uma mina de seis trechos e uma criatura.

![Três telas do jogo: a mina à luz do lampião, o Corpo-seco atrás e o clarão da saída](docs/imagens/telas.jpg)

## Como se joga

Entre, pegue o ouro e saia vivo. Ouro é raro. O do fundo vale muito mais e pisca no escuro, mas pesa e fica longe da luz do dia.

O atravessador cobra a dívida que o seu pai deixou. Cada descida soma juros, e a parcela tem prazo: se atrasar, ele toma o seu equipamento. Só conta o que sai da mina.

| Gesto | Ação |
|---|---|
| Toque no ouro | Cavar |
| Toque na tela | Andar; outro toque para |
| Arraste para o lado | Olhar para trás |
| Toque no lampião | Apagar ou acender |
| Segurar o dedo | Prender a respiração |

Não há armas. Barulho chama o que mora ali embaixo, e o jeito é apagar a luz e ficar quieto.
O ar lá embaixo acaba. Não há barra: fique de olho na chama.
Use fone de ouvido.

No computador: `W` anda e para, `S` vira, `L` é o lampião e `espaço` prende o ar.

## Ideias que guiam o projeto

- **Celular fraco primeiro.** Câmera parada, paredes em um único desenho e nada de textura pesada.
- **Um dedo.** Sem direcional na tela.
- **Medo pelo som.** O que se ouve importa tanto quanto o que se vê.
- **Cultura brasileira.** Garimpo e criaturas do folclore, como o Corpo-seco.

## Rodando localmente

Precisa de [Node.js](https://nodejs.org) 20 ou mais novo.

```bash
npm install
npm start      # abre em http://localhost:8080
npx playwright install chromium   # só na primeira vez
npm run check  # formatação, lint, testes e build
```

## Tecnologia

JavaScript puro (módulos ES), [Three.js](https://threejs.org) r128 e WebAudio. Roda direto, sem etapa de build; `npm run build` junta tudo num HTML só, em `dist/`.
Os modelos são feitos em código. Os sons são gravações
em domínio público (veja os [créditos](CREDITS.md)).
A organização das pastas está em [docs/ARQUITETURA.md](docs/ARQUITETURA.md), os próximos passos no
[ROADMAP.md](ROADMAP.md), o que já mudou no [CHANGELOG.md](CHANGELOG.md) e como ajudar no [CONTRIBUTING.md](CONTRIBUTING.md).

## Autoria

Criado por [callmetwod](https://github.com/callmetwod), com ajuda de inteligência artificial no código e nos modelos.

## Licença

- **Código:** [MIT](LICENSE.md). Use, modifique e venda o seu jogo, mantendo o aviso de autoria.
- **O Barranco** (nome, criaturas, textos, sons e arte): [todos os direitos reservados](LICENSE-CONTEUDO.md).

Quer fazer um jogo com este código? Troque o que está em `src/content/` pelo seu.
