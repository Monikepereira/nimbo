import { describe, expect, it } from 'vitest'
import { dobError, dobLabel, emailError, maskDob, nameError, parseDob, phoneError } from './details'

const T = '2026-12-13'
describe('your details', () => {
  it('data de nascimento: máscara e datas reais', () => {
    expect(maskDob('07091984')).toBe('07 / 09 / 1984')
    expect(maskDob('0709')).toBe('07 / 09')
    expect(parseDob('31 / 02 / 2000')).toBeNull()
    expect(parseDob('07 / 09 / 1984')).toBe('1984-09-07')
    expect(dobLabel('07 / 09 / 1984')).toBe('07 Sep 1984')
  })
  it('idade bate com o tipo de passageiro', () => {
    expect(dobError('07 / 09 / 1984', 'adult', '2027-03-12', '2027-03-14', T)).toBeNull()
    expect(dobError('07 / 09 / 2015', 'adult', '2027-03-12', '2027-03-14', T)).toMatch(/16 or older/)
    expect(dobError('07 / 09 / 2015', 'child', '2027-03-12', '2027-03-14', T)).toBeNull()
    expect(dobError('13 / 03 / 2025', 'infant', '2027-03-12', '2027-03-14', T)).toMatch(/under 2/)
    expect(dobError('01 / 06 / 2026', 'infant', '2027-03-12', '2027-03-14', T)).toBeNull()
    expect(dobError('01 / 06 / 2027', 'infant', '2027-03-12', '2027-03-14', T)).toMatch(/future/)
  })
  it('nome, email e telefone', () => {
    expect(nameError('', 'first')).toBe('Enter the first name')
    expect(nameError("Seán O'Neill-Ó", 'last')).toBeNull()
    expect(nameError('J4ne', 'first')).toMatch(/letters/)
    expect(emailError('shane@gmail.com')).toBeNull()
    expect(emailError('shane@gmail')).toMatch(/like/)
    expect(phoneError('87 123 4567')).toBeNull()
    expect(phoneError('123')).toMatch(/6 to 14/)
  })
})
