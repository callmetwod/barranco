// Teste de fumaça: o jogo abre, anda, cava, sobrevive escondido e sai.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readdirSync } from 'node:fs';
import { serve } from '../../scripts/server.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

test('uma partida completa sem erros', { timeout: 300_000 }, async () => {
  const server = await serve();
  let browser;
  try {
    browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
    const page = await browser.newPage({ viewport: { width: 390, height: 780 } });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.route('**/three.min.js', r =>
      r.fulfill({ path: require.resolve('three/build/three.min.js'), contentType: 'text/javascript' }),
    );
    await page.goto(`http://127.0.0.1:${server.address().port}/?test`);
    const sounds = new Map();
    page.on('response', r => {
      if (r.url().endsWith('.mp3')) sounds.set(r.url(), r.status());
    });
    // na primeira vez passa a abertura: um toque troca de cena, e no fim vem a tela inicial
    await page.locator('#abertura .porta .main').click();
    await page.locator('#abertura .fala', { hasText: 'Mãe' }).waitFor();
    await page.screenshot({ path: 'dist/abertura.png' });
    for (let i = 0; i < 5; i++) await page.locator('#abertura canvas').click({ position: { x: 195, y: 300 } });
    await page.locator('#inicio h1 em').waitFor(); // o selo de demo
    await page.screenshot({ path: 'dist/inicio.png' });
    // ajustes: o volume fica guardado
    await page.getByRole('button', { name: 'Ajustes' }).click();
    await page.getByRole('button', { name: 'Abaixar o volume' }).click();
    await page.locator('#ajustes .volume[data-nivel="4"]').waitFor();
    await page.locator('#ajustes .main').click();
    await page.getByText('Entrar na mina').click();
    const state = () => page.evaluate(() => window.__game.state);

    // o ouro é sorteado: para o teste, deixa um veio só, no primeiro trecho
    await page.evaluate(() => {
      for (const vein of window.__game.veins) Object.assign(vein, { hits: 0 });
      const vein = window.__game.veins[0];
      Object.assign(vein, { hits: 2, grams: () => 7 });
      vein.group.visible = true;
    });
    await page.mouse.click(195, 370); // um toque: anda, e para sozinho no ouro
    await page.waitForFunction(() => !window.__game.state.walk && window.__game.state.segment === 1);
    assert.equal((await state()).heading, 0);
    await page.mouse.click(345, 420); // cava
    await page.waitForFunction(() => window.__game.state.gold === 7 && window.__game.state.swing === 0);

    await page.evaluate(() => {
      window.__game.spawnEnemy();
      window.__game.state.enemy.z = window.__game.state.z + 2;
    });
    await page.mouse.click(83, 660); // toca no lampião: apaga
    assert.equal((await state()).lamp, false);
    await page.mouse.click(345, 420); // no escuro não dá para cavar
    await page.getByText('Não dá pra cavar no escuro.').waitFor();
    assert.equal((await state()).gold, 7);
    await page.mouse.move(195, 300);
    await page.mouse.down(); // prende o ar
    await page.waitForFunction(() => window.__game.state.enemy?.mode === 'go', null, { timeout: 30_000 });
    await page.mouse.up();
    assert.equal((await state()).on, true, 'deveria ter sobrevivido escondido');
    assert.equal((await state()).segment, 1, 'segurar o dedo não pode contar como toque');

    await page.getByText('Ouro 0,7 g').waitFor();
    await page.keyboard.press('w'); // no escuro também não se anda
    await page.getByText('Eu não enxergo um palmo').waitFor();
    assert.deepEqual([(await state()).walk, (await state()).heading], [null, 0]);
    await page.keyboard.press('l'); // reacende com o isqueiro: demora um pouco
    assert.equal((await state()).lamp, false);
    await page.waitForFunction(() => window.__game.state.lamp);
    await page.evaluate(() => {
      window.__game.state.mineAir = 0.2;
    });
    await page.waitForFunction(() => window.__game.state.cough > 0); // ar ruim faz tossir

    await page.keyboard.press('s'); // vira para a saída
    await page.keyboard.press('w');
    await page.getByText('VOCÊ SAIU').waitFor();
    await page.locator('#panel .conta').getByText('parcela 15,0 g').waitFor(); // o ouro vai para o bolso, não abate sozinho
    assert.ok(await page.getByRole('button', { name: 'Continuar' }).isDisabled(), 'o toque de sair não pode começar outra partida');

    await page.getByRole('button', { name: 'Continuar' }).click(); // de volta à tela inicial
    await page.locator('#inicio .ouro').getByText('0,7 g').waitFor();

    // a loja é clicável: compra um remédio e paga com o saquinho
    await page.evaluate(() => {
      const save = JSON.parse(localStorage.getItem('barranco.save'));
      localStorage.setItem('barranco.save', JSON.stringify({ ...save, wallet: 400 }));
    });
    await page.getByRole('button', { name: 'Ir pra loja' }).click();
    await page.locator('#loja .area[aria-label="Remédio"]').click();
    await page.locator('#loja .pagar').click();
    await page.locator('#loja .slot.cheio').waitFor({ timeout: 30_000 });
    await page.locator('#loja .ouro').getByText('38,0 g').waitFor();
    await page.locator('#loja .sair').click();

    // paga a parcela pela caderneta da tela inicial
    await page.locator('#inicio .divida').click();
    await page.getByRole('button', { name: 'Pagar 15,0 g' }).click(); // o seco estende a mão
    await page.locator('#cobranca .main:enabled').click({ timeout: 30_000 });
    await page.locator('#cobranca').getByRole('button', { name: 'Continuar' }).click({ timeout: 60_000 });
    await page.locator('#inicio .ouro').getByText('23,0 g').waitFor();

    // a segunda mina está trancada
    await page.getByRole('button', { name: 'Próxima mina' }).click();
    assert.ok(await page.getByRole('button', { name: 'Entrar na mina' }).isDisabled());
    await page.getByRole('button', { name: 'Mina anterior' }).click();

    await page.getByText('Entrar na mina').click(); // nova partida: tocar de novo para no meio do caminho
    await page.getByRole('button', { name: 'Remédio 1' }).click();
    assert.ok((await state()).calmCough > 0);
    await page.evaluate(() => window.__game.veins.forEach(vein => (vein.hits = 0)));
    await page.mouse.click(195, 370);
    await page.waitForFunction(() => window.__game.state.z < -5);
    await page.mouse.click(195, 370);
    const stopped = (await state()).z;
    await page.waitForTimeout(500);
    assert.deepEqual([(await state()).walk, (await state()).z], [null, stopped]);
    // o bicho trava quem está andando; com a luz acesa ele dispara, apagada volta a se arrastar
    await page.mouse.click(195, 370);
    await page.evaluate(() => window.__game.spawnEnemy());
    assert.deepEqual([(await state()).heading, (await state()).walk], [0, null]);
    await page.getByText('Ele viu a luz! Apague!').waitFor();
    await page.keyboard.press('l');
    await page.waitForFunction(() => window.__game.state.enemy.rush === 0);
    assert.equal((await state()).on, true);
    await page.evaluate(() => {
      window.__game.state.enemy = null;
    });
    // no fundo, ele entra na terra
    await page.evaluate(() => {
      const game = window.__game;
      Object.assign(game.state, { segment: 6, z: -24, lamp: false });
      game.spawnEnemy();
      Object.assign(game.state.enemy, { mode: 'go', time: 0, z: -25 });
    });
    await page.waitForFunction(() => window.__game.state.enemy?.mode === 'sink');
    await page.waitForFunction(() => window.__game.state.enemy === null, null, { timeout: 20_000 });
    await page.evaluate(() => {
      window.__game.state.lamp = true;
    });
    await page.keyboard.press('w');
    await page.getByText('Fim da mina. Daqui, só voltando.').waitFor();
    // na pausa nada anda, e o volume escolhido continua lá
    await page.getByRole('button', { name: 'Pausa' }).click();
    const frozen = (await state()).time;
    await page.waitForTimeout(600);
    assert.equal((await state()).time, frozen, 'o jogo tem de parar na pausa');
    await page.locator('#ajustes .volume[data-nivel="4"]').waitFor();
    await page.getByRole('button', { name: 'Voltar ao jogo' }).click();
    await page.waitForFunction(t => window.__game.state.time > t, frozen);
    await page.reload();

    await page.getByText('Entrar na mina').click(); // nova partida: fica sem ar
    await page.keyboard.press('w');
    await page.waitForFunction(() => window.__game.state.segment >= 1);
    await page.evaluate(() => {
      window.__game.state.mineAir = 0.001;
    });
    await page.getByText('VOCÊ APAGOU').waitFor();
    // fim do prazo sem ouro: a cobrança aparece sozinha e ele pede a picareta
    await page.evaluate(() => {
      const save = JSON.parse(localStorage.getItem('barranco.save'));
      localStorage.setItem('barranco.save', JSON.stringify({ ...save, wallet: 60, ledger: { ...save.ledger, left: 0 } }));
    });
    await page.reload();
    await page.getByRole('button', { name: 'Atender' }).click();
    await page.locator('#cobranca .main:enabled').click({ timeout: 30_000 });
    await page.getByRole('button', { name: 'Pôr a picareta' }).click({ timeout: 60_000 });
    await page.locator('#cobranca').getByRole('button', { name: 'Continuar' }).click({ timeout: 60_000 });
    await page.locator('#inicio .ouro').getByText('0,0 g').waitFor();

    const files = readdirSync(new URL('../../assets/sons', import.meta.url)).filter(f => f.endsWith('.mp3'));
    assert.equal(sounds.size, files.length, 'todos os sons gravados devem ser pedidos');
    assert.ok(
      [...sounds.values()].every(status => status === 200),
      'algum som não foi encontrado',
    );
    assert.deepEqual(errors, []);
  } finally {
    await browser?.close();
    server.closeAllConnections();
    server.close();
  }
});

// o arquivo único (link de teste) tem de abrir com o visual e sem erro
test('o build abre com estilo, fonte e sons', { timeout: 60_000 }, async () => {
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  try {
    const page = await browser.newPage({ viewport: { width: 360, height: 640 } });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.route('**/three.min.js', r =>
      r.fulfill({ path: require.resolve('three/build/three.min.js'), contentType: 'text/javascript' }),
    );
    await page.goto(new URL('../../dist/index.html', import.meta.url).href);
    await page.locator('#abertura .pular').click(); // quem não quer ver, pula
    await page.getByText('Entrar na mina').waitFor();
    await page.getByRole('button', { name: 'Ir pra loja' }).click();
    await page.locator('#loja .preco').first().waitFor();
    assert.equal(await page.evaluate(() => getComputedStyle(document.getElementById('panel')).position), 'fixed');
    assert.ok(await page.evaluate(async () => (await document.fonts.load('700 20px Caveat')).length > 0), 'fonte da caderneta');
    assert.ok(await page.evaluate(() => Object.keys(window.SOUND_DATA).length > 0));
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
});
