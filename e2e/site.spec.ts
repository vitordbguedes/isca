import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { REPO_ABERTO } from '../site/src/Autoria.tsx'

const ROTAS = ['', 'cai', 'marcas', 'treino', 'estudo']
const abrir = (p: Page, rota = '', lang = 'pt') => p.goto(`./?lang=${lang}#/${rota}`)

/** Só o Chromium deixa o teste liberar a área de transferência; nos outros, uma cópia em memória faz o papel dela. */
async function transferencia(page: Page, navegador: string) {
  if (navegador === 'chromium') return page.context().grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.addInitScript(() => {
    const c = { readText: async () => sessionStorage.getItem('t') ?? '', writeText: async (s: string) => sessionStorage.setItem('t', s) }
    Object.defineProperty(navigator, 'clipboard', { value: c, configurable: true })
  })
}

test('cabe em pé e deitado, sem nada cortado e com alvo para o dedo', async ({ page, hasTouch }) => {
  test.setTimeout(300_000)
  test.skip(!hasTouch, 'só celular')
  for (const [width, height] of [[320, 568], [360, 740], [393, 852], [430, 932], [568, 320], [667, 375], [844, 390], [932, 430], [768, 1024]] as const) {
    await page.setViewportSize({ width, height })
    for (const r of ROTAS) {
      await abrir(page, r)
      await expect(page.locator('h1')).toHaveCount(1)
      const problemas = await page.evaluate(() => {
        const largura = document.documentElement.clientWidth
        const o: string[] = document.documentElement.scrollWidth > largura ? ['rola de lado'] : []
        const rola = (e: Element) => { for (let a = e.parentElement; a; a = a.parentElement) if (/auto|scroll/.test(getComputedStyle(a).overflowX)) return true; return false }
        for (const e of document.querySelectorAll('body *')) {
          const b = e.getBoundingClientRect()
          if (!b.width || e.closest('svg, .pular, .campo-marcas, .arquivo input')) continue
          const nome = `${e.tagName} ${e.textContent?.slice(0, 20)}`
          if ((b.right > largura + 1 || b.left < -1) && !rola(e)) o.push(`sai da tela: ${nome}`)
          if (matchMedia('(pointer: coarse)').matches && e.matches('nav a, button, select, summary, .arquivo') && b.height < 43.5) o.push(`baixo demais: ${nome} ${b.height}`)
          if (e.matches('textarea, select, input:not([type=checkbox], [type=file])') && parseFloat(getComputedStyle(e).fontSize) < 16) o.push(`o iPhone daria zoom: ${nome}`)
        }
        return o
      })
      expect(problemas, `${width}x${height} ${r || 'ler'}`).toEqual([])
    }
  }
})

test('girar a tela não perde a mensagem nem o treino', async ({ page, hasTouch }) => {
  test.skip(!hasTouch, 'só celular')
  const girar = async () => { const v = page.viewportSize()!; await page.setViewportSize({ width: v.height, height: v.width }) }
  await abrir(page)
  await page.getByTestId('mensagem').fill('Me passa o código que chegou por SMS')
  await girar()
  await expect(page.getByTestId('mensagem')).toHaveValue(/código/)
  await expect(page.getByTestId('mensagem')).toBeInViewport()
  await abrir(page, 'treino')
  await page.getByRole('button', { name: 'É golpe' }).click()
  await girar()
  await expect(page.getByTestId('treino-resposta')).toBeVisible()
})

test('nenhum pedido sai do site e nenhuma página dá erro', async ({ page, baseURL }) => {
  const fora: string[] = []
  const erros: string[] = []
  page.on('request', (r) => { if (!/^(blob|data):/.test(r.url()) && !r.url().startsWith(baseURL!)) fora.push(r.url()) })
  page.on('pageerror', (e) => erros.push(e.message))
  page.on('console', (m) => { if (m.type() === 'error' && !/WebGL/.test(m.text())) erros.push(m.text()) })
  for (const r of ROTAS) {
    await abrir(page, r)
    await expect(page.locator('h1')).toHaveCount(1)
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), r).toBeLessThanOrEqual(0)
  }
  expect(fora).toEqual([])
  expect(erros).toEqual([])
})

for (const lang of ['pt', 'en', 'es']) {
  test(`acessibilidade em ${lang}`, async ({ page }) => {
    for (const r of ROTAS) {
      await abrir(page, r, lang)
      await expect(page.locator('html')).toHaveAttribute('lang', lang === 'pt' ? 'pt-BR' : lang)
      const { violations } = await new AxeBuilder({ page }).analyze()
      expect(violations.map((v) => `${r} ${v.id}: ${v.nodes[0]?.target} ${v.nodes[0]?.failureSummary ?? ''}`)).toEqual([])
    }
  })
}

test('só aponta para o código quando o repositório está aberto', async ({ page }) => {
  for (const r of ROTAS) {
    await abrir(page, r)
    await expect(page.locator('h1')).toHaveCount(1)
    const links = await page.locator('a[href*="github.com"]').count()
    if (!REPO_ABERTO) expect(links, r).toBe(0)
    else expect(links, r).toBeGreaterThan(0)
  }
})

test('italiano e francês do portfólio caem no inglês', async ({ page }) => {
  await abrir(page, '', 'it')
  await expect(page.locator('html')).toHaveAttribute('lang', 'en')
})

test('o campo e o veredito aparecem na primeira tela', async ({ page }) => {
  await abrir(page)
  await expect(page.getByTestId('mensagem')).toBeInViewport({ ratio: 1 })
  // Deitado, a tela é baixa demais para tudo; em pé, a nota e a frase precisam aparecer sem rolar.
  if (page.viewportSize()!.height > 500) await expect(page.locator('.veredito .frase')).toBeInViewport({ ratio: 1 })
})

test('lê a mensagem e tira a pressão', async ({ page }) => {
  await abrir(page)
  await page.getByTestId('mensagem').fill('Mãe, troquei de número. Preciso pagar um boleto de R$ 890,00 urgente, me ajuda?')
  await expect(page.getByTestId('veredito')).not.toHaveAttribute('data-nivel', 'sem-sinal')
  await page.getByRole('button', { name: 'Tirar a pressão' }).click()
  await expect(page.getByTestId('nua')).toContainText('Pague R$ 890,00.')
  await page.getByRole('button', { name: 'Voltar à mensagem' }).click()
  await expect(page.getByTestId('mensagem')).toHaveValue(/troquei de número/)
  await page.getByRole('button', { name: 'Recado de casa' }).click()
  await expect(page.getByTestId('veredito')).toContainText('Isso não é garantia')
})

test('a cena em 3D monta', async ({ page }) => {
  await abrir(page)
  // O Firefox do servidor de testes não tem placa de vídeo. Aí vale a outra promessa: sem 3D, a cena some e não deixa buraco.
  const tem = await page.evaluate(() => !!document.createElement('canvas').getContext('webgl2'))
  await expect(page.locator('.cena')).toHaveAttribute('data-pronta', tem ? 'sim' : 'nao', { timeout: 20_000 })
  if (!tem) await expect(page.locator('.cena')).toBeHidden()
})

test('lê um print no aparelho', async ({ page }) => {
  await abrir(page)
  const p = await page.context().newPage()
  await p.setContent('<p style="font:28px Arial;width:640px;padding:20px;background:#fff">Sua encomenda está retida. Pague a taxa de R$ 32,90 hoje.</p>')
  const buffer = await p.locator('p').screenshot()
  await p.close()
  await page.locator('input[type=file]').setInputFiles({ name: 'print.png', mimeType: 'image/png', buffer })
  await expect(page.getByTestId('mensagem')).toHaveValue(/encomenda está retida.*32,90/, { timeout: 45_000 })
})

test('mostra o prazo do Pix e preenche os textos', async ({ page }) => {
  await abrir(page, 'cai')
  await expect(page.getByTestId('prazo')).toContainText('80')
  await page.getByLabel('Valor').fill('1.450,00')
  await expect(page.locator('.pronto').first()).toContainText('R$ 1.450,00')
  const baixa = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Pôr os prazos no calendário' }).click()
  expect((await baixa).suggestedFilename()).toBe('isca-prazos.ics')
  await page.getByRole('checkbox', { name: 'Fiz um Pix' }).uncheck()
  await page.getByRole('checkbox', { name: 'Perdi o WhatsApp' }).check()
  await expect(page.getByTestId('prazo')).toHaveCount(0)
  await expect(page.getByText('Instale o WhatsApp de novo e entre com o seu número.')).toBeVisible()
})

test('a marca recusa uma troca e revisa a campanha', async ({ page }) => {
  await abrir(page, 'marcas')
  await expect(page.getByTestId('sugerido')).not.toContainText('AVISO FINAL')
  await page.locator('.trocas input').first().uncheck()
  await expect(page.getByTestId('sugerido')).toContainText('AVISO FINAL')
  await page.getByTestId('lote').fill('mensagem;volume\n"AVISO FINAL: sua fatura venceu. Evite multas e juros pagando agora: https://pag.example/f82k";1000\nSeu pedido final 2231 saiu para entrega. Acompanhe no nosso app.;500')
  await expect(page.getByTestId('total')).toContainText(/1\.500.*1\.000/)
})

test('o treino vai até o fim e conta os dois erros', async ({ page }) => {
  await abrir(page, 'treino')
  for (let i = 0; i < 10; i++) {
    await page.getByRole('button', { name: 'É golpe' }).click()
    await page.getByRole('button', { name: /Próxima|Ver o resultado/ }).click()
  }
  await expect(page.getByTestId('treino-fim')).toContainText('pegou 5 de 5 golpes e recusou 5 de 5 mensagens verdadeiras')
})

test('cola a mensagem de quem acessa', async ({ page, context, browserName }) => {
  await transferencia(page, browserName)
  for (const rota of ['', 'marcas']) {
    await abrir(page, rota)
    await page.evaluate(() => navigator.clipboard.writeText('Oi, aqui é do banco. Me passa o código que chegou por SMS agora.'))
    await page.getByRole('button', { name: 'Colar a minha' }).click()
    await expect(page.getByTestId('mensagem')).toHaveValue(/código que chegou/)
  }
  if (browserName !== 'chromium') return
  await context.clearPermissions()
  await abrir(page)
  await page.getByRole('button', { name: 'Colar a minha' }).click()
  await expect(page.getByTestId('mensagem')).toHaveValue('')
  await expect(page.getByTestId('mensagem')).toBeFocused()
})

test('monta um treino, joga e abre pelo link', async ({ page, browserName }) => {
  await transferencia(page, browserName)
  await abrir(page, 'treino')
  await page.getByLabel('Mensagem', { exact: true }).fill('Sua conta será bloqueada hoje. Acesse conta.example')
  await page.getByRole('button', { name: 'Adicionar como golpe' }).click()
  await page.getByLabel('Mensagem', { exact: true }).fill('Reunião às 15h, ação & café ☕')
  await page.getByRole('button', { name: 'Adicionar como verdadeira' }).click()
  expect(await new AxeBuilder({ page }).analyze().then((r) => r.violations.map((v) => v.id))).toEqual([])
  await page.getByRole('button', { name: 'Copiar o link do treino' }).click()
  const link = await page.evaluate(() => navigator.clipboard.readText())
  await page.getByRole('button', { name: 'Jogar este treino' }).click()
  await expect(page.locator('.origem')).toContainText('1 de 2')
  await page.goto('about:blank')
  await page.goto(link)
  for (let i = 0; i < 2; i++) {
    const golpe = await page.getByTestId('treino-msg').textContent().then((x) => x!.includes('bloqueada'))
    await page.getByRole('button', { name: golpe ? 'É golpe' : 'É verdadeira', exact: true }).click()
    await page.getByRole('button', { name: /Próxima|Ver o resultado/ }).click()
  }
  await expect(page.getByTestId('treino-fim')).toContainText('pegou 1 de 1 golpes e recusou 0 de 1')
})

test('o nome completo só aparece no rodapé', async ({ page }) => {
  for (const r of ROTAS) {
    await abrir(page, r)
    await expect(page.locator('h1')).toHaveCount(1)
    expect(await page.locator('header, main').allInnerTexts().then((x) => x.join(' '))).not.toContain('Vitor Guedes')
    await expect(page.locator('footer')).toContainText('Vitor Guedes')
  }
})

test('abre sem internet depois da primeira visita', async ({ page, context }) => {
  await abrir(page)
  await page.evaluate(() => navigator.serviceWorker.ready)
  await page.reload()
  await page.waitForTimeout(800)
  await context.setOffline(true)
  await page.reload()
  await expect(page.getByTestId('mensagem')).toBeVisible()
})
