import { expect, test, type Page } from '@playwright/test'

/**
 * Reserva inteira, do jeito que uma pessoa faria: busca, voos, tarifa, malas, assentos,
 * dados, revisão e pagamento com o cartão de teste. Roda no computador e no celular.
 */

async function search(page: Page) {
  await page.goto('/#/home')
  // From já começa em Dublin. To: London, todos os aeroportos.
  await page.getByRole('combobox', { name: /to/i }).fill('London')
  await page.getByRole('option', { name: /London \(All airports\)/ }).click()
  // Datas: o primeiro dia livre do calendário é a ida, o segundo é a volta.
  await page.getByRole('button', { name: /Add dates/ }).click()
  const days = page.getByRole('button', { name: /, from €/ })
  await days.nth(2).click()
  await days.nth(5).click()
  await page.getByRole('button', { name: 'Confirm dates' }).click()
  await page.getByRole('button', { name: 'Search flights', exact: true }).click()
  await expect(page).toHaveURL(/#\/results$/)
}

async function pickFlights(page: Page) {
  await page.locator('main a[href^="#/flight/outbound"]').first().click()
  await page.getByRole('button', { name: 'Select this flight' }).click()
  await page.locator('main a[href^="#/flight/return"]').first().click()
  await page.getByRole('button', { name: 'Select this flight' }).click()
  await expect(page).toHaveURL(/#\/fare$/)
}

async function extrasAndDetails(page: Page) {
  await page.getByRole('button', { name: /^Continue/ }).click() // Fare
  await expect(page).toHaveURL(/#\/bags$/)
  await page.getByRole('button', { name: /^Continue/ }).click() // Bags
  // Um passo de assentos por trecho (voos com escala têm mais de um).
  while (/#\/seats\//.test(page.url())) {
    const before = page.url()
    await page.getByText('Random seats · Free').click()
    await page.getByRole('button', { name: 'Continue', exact: true }).click()
    await expect(page).not.toHaveURL(before)
  }
  await expect(page).toHaveURL(/#\/details$/)
  await page.getByRole('button', { name: 'Continue as guest' }).click()
  await page.getByLabel('First name').fill('Test')
  await page.getByLabel('Last name').fill('Traveller')
  await page.getByLabel(/Date of birth/).pressSequentially('01011990')
  await page.getByRole('button', { name: 'Next: Contact details' }).click()
  await page.getByLabel('Email').fill('test@example.com')
  await page.getByLabel('Phone number').fill('871234567')
  await page.getByRole('button', { name: 'Continue', exact: true }).click()
  await expect(page).toHaveURL(/#\/review$/)
}

async function pay(page: Page) {
  await page.getByRole('button', { name: 'Continue to payment' }).click()
  await expect(page).toHaveURL(/#\/payment$/)
  await page.getByText('Pay now', { exact: true }).click()
  await page.getByRole('button', { name: /Use test card/ }).click()
  const payButton = page.getByRole('button', { name: /^Pay €/ })
  const amount = (await payButton.textContent())!.replace('Pay ', '')
  await payButton.click()
  await expect(page.getByText('Booking confirmed')).toBeVisible({ timeout: 10_000 })
  return amount
}

test('reserva inteira até Booking confirmed e My trips', async ({ page }) => {
  await search(page)
  await pickFlights(page)
  await extrasAndDetails(page)
  const amount = await pay(page)

  // A reserva aparece em My trips.
  await page.goto('/#/trips')
  await expect(page.getByText('London').first()).toBeVisible()
  expect(amount).toMatch(/^€\d+/)
})

test('computador: o quadro Your trip mostra o mesmo total do botão de pagar', async ({ page, isMobile }) => {
  test.skip(isMobile, 'O quadro só aparece no computador.')
  await search(page)
  await pickFlights(page)
  const summary = page.getByRole('complementary', { name: 'Your trip' })
  await expect(summary).toBeVisible()
  await extrasAndDetails(page)
  await page.getByRole('button', { name: 'Continue to payment' }).click()
  const total = (await summary.getByText(/^€\d/).last().textContent())!
  await page.getByText('Pay now', { exact: true }).click()
  await expect(page.getByRole('button', { name: `Pay ${total}` })).toBeVisible()
})

test('computador: depois de pagar, as etapas voltam a ficar fechadas', async ({ page, isMobile }) => {
  test.skip(isMobile, 'O menu de etapas só aparece no computador.')
  await search(page)
  await pickFlights(page)
  await extrasAndDetails(page)
  await pay(page)
  await page.goto('/#/home')
  const steps = page.getByRole('list', { name: 'Booking steps' })
  await expect(steps.getByText('Fare, not available yet')).toBeAttached()
  await expect(steps.getByText('Payment, not available yet')).toBeAttached()
})

test('teclado: Esc fecha o painel de passageiros e volta o foco', async ({ page }) => {
  await page.goto('/#/home')
  const toggle = page.locator('[aria-controls="passengers-panel"]')
  await toggle.click()
  await expect(page.locator('#passengers-panel')).toBeVisible()
  await page.keyboard.press('Tab')
  await page.keyboard.press('Escape')
  await expect(page.locator('#passengers-panel')).toHaveCount(0)
  await expect(toggle).toBeFocused()
})
