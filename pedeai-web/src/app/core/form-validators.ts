import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

export const NAME_PATTERN = /^[\p{L}]+(?: [\p{L}]+)*$/u;
export const EMAIL_PATTERN =
  /^(?!.*\.\.)[A-Za-z0-9!#$%&'*+/=?^_`{|}~-]+(?:\.[A-Za-z0-9!#$%&'*+/=?^_`{|}~-]+)*@(?:[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?\.)+[A-Za-z]{2,63}$/;
export const STATE_PATTERN = /^[A-Za-z]{2}$/;

const VALID_BRAZILIAN_DDDS = new Set([
  '11', '12', '13', '14', '15', '16', '17', '18', '19',
  '21', '22', '24', '27', '28',
  '31', '32', '33', '34', '35', '37', '38',
  '41', '42', '43', '44', '45', '46', '47', '48', '49',
  '51', '53', '54', '55',
  '61', '62', '63', '64', '65', '66', '67', '68', '69',
  '71', '73', '74', '75', '77', '79',
  '81', '82', '83', '84', '85', '86', '87', '88', '89',
  '91', '92', '93', '94', '95', '96', '97', '98', '99',
]);

export const brazilianPhoneValidator: ValidatorFn = (
  control: AbstractControl,
): ValidationErrors | null => {
  const phone = typeof control.value === 'string' ? control.value : '';
  if (!phone) return null;
  if (!/^\d+$/.test(phone) || ![10, 11].includes(phone.length)) {
    return { phoneLength: true };
  }
  if (!VALID_BRAZILIAN_DDDS.has(phone.slice(0, 2))) return { phoneDdd: true };
  if (/^(\d)\1+$/.test(phone)) return { phoneRepeated: true };
  return null;
};

export const passwordConfirmationValidator: ValidatorFn = (
  control: AbstractControl,
): ValidationErrors | null => {
  const senha = control.get('senha')?.value;
  const confirmacao = control.get('confirmarSenha')?.value;
  return senha === confirmacao ? null : { passwordMismatch: true };
};
