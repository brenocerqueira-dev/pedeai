import { Component, signal } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { AuthService } from './services/auth.service';
import { NotificacoesService } from './services/notificacoes.service';
import { ThemeService } from './services/theme.service';
import { ToastService } from './services/toast.service';
import { ToastContainerComponent } from './core/toast-container.component';
import { FooterComponent } from './core/footer.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, RouterOutlet, ToastContainerComponent, FooterComponent],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  readonly menuOpen = signal(false);

  constructor(
    readonly auth: AuthService,
    private readonly router: Router,
    readonly theme: ThemeService,
    readonly notificacoes: NotificacoesService,
    private readonly toast: ToastService,
  ) {
    this.router.events
      .pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd))
      .subscribe(() => {
        this.closeMenu();
        if (!this.auth.isAuthenticated()) this.notificacoes.unreadCount.set(0);
        else if (this.router.url !== '/notificacoes') this.notificacoes.atualizarContagem();
      });
  }

  toggleMenu(): void {
    this.menuOpen.update((open) => !open);
  }

  closeMenu(): void {
    this.menuOpen.set(false);
  }

  sair(): void {
    this.auth.logout();
    this.toast.show('info', 'Você saiu da sua conta.');
    void this.router.navigate(['/']);
  }
}
