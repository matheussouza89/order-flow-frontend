import { expect, test } from '@playwright/test'
import { createCustomer, loginThroughUi } from './support/api'

test('duas abas atravessam várias renovações sem cair, e sair numa sai na outra', async ({
  context,
  request,
  isMobile,
}) => {
  test.skip(isMobile, 'a coordenação entre abas não depende da largura')
  const customer = await createCustomer(request)
  const first = await context.newPage()
  const second = await context.newPage()
  await first.clock.install()
  await second.clock.install()

  await loginThroughUi(first, customer)
  await expect(first.getByRole('banner').getByRole('button', { name: 'Sair' })).toBeVisible()
  await second.goto('/')
  await expect(second.getByRole('banner').getByRole('button', { name: 'Sair' })).toBeVisible()

  for (let round = 0; round < 3; round += 1) {
    await Promise.all([first.clock.fastForward('16:00'), second.clock.fastForward('16:00')])
    await Promise.all([
      first.getByRole('banner').getByRole('link', { name: 'Pedidos' }).click(),
      second.getByRole('banner').getByRole('link', { name: 'Conta' }).click(),
    ])
    await expect(first.getByRole('heading', { name: 'Meus pedidos' })).toBeVisible()
    await expect(second.getByRole('heading', { name: 'Conta' })).toBeVisible()
    await first.getByRole('banner').getByRole('link', { name: 'Catálogo' }).click()
    await second.getByRole('banner').getByRole('link', { name: 'Catálogo' }).click()
  }

  await first.reload()
  await expect(first.getByRole('banner').getByRole('button', { name: 'Sair' })).toBeVisible()

  await first.getByRole('banner').getByRole('button', { name: 'Sair' }).click()
  await expect(second.getByRole('banner').getByRole('link', { name: 'Entrar' })).toBeVisible()
})
