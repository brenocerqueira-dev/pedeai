import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ThemeService } from '../services/theme.service';

@Component({
  selector: 'app-footer',
  standalone: true,
  imports: [RouterLink],
  template: `
    <footer class="footer">
      <div class="footer-main">
        <div class="footer-brand-block">
          <a class="footer-brand" routerLink="/" aria-label="PedeAí — início">
            <img
              [src]="theme.darkMode() ? '/brand/pedeai-horizontal-dark.svg' : '/brand/pedeai-horizontal-light.svg'"
              alt="PedeAí"
              width="166"
              height="36"
            />
          </a>
          <p>Compre. Venda. Conecte-se.</p>
          <span>O próximo bom negócio pode começar com um pedido.</span>
        </div>
        <nav class="footer-links" aria-label="Links rápidos">
          <strong>Explore</strong>
          <a routerLink="/">Início</a>
          <a routerLink="/pedidos">Pedidos</a>
          <a routerLink="/anuncios">Anúncios</a>
          <a routerLink="/cadastro">Criar conta</a>
        </nav>
        <div class="footer-social">
          <strong>Vamos nos conectar</strong>
          <p>Acompanhe e conheça mais sobre o projeto.</p>
          <div class="footer-social-links">
            <a href="https://github.com/brenocerqueira-dev" target="_blank" rel="noopener noreferrer" aria-label="GitHub de Breno Cerqueira">
              <span class="footer-social-icon github-icon" aria-hidden="true"></span> <span>GitHub</span>
            </a>
            <a href="https://www.linkedin.com/in/breno-alexandretec" target="_blank" rel="noopener noreferrer" aria-label="LinkedIn de Breno Cerqueira">
              <span class="footer-social-icon linkedin-icon" aria-hidden="true"></span> <span>LinkedIn</span>
            </a>
          </div>
        </div>
      </div>
      <div class="footer-copyright">
        <p>© {{ currentYear }} PedeAí — Desenvolvido por Breno Cerqueira. Todos os direitos reservados.</p>
      </div>
    </footer>
  `,
  styleUrl: './footer.component.css',
})
export class FooterComponent {
  readonly theme = inject(ThemeService);
  readonly currentYear = new Date().getFullYear();
}
