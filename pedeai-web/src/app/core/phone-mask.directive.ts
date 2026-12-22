import { Directive, ElementRef, forwardRef, HostListener, inject } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

function formatPhone(digits: string): string {
  if (!digits) return '';
  const ddd = digits.slice(0, 2);
  const subscriber = digits.slice(2);
  const prefix = ddd ? `(${ddd})${subscriber ? ' ' : ''}` : '';
  const splitAt = digits.length > 10 ? 5 : 4;
  return subscriber.length > splitAt
    ? `${prefix}${subscriber.slice(0, splitAt)}-${subscriber.slice(splitAt)}`
    : `${prefix}${subscriber}`;
}

@Directive({
  selector: 'input[appPhoneMask]',
  standalone: true,
  providers: [{
    provide: NG_VALUE_ACCESSOR,
    useExisting: forwardRef(() => PhoneMaskDirective),
    multi: true,
  }],
})
export class PhoneMaskDirective implements ControlValueAccessor {
  private readonly element = inject(ElementRef<HTMLInputElement>);
  private onChange: (value: string) => void = () => {};
  private onTouched: () => void = () => {};

  writeValue(value: string | null | undefined): void {
    this.element.nativeElement.value = formatPhone((value ?? '').replace(/\D/g, '').slice(0, 11));
  }

  registerOnChange(fn: (value: string) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(disabled: boolean): void {
    this.element.nativeElement.disabled = disabled;
  }

  @HostListener('input')
  onInput(): void {
    this.update(this.element.nativeElement.value);
  }

  @HostListener('paste', ['$event'])
  onPaste(event: ClipboardEvent): void {
    event.preventDefault();
    this.update(event.clipboardData?.getData('text') ?? '');
  }

  @HostListener('keydown', ['$event'])
  onKeydown(event: KeyboardEvent): void {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (['Backspace', 'Delete', 'Tab', 'ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    if (!/^\d$/.test(event.key)) {
      event.preventDefault();
      return;
    }

    const input = this.element.nativeElement;
    const hasSelection = input.selectionStart !== input.selectionEnd;
    if (input.value.replace(/\D/g, '').length >= 11 && !hasSelection) event.preventDefault();
  }

  @HostListener('blur')
  onBlur(): void {
    this.onTouched();
  }

  private update(value: string): void {
    const digits = value.replace(/\D/g, '').slice(0, 11);
    this.element.nativeElement.value = formatPhone(digits);
    this.onChange(digits);
  }
}
