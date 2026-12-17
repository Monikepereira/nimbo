import { describe, expect, it } from 'vitest'
import { bookingRef, brandOf, cardError, cvcError, expiryError, luhn, maskCard, maskExpiry } from './card'

const today = new Date(2026, 11, 14)
describe('cartão de mentira', () => {
  it('máscara e bandeira', () => {
    expect(maskCard('4242424242424242')).toBe('4242 4242 4242 4242')
    expect(maskCard('378282246310005')).toBe('3782 822463 10005')
    expect(brandOf('5555')).toBe('mastercard')
    expect(brandOf('9999')).toBeNull()
    expect(maskExpiry('1229')).toBe('12 / 29')
  })
  it('Luhn', () => {
    expect(luhn('4242424242424242')).toBe(true)
    expect(luhn('4242424242424241')).toBe(false)
  })
  it('só aceita cartões de teste: um número válido de verdade é recusado', () => {
    expect(cardError('4242 4242 4242 4242')).toBeNull()
    expect(cardError('378282246310005')).toBeNull()
    expect(cardError('4111 1111 1111 1111')).toMatch(/Only test cards work here/) // passa no Luhn, mas não é de teste
    expect(cardError('4242 4242 4242 4241')).toBe('Check the card number')
  })
  it('validade e CVC', () => {
    expect(expiryError('12 / 29', today)).toBeNull()
    expect(expiryError('11 / 26', today)).toBe('This card has expired')
    expect(expiryError('12 / 26', today)).toBeNull()
    expect(expiryError('13 / 29', today)).toMatch(/01 to 12/)
    expect(cvcError('123', 'visa')).toBeNull()
    expect(cvcError('123', 'amex')).toMatch(/4 digits/)
  })
  it('código da reserva', () => {
    expect(bookingRef()).toMatch(/^[A-HJ-NP-Z2-9]{6}$/)
  })
})
