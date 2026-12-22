import { FormControl, FormGroup, Validators } from '@angular/forms';
import {
  EMAIL_PATTERN,
  NAME_PATTERN,
  STATE_PATTERN,
  brazilianPhoneValidator,
  passwordConfirmationValidator,
} from './form-validators';

describe('form validators', () => {
  it('accepts accented names with single spaces and rejects digits or punctuation', () => {
    const validName = new FormControl('João Pedro', Validators.pattern(NAME_PATTERN));
    const invalidName = new FormControl('João3', Validators.pattern(NAME_PATTERN));
    const repeatedSpace = new FormControl('João  Pedro', Validators.pattern(NAME_PATTERN));

    expect(validName.valid).toBeTrue();
    expect(invalidName.hasError('pattern')).toBeTrue();
    expect(repeatedSpace.hasError('pattern')).toBeTrue();
  });

  it('requires a domain with a valid extension in email addresses', () => {
    expect(new FormControl('pessoa@dominio.com', Validators.pattern(EMAIL_PATTERN)).valid).toBeTrue();
    expect(new FormControl('pessoa@dominio', Validators.pattern(EMAIL_PATTERN)).hasError('pattern')).toBeTrue();
    expect(new FormControl('pessoa @dominio.com', Validators.pattern(EMAIL_PATTERN)).hasError('pattern')).toBeTrue();
  });

  it('accepts only two-letter state abbreviations', () => {
    expect(new FormControl('BA', Validators.pattern(STATE_PATTERN)).valid).toBeTrue();
    expect(new FormControl('Bahia', Validators.pattern(STATE_PATTERN)).hasError('pattern')).toBeTrue();
  });

  it('validates Brazilian phone length, DDD, and repeated-digit sequences', () => {
    expect(brazilianPhoneValidator(new FormControl('11987654321'))).toBeNull();
    expect(brazilianPhoneValidator(new FormControl('0012345678'))).toEqual({ phoneDdd: true });
    expect(brazilianPhoneValidator(new FormControl('11111111111'))).toEqual({ phoneRepeated: true });
    expect(brazilianPhoneValidator(new FormControl('1198765'))).toEqual({ phoneLength: true });
    expect(brazilianPhoneValidator(new FormControl(''))).toBeNull();
  });

  it('requires confirmation to match the password', () => {
    const matching = new FormGroup(
      { senha: new FormControl('senha-segura'), confirmarSenha: new FormControl('senha-segura') },
      passwordConfirmationValidator,
    );
    const mismatching = new FormGroup(
      { senha: new FormControl('senha-segura'), confirmarSenha: new FormControl('outra-senha') },
      passwordConfirmationValidator,
    );

    expect(matching.valid).toBeTrue();
    expect(mismatching.hasError('passwordMismatch')).toBeTrue();
  });
});
