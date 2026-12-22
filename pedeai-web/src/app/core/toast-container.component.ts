import { Component, inject } from '@angular/core';
import { ToastService } from '../services/toast.service';

@Component({
  selector: 'app-toast-container',
  standalone: true,
  template: `
    <div class="toast-stack" aria-live="polite" aria-atomic="false">
      @for (toast of toastService.messages(); track toast.id) {
        <div class="toast" [class]="'toast toast-' + toast.type" role="status">
          <span class="toast-symbol" aria-hidden="true">
            {{ toast.type === 'success' ? '✓' : toast.type === 'info' ? 'i' : toast.type === 'warning' ? '!' : '×' }}
          </span>
          <span class="toast-message">{{ toast.message }}</span>
          <button type="button" aria-label="Fechar aviso" (click)="toastService.dismiss(toast.id)">×</button>
        </div>
      }
    </div>
  `,
})
export class ToastContainerComponent {
  readonly toastService = inject(ToastService);
}
