import { expect, test, type Locator, type Page } from '@playwright/test'

function uniqueCustomer() {
  const stamp = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
  return {
    name: 'Cliente de Teste',
    email: `cliente-${stamp}@exemplo.com`,
    password: 'senha-de-teste-123',
  }
}

async function tabTo(page: Page, target: Locator, key: 'Tab' | 'Shift+Tab' = 'Tab', limit = 80) {
  for (let presses = 0; presses < limit; presses += 1) {
    if (await target.evaluate((element) => element === document.activeElement)) return
    await page.keyboard.press(key)
  }
  throw new Error('o elemento não recebeu foco pelo teclado')
}

test('compra completa até o pagamento aprovado', async ({ page }) => {
  const customer = uniqueCustomer()
  await page.goto('/criar-conta')
  await page.getByLabel('Nome').fill(customer.name)
  await page.getByLabel('E-mail').fill(customer.email)
  await page.getByLabel('Senha').fill(customer.password)
  await page.getByRole('main').getByRole('button', { name: 'Criar conta' }).click()

  const addButtons = page.getByRole('button', { name: /^Adicionar ao carrinho: / })
  await addButtons.nth(0).click()
  await expect(page.getByText(/adicionado ao carrinho$/).first()).toBeVisible()
  await addButtons.nth(1).click()

  await page.getByRole('link', { name: /^Carrinho, / }).click()
  await expect(page.getByRole('heading', { name: 'Carrinho' })).toBeVisible()
  await page
    .getByRole('list', { name: 'Itens do carrinho' })
    .getByRole('button', { name: 'Aumentar' })
    .first()
    .click()
  await page.getByRole('button', { name: 'Finalizar compra' }).click()

  await expect(page.getByRole('heading', { name: 'Revise e confirme' })).toBeVisible()
  await page.getByRole('button', { name: 'Confirmar compra' }).click()
  await expect(page.getByText('Aprovado')).toBeVisible({ timeout: 3000 })
})

test('compra só com teclado', async ({ page, isMobile }) => {
  test.skip(isMobile, 'a jornada por teclado roda no computador')
  const customer = uniqueCustomer()
  await page.goto('/criar-conta')
  await tabTo(page, page.getByLabel('Nome'))
  await page.keyboard.type(customer.name)
  await page.keyboard.press('Tab')
  await page.keyboard.type(customer.email)
  await page.keyboard.press('Tab')
  await page.keyboard.type(customer.password)
  await page.keyboard.press('Enter')

  const firstAdd = page.getByRole('button', { name: /^Adicionar ao carrinho: / }).first()
  await expect(firstAdd).toBeVisible()
  await tabTo(page, firstAdd)
  await page.keyboard.press('Enter')
  await expect(page.getByText(/adicionado ao carrinho$/).first()).toBeVisible()

  await tabTo(page, page.getByRole('link', { name: /^Carrinho, / }), 'Shift+Tab')
  await page.keyboard.press('Enter')
  const finalize = page.getByRole('button', { name: 'Finalizar compra' })
  await expect(finalize).toBeVisible()
  await tabTo(page, finalize)
  await page.keyboard.press('Enter')

  const confirm = page.getByRole('button', { name: 'Confirmar compra' })
  await expect(confirm).toBeVisible()
  await tabTo(page, confirm)
  await page.keyboard.press('Space')
  await expect(page.getByText('Aprovado')).toBeVisible({ timeout: 3000 })
})
