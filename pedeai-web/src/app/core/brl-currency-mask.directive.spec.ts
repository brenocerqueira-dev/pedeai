import { Component } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { BrlCurrencyMaskDirective } from './brl-currency-mask.directive';

@Component({
  standalone: true,
  imports: [ReactiveFormsModule, BrlCurrencyMaskDirective],
  template: '<input appBrlCurrencyMask [formControl]="amount" />',
})
class CurrencyMaskHostComponent {
  amount = new FormControl<number | null>(null);
}

describe('BrlCurrencyMaskDirective', () => {
  let fixture: ComponentFixture<CurrencyMaskHostComponent>;
  let input: HTMLInputElement;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [CurrencyMaskHostComponent] });
    fixture = TestBed.createComponent(CurrencyMaskHostComponent);
    input = fixture.nativeElement.querySelector('input');
    fixture.detectChanges();
  });

  it('formats typed digits while keeping a numeric value in the form control', () => {
    for (const key of '125050') {
      input.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
    }

    expect(input.value).toBe('R$ 1.250,50');
    expect(fixture.componentInstance.amount.value).toBe(1250.5);
  });

  it('formats values written by the form for edit screens', () => {
    fixture.componentInstance.amount.setValue(1250.5);
    fixture.detectChanges();

    expect(input.value).toBe('R$ 1.250,50');
  });

  it('removes only the last digit on backspace', () => {
    for (const key of '125050') {
      input.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
    }
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Backspace', bubbles: true }));

    expect(input.value).toBe('R$ 125,05');
    expect(fixture.componentInstance.amount.value).toBe(125.05);
  });

  it('keeps only digits pasted into the field', () => {
    const paste = new Event('paste', { bubbles: true, cancelable: true });
    Object.defineProperty(paste, 'clipboardData', {
      value: { getData: () => 'R$ 1.250,50' },
    });
    input.dispatchEvent(paste);

    expect(input.value).toBe('R$ 1.250,50');
    expect(fixture.componentInstance.amount.value).toBe(1250.5);
  });
});
