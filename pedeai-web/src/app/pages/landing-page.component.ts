import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../services/auth.service';

@Component({
  selector: 'app-landing-page',
  standalone: true,
  imports: [RouterLink],
  template: `
    <div class="landing-page">
      <section class="landing-hero" aria-labelledby="landing-title">
        <div class="landing-hero-copy">
          <span class="landing-slogan"><span aria-hidden="true">✦</span> Compre. Venda. Conecte-se.</span>
          <p class="landing-kicker">O marketplace que começa com você</p>
          <h1 id="landing-title">Você pede.<br /><span>A gente conecta.</span></h1>
          <p class="landing-intro">
            Encontre o que procura ou publique o que precisa. O PedeAí aproxima pessoas,
            pedidos e boas oportunidades na sua região.
          </p>
          <div class="landing-actions">
            <a class="button button-primary" routerLink="/pedidos">Explorar Pedidos <span aria-hidden="true">→</span></a>
            <a class="button button-outline" routerLink="/anuncios">Ver Anúncios</a>
          </div>
          <a class="landing-secondary-cta" [routerLink]="auth.isAuthenticated() ? '/pedidos/novo' : '/cadastro'">
            {{ auth.isAuthenticated() ? 'Criar um pedido' : 'Criar Conta Grátis' }}
            <span aria-hidden="true">↗</span>
          </a>
          <div class="landing-trust">
            <span class="landing-trust-icon" aria-hidden="true">✓</span>
            <span>Conexões locais, negociação direta e contato protegido.</span>
          </div>
        </div>
        <div class="landing-hero-art" aria-label="Ilustração de um pedido conectado a uma oferta">
          <div class="landing-art-glow"></div>
          <img class="landing-match-scene" src="/illustrations/match-scene.svg" alt="" />
          <div class="landing-float-label landing-float-top">
            <span class="landing-float-check" aria-hidden="true">✓</span>
            <span><strong>Match encontrado</strong><small>Uma nova conexão por perto</small></span>
          </div>
          <div class="landing-float-label landing-float-bottom">
            <span class="landing-float-spark" aria-hidden="true">✦</span>
            <span><strong>Pedido + oferta</strong><small>Do jeito que você procura</small></span>
          </div>
        </div>
        <a class="landing-scroll" href="#como-funciona"><span aria-hidden="true">↓</span> Descubra como funciona</a>
      </section>

      <section class="landing-how section-anchor" id="como-funciona" aria-labelledby="how-title">
        <div class="landing-section-heading">
          <span class="eyebrow">SIMPLES DE PONTA A PONTA</span>
          <h2 id="how-title">Boas conexões começam com um pedido.</h2>
          <p>Comprar e vender fica mais fácil quando a oportunidade certa encontra a pessoa certa.</p>
        </div>
        <div class="landing-steps">
          <article class="landing-step">
            <span class="landing-step-number">01</span>
            <div class="landing-step-icon" aria-hidden="true">＋</div>
            <h3>Publique</h3>
            <p>Conte o que procura ou anuncie o que quer vender. É rápido e gratuito.</p>
          </article>
          <article class="landing-step">
            <span class="landing-step-number">02</span>
            <div class="landing-step-icon landing-step-match"><img src="/icons/matching.svg" alt="" /></div>
            <h3>Conecte</h3>
            <p>O matching aproxima ofertas e pedidos por categoria, localização e preço.</p>
          </article>
          <article class="landing-step">
            <span class="landing-step-number">03</span>
            <div class="landing-step-icon" aria-hidden="true">↔</div>
            <h3>Negocie</h3>
            <p>Envie uma oferta ou proposta e encontre um acordo que faça sentido.</p>
          </article>
          <article class="landing-step">
            <span class="landing-step-number">04</span>
            <div class="landing-step-icon landing-step-secure" aria-hidden="true">✓</div>
            <h3>Conclua</h3>
            <p>O contato é liberado após o aceite. Você decide como seguir a negociação.</p>
          </article>
        </div>
      </section>

      <section class="landing-benefits" aria-labelledby="benefits-title">
        <div class="landing-benefits-intro">
          <span class="eyebrow">FEITO PARA CONECTAR MELHOR</span>
          <h2 id="benefits-title">Mais que um marketplace.<br /><span>Uma nova forma de encontrar.</span></h2>
          <p>Uma experiência direta, com recursos que ajudam você a chegar mais perto do que procura.</p>
          <a class="text-action" routerLink="/pedidos">Conheça as oportunidades <span aria-hidden="true">→</span></a>
        </div>
        <div class="landing-benefit-grid">
          <article class="landing-benefit-card">
            <img src="/icons/matching.svg" alt="" />
            <h3>Matching inteligente</h3>
            <p>Pedidos e anúncios se encontram por categoria, localização e faixa de preço.</p>
          </article>
          <article class="landing-benefit-card">
            <img src="/icons/location.svg" alt="" />
            <h3>Perto de você</h3>
            <p>Filtre por estado e município com localidades oficiais do IBGE.</p>
          </article>
          <article class="landing-benefit-card">
            <img src="/icons/privacy.svg" alt="" />
            <h3>Privacidade em primeiro lugar</h3>
            <p>Seus dados de contato só são compartilhados depois que uma proposta é aceita.</p>
          </article>
          <article class="landing-benefit-card">
            <img src="/icons/proposal.svg" alt="" />
            <h3>Negocie do seu jeito</h3>
            <p>Envie ofertas para pedidos ou faça propostas diretamente em anúncios.</p>
          </article>
          <article class="landing-benefit-card">
            <img src="/icons/theme.svg" alt="" />
            <h3>Conforto para você</h3>
            <p>Escolha entre os temas claro e escuro para navegar como preferir.</p>
          </article>
        </div>
      </section>

      <section class="landing-cta" aria-labelledby="cta-title">
        <img src="/illustrations/cta-orbit.svg" alt="" aria-hidden="true" />
        <div>
          <span class="landing-slogan landing-slogan-light">Compre. Venda. Conecte-se.</span>
          <h2 id="cta-title">Sua próxima conexão começa aqui.</h2>
          <p>Encontre um pedido ou anuncie o que você tem para oferecer.</p>
        </div>
        <div class="landing-cta-actions">
          <a class="button landing-cta-primary" routerLink="/pedidos">Explorar pedidos <span aria-hidden="true">→</span></a>
          <a class="landing-cta-link" [routerLink]="auth.isAuthenticated() ? '/pedidos/novo' : '/cadastro'">
            {{ auth.isAuthenticated() ? 'Publicar pedido' : 'Criar minha conta' }}
          </a>
        </div>
      </section>
    </div>
  `,
})
export class LandingPageComponent {
  readonly auth = inject(AuthService);
}
