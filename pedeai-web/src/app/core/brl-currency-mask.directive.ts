import { Directive, ElementRef, HostListener, forwardRef, inject } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

const MAX_DIGITS = 10;

@Directive({
  selector: 'input[appBrlCurrencyMask]',
  standalone: true,
  providers: [{
    provide: NG_VALUE_ACCESSOR,
    useExisting: forwardRef(() => BrlCurrencyMaskDirective),
    multi: true,
  }],
})
export class BrlCurrencyMaskDirective implements ControlValueAccessor {
  private readonly input = inject<ElementRef<HTMLInputElement>>(ElementRef).nativeElement;
  private digits = '';
  private onChange: (value: number | null) => void = () => {};
  private onTouched: () => void = () => {};

  writeValue(value: number | null | undefined): void {
    if (value === null || value === undefined || !Number.isFinite(Number(value))) {
      this.digits = '';
      this.input.value = '';
      return;
    }

    this.digits = String(Math.round(Number(value) * 100)).padStart(3, '0').slice(-MAX_DIGITS);
    this.input.value = this.format(this.digits);
  }

  registerOnChange(fn: (value: number | null) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(disabled: boolean): void {
    this.input.disabled = disabled;
  }

  @HostListener('keydown', ['$event'])
  onKeydown(event: KeyboardEvent): void {
    if (event.ctrlKey || event.metaKey || event.altKey || [
      'Tab', 'Enter', 'Escape', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown',
      'Home', 'End',
    ].includes(event.key)) {
      return;
    }

    if (/^\d$/.test(event.key)) {
      event.preventDefault();
      this.insertDigits(event.key);
      return;
    }

    if (event.key === 'Backspace' || event.key === 'Delete') {
      event.preventDefault();
      this.deleteDigits(event.key === 'Backspace');
      return;
    }

    if (event.key.length === 1) event.preventDefault();
  }

  @HostListener('paste', ['$event'])
  onPaste(event: ClipboardEvent): void {
    event.preventDefault();
    this.insertDigits((event.clipboardData?.getData('text') ?? '').replace(/\D/g, ''));
  }

  @HostListener('input')
  onInput(): void {
    const caret = this.input.selectionStart ?? this.input.value.length;
    const caretDigit = this.countDigits(this.input.value.slice(0, caret));
    this.updateDigits(this.input.value.replace(/\D/g, '').slice(0, MAX_DIGITS), caretDigit);
  }

  @HostListener('blur')
  onBlur(): void {
    this.onTouched();
  }

  private insertDigits(incoming: string): void {
    const start = this.input.selectionStart ?? this.input.value.length;
    const end = this.input.selectionEnd ?? start;
    const atEnd = start === this.input.value.length && end === start;
    const from = atEnd
      ? this.digits.length
      : Math.min(this.countDigits(this.input.value.slice(0, start)), this.digits.length);
    const to = atEnd
      ? this.digits.length
      : Math.min(this.countDigits(this.input.value.slice(0, end)), this.digits.length);
    const next = `${this.digits.slice(0, from)}${incoming}${this.digits.slice(to)}`
      .replace(/\D/g, '')
      .slice(0, MAX_DIGITS);

    this.updateDigits(next, atEnd ? Number.MAX_SAFE_INTEGER : from + incoming.length);
  }

  private deleteDigits(backward: boolean): void {
    const start = this.input.selectionStart ?? this.input.value.length;
    const end = this.input.selectionEnd ?? start;
    let from = Math.min(this.countDigits(this.input.value.slice(0, start)), this.digits.length);
    let to = Math.min(this.countDigits(this.input.value.slice(0, end)), this.digits.length);

    if (from === to) {
      if (backward) from = Math.max(0, from - 1);
      else to = Math.min(this.digits.length, to + 1);
    }

    if (from === to) return;
    const next = `${this.digits.slice(0, from)}${this.digits.slice(to)}`;
    this.updateDigits(next, from);
  }

  private updateDigits(value: string, caretDigit: number): void {
    const cents = Math.min(Number(value || 0), 10 ** MAX_DIGITS - 1);
    this.digits = value ? String(cents).padStart(3, '0') : '';
    this.input.value = this.format(this.digits);
    this.onChange(value ? Number((cents / 100).toFixed(2)) : null);

    const target = this.caretPosition(Math.min(caretDigit, this.digits.length));
    this.input.setSelectionRange(target, target);
  }

  private format(digits: string): string {
    if (!digits) return '';

    const cents = Number(digits);
    const whole = Math.floor(cents / 100).toLocaleString('pt-BR');
    const fraction = String(cents % 100).padStart(2, '0');
    return `R$ ${whole},${fraction}`;
  }

  private countDigits(value: string): number {
    return (value.match(/\d/g) ?? []).length;
  }

  private caretPosition(digitCount: number): number {
    if (digitCount === 0) return 0;

    let found = 0;
    for (let index = 0; index < this.input.value.length; index++) {
      if (/\d/.test(this.input.value[index])) found++;
      if (found === digitCount) return index + 1;
    }
    return this.input.value.length;
  }
}
