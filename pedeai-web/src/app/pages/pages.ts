import { Component, OnInit, inject } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AbstractControl, FormControl, FormGroup, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { FormsModule } from '@angular/forms';
import {
  Anuncio,
  AnuncioRequest,
  AuthResponse,
  Categoria,
  LocalidadeCidade,
  LocalidadeEstado,
  Notificacao,
  Oferta,
  Pedido,
  PedidoRequest,
  PerfilUsuario,
  PropostaAnuncio,
} from '../models/market.models';
import { AnunciosService } from '../services/anuncios.service';
import { AuthService } from '../services/auth.service';
import { CategoriasService } from '../services/categorias.service';
import { IbgeService } from '../services/ibge.service';
import { NotificacoesService } from '../services/notificacoes.service';
import { OfertasService } from '../services/ofertas.service';
import { PedidosService } from '../services/pedidos.service';
import { PropostasAnuncioService } from '../services/propostas-anuncio.service';
import { ToastService } from '../services/toast.service';
import { UploadsService } from '../services/uploads.service';
import { UsuariosService } from '../services/usuarios.service';
import { PhoneMaskDirective } from '../core/phone-mask.directive';
import { BrlCurrencyMaskDirective } from '../core/brl-currency-mask.directive';
import { matchingAlertMessage } from '../core/matching-alert-count';
import { notificationAction } from '../core/notification-action';
import {
  EMAIL_PATTERN,
  NAME_PATTERN,
  STATE_PATTERN,
  brazilianPhoneValidator,
  passwordConfirmationValidator,
} from '../core/form-validators';

function errorMessage(error: unknown): string {
  if (error instanceof HttpErrorResponse) {
    const body = error.error;
    if (typeof body === 'string') return body;
    if (body && typeof body.message === 'string') return body.message;
    if (body && typeof body.title === 'string') return body.title;
  }
  return 'Não foi possível concluir a solicitação. Tente novamente.';
}

function inputErrorMessage(
  control: AbstractControl | null,
  field: string,
  visible: boolean,
  groupErrors?: ValidationErrors | null,
): string {
  if (!control || !visible || control.valid) {
    if (visible && groupErrors?.['passwordMismatch'] && field === 'confirmarSenha') {
      return 'As senhas não correspondem.';
    }
    return '';
  }

  const errors = control.errors ?? {};
  if (errors['required']) {
    const requiredMessages: Record<string, string> = {
      nome: 'Informe seu nome.',
      sobrenome: 'Informe seu sobrenome.',
      email: 'Informe seu e-mail.',
      senha: 'Informe sua senha.',
      confirmarSenha: 'Confirme sua senha.',
      estado: 'Selecione um estado.',
      cidade: 'Selecione uma cidade.',
      aceitouTermos: 'É necessário aceitar os Termos e Condições e a LGPD.',
    };
    return requiredMessages[field] ?? `Informe ${field}.`;
  }
  if (errors['minlength']) {
    return field === 'senha'
      ? 'A senha deve ter pelo menos 8 caracteres.'
      : 'Este campo deve ter pelo menos 2 letras.';
  }
  if (errors['pattern']) {
    if (field === 'email') return 'Informe um e-mail válido, como usuario@dominio.com.';
    if (field === 'estado') return 'Selecione uma sigla de UF válida.';
    return 'Use apenas letras e espaços simples.';
  }
  if (errors['min']) return 'A senha deve ter pelo menos 8 caracteres.';
  if (errors['phoneDdd']) return 'Informe um DDD brasileiro válido.';
  if (errors['phoneLength']) return 'Informe um telefone com DDD e 10 ou 11 dígitos.';
  if (errors['phoneRepeated']) return 'Informe um telefone válido, sem sequências repetidas.';
  if (groupErrors?.['passwordMismatch'] && field === 'confirmarSenha') {
    return 'As senhas não correspondem.';
  }
  return 'Confira este campo.';
}

function safeInternalReturnUrl(value: string | null): string | null {
  if (!value || !value.startsWith('/') || value.startsWith('//') || value.includes('\\')) return null;
  return value;
}

@Component({
  standalone: true,
  imports: [FormsModule, RouterLink, CurrencyPipe, DatePipe],
  template: `
    <section class="feed-page">
      <div class="hero hero-green">
        <div>
          <span class="eyebrow">COMPRAS DO SEU JEITO</span>
          <h1>Você pede.<br />A gente conecta.</h1>
          <p>Encontre o que procura ou publique seu pedido e receba ofertas de vendedores.</p>
        </div>
        <div class="hero-mark" aria-hidden="true">↗</div>
      </div>

      <div class="section-heading">
        <div>
          <span class="eyebrow">OPORTUNIDADES DA COMUNIDADE</span>
          <h2>Pedidos recentes</h2>
        </div>
        <span class="result-count">{{ pedidos.length }} pedidos</span>
      </div>

      <div class="filter-panel">
        <label class="search-control">
          <span class="control-icon">⌕</span>
          <input [(ngModel)]="busca" name="busca" placeholder="O que você está procurando?" (keyup.enter)="filtrar()" />
        </label>
        <select [(ngModel)]="categoriaId" name="categoria">
          <option value="">Todas as categorias</option>
          @for (categoria of categorias; track categoria.id) {
            <option [value]="categoria.id">{{ categoria.nome }}</option>
          }
        </select>
        <select [(ngModel)]="estado" name="estado" (ngModelChange)="carregarCidades()">
          <option value="">Todos os estados</option>
          @for (uf of estados; track uf.id) {
            <option [value]="uf.sigla">{{ uf.nome }} ({{ uf.sigla }})</option>
          }
        </select>
        <select [(ngModel)]="cidade" name="cidade" [disabled]="!estado">
          <option value="">Todas as cidades</option>
          @for (municipio of cidades; track municipio.id) {
            <option [value]="municipio.nome">{{ municipio.nome }}</option>
          }
        </select>
        <button class="button button-primary" type="button" (click)="filtrar()">Buscar</button>
      </div>

      @if (erro) { <div class="alert alert-error">{{ erro }}</div> }
      @if (carregando) { <div class="loading-state" role="status"><span class="loading-spinner" aria-hidden="true"></span>Buscando pedidos...</div> }
      @if (!carregando && pedidos.length === 0) {
        <div class="empty-state">
          <div class="empty-icon">⌕</div>
          <h3>Nenhum pedido por aqui ainda</h3>
          <p>Experimente mudar os filtros ou publique o que você está procurando.</p>
        </div>
      }

      <div class="listing-grid">
        @for (pedido of pedidos; track pedido.id) {
          <article class="listing-card">
            @if (pedido.fotoUrl) { <img class="listing-photo" [src]="pedido.fotoUrl" [alt]="'Foto de referência: ' + pedido.titulo" /> }
            @else { <div class="listing-photo listing-photo-placeholder" aria-hidden="true">⌕</div> }
            <div class="card-topline">
              <span class="category-pill">{{ pedido.categoria || 'Geral' }}</span>
              <span class="date-label">{{ pedido.criadoEm | date:'dd MMM' }}</span>
            </div>
            <h3>{{ pedido.titulo }}</h3>
            <p class="card-description">{{ pedido.descricao || 'Sem descrição adicional.' }}</p>
            <div class="price-row">
              <span class="price-caption">ATÉ</span>
              <strong>{{ pedido.precoMaximo | currency:'BRL' }}</strong>
            </div>
            <div class="card-meta">
              <span>⌖ {{ pedido.cidade }}, {{ pedido.estado }}</span>
              <span>{{ pedido.condicaoAceita }}</span>
            </div>
            <div class="card-bottom">
              <span>{{ pedido.totalOfertas || 0 }} ofertas</span>
              <a class="text-action" [routerLink]="['/pedidos', pedido.id]">{{ ehComprador(pedido) ? 'Gerenciar pedido' : 'Ver pedido' }} <span>→</span></a>
            </div>
          </article>
        }
      </div>
    </section>
  `,
})
export class PedidosFeedPage implements OnInit {
  pedidos: Pedido[] = [];
  categorias: Categoria[] = [];
  estados: LocalidadeEstado[] = [];
  cidades: LocalidadeCidade[] = [];
  busca = '';
  categoriaId = '';
  estado = '';
  cidade = '';
  carregando = false;
  erro = '';

  private readonly pedidosService = inject(PedidosService);
  private readonly categoriasService = inject(CategoriasService);
  private readonly ibgeService = inject(IbgeService);
  private readonly auth = inject(AuthService);

  ehComprador(pedido: Pedido): boolean {
    return this.auth.getCurrentUser()?.usuarioId === pedido.compradorId;
  }

  ngOnInit(): void {
    this.categoriasService.listar().subscribe({
      next: (data) => (this.categorias = data),
      error: (error: unknown) => (this.erro = errorMessage(error)),
    });
    this.ibgeService.listarEstados().subscribe({
      next: (data) => (this.estados = data),
      error: (error: unknown) => (this.erro = errorMessage(error)),
    });
    this.filtrar();
  }

  carregarCidades(): void {
    this.cidade = '';
    this.cidades = [];
    if (this.estado) {
      this.ibgeService.listarCidades(this.estado).subscribe({
        next: (data) => (this.cidades = data),
        error: (error: unknown) => (this.erro = errorMessage(error)),
      });
    }
  }

  filtrar(): void {
    this.carregando = true;
    this.erro = '';
    this.pedidosService
      .listar({
        categoriaId: this.categoriaId ? Number(this.categoriaId) : undefined,
        estado: this.estado || undefined,
        cidade: this.cidade || undefined,
        busca: this.busca.trim() || undefined,
      })
      .subscribe({
        next: (data) => {
          this.pedidos = data;
          this.carregando = false;
        },
        error: (error: unknown) => {
          this.erro = errorMessage(error);
          this.carregando = false;
        },
      });
  }
}

@Component({
  standalone: true,
  imports: [FormsModule, RouterLink, CurrencyPipe, DatePipe, BrlCurrencyMaskDirective],
  template: `
    <section class="content-page">
      <a class="back-link" routerLink="/anuncios">← Voltar aos anúncios</a>
      @if (erro) { <div class="alert alert-error">{{ erro }}</div> }
      @if (carregando) { <div class="loading-state">Carregando anúncio...</div> }
      @if (anuncio) {
        <div class="detail-layout">
          <article class="detail-main">
            <div class="detail-overline"><span class="category-pill">{{ anuncio.categoria }}</span><span class="status-pill status-green">{{ anuncio.status }}</span></div>
            @if (anuncio.fotoUrl) { <img class="detail-photo" [src]="anuncio.fotoUrl" [alt]="anuncio.titulo" /> }
            @else { <div class="detail-photo detail-photo-placeholder" aria-hidden="true">◇</div> }
            <h1>{{ anuncio.titulo }}</h1>
            <p class="detail-description">{{ anuncio.descricao || 'O vendedor não adicionou uma descrição.' }}</p>
            <div class="detail-price"><span>PREÇO</span><strong>{{ anuncio.preco | currency:'BRL' }}</strong></div>
            <div class="detail-facts">
              <div><span>LOCALIZAÇÃO</span><strong>{{ anuncio.cidade }}, {{ anuncio.estado }}</strong></div>
              <div><span>CONDIÇÃO</span><strong>{{ anuncio.condicao }}</strong></div>
              <div><span>CATEGORIA</span><strong>{{ anuncio.categoria }}</strong></div>
              <div><span>VENDEDOR</span><strong>{{ anuncio.vendedor || 'Membro PedeAí' }}</strong></div>
            </div>
            @if (ehVendedor) { <a class="button button-outline detail-edit" [routerLink]="['/anuncios', anuncio.id, 'editar']">Editar anúncio</a> }
          </article>
          <aside class="form-card offer-card">
            @if (ehVendedor) {
              <span class="eyebrow">PROPOSTAS RECEBIDAS</span><h2>Negocie com a comunidade</h2>
              <div class="alert">Este anúncio pertence a você. Aqui você pode acompanhar as propostas recebidas.</div>
              @if (!propostas.length) { <p class="muted">Ainda não há propostas para este anúncio.</p> }
              @for (proposta of propostas; track proposta.id) {
                <article class="offer-item" [id]="'proposta-' + proposta.id">
                  <div class="offer-item-head"><strong>{{ proposta.preco | currency:'BRL' }}</strong><span class="status-pill" [class.status-green]="proposta.status === 'Aceita'">{{ proposta.status }}</span></div>
                  @if (proposta.compradorFotoUrl) { <img class="dashboard-photo" [src]="proposta.compradorFotoUrl" [alt]="'Foto de ' + proposta.comprador" /> }
                  <p>{{ proposta.mensagem || 'Sem mensagem adicional.' }}</p><small>Por {{ proposta.comprador || 'comprador' }} · {{ proposta.criadaEm | date:'dd/MM/yyyy · HH:mm' }}</small>
                  @if (proposta.contatoLiberado; as contato) { <div class="contact-panel"><b>Contato liberado</b><span>{{ contato.nome }}</span><a [href]="'mailto:' + contato.email">{{ contato.email }}</a>@if (contato.telefone) { <span>{{ contato.telefone }}</span> }</div> }
                  @if (proposta.status === 'Pendente' && anuncio.status === 'Ativo') {
                    <div class="button-row"><button type="button" class="button button-primary button-small" (click)="responder(proposta, true)">Aceitar</button><button type="button" class="button button-outline button-small" (click)="responder(proposta, false)">Recusar</button></div>
                  }
                </article>
              }
            } @else if (auth.isAuthenticated()) {
              <span class="eyebrow">FAÇA UMA PROPOSTA</span><h2>Quer negociar?</h2>
              @if (contatoVendedor; as contato) { <div class="contact-panel"><b>Proposta aceita · contato liberado</b><span>{{ contato.nome }}</span><a [href]="'mailto:' + contato.email">{{ contato.email }}</a>@if (contato.telefone) { <span>{{ contato.telefone }}</span> }</div> }
              @if (propostaPendente) { <div class="alert alert-success">Você já enviou uma proposta pendente para este anúncio.</div> }
              @if (feedback) { <div class="alert alert-success">{{ feedback }}</div> }
              @if (anuncio.status === 'Ativo' && !propostaPendente && !contatoVendedor) {
                <form (ngSubmit)="enviar()">
                  <label class="field"><span>Sua proposta</span><input type="text" inputmode="numeric" autocomplete="off" appBrlCurrencyMask name="preco" [(ngModel)]="preco" required /></label>
                  <label class="field"><span>Mensagem <small>(opcional)</small></span><textarea name="mensagem" [(ngModel)]="mensagem" rows="3"></textarea></label>
                  <button class="button button-primary button-wide" [disabled]="enviando" type="submit">{{ enviando ? 'Enviando...' : 'Enviar proposta' }}</button>
                </form>
              } @else if (anuncio.status !== 'Ativo') { <div class="alert">Este anúncio não está mais disponível.</div> }
            } @else {
              <span class="eyebrow">INTERESSADO?</span><h2>Entre para enviar uma proposta</h2>
              <a class="button button-primary button-wide" routerLink="/login">Entrar na conta</a>
            }
          </aside>
        </div>
      }
    </section>
  `,
})
export class AnuncioDetailPage implements OnInit {
  anuncio: Anuncio | null = null;
  propostas: PropostaAnuncio[] = [];
  carregando = true;
  enviando = false;
  erro = '';
  feedback = '';
  preco: number | null = null;
  mensagem = '';
  ehVendedor = false;

  private readonly route = inject(ActivatedRoute);
  private readonly anuncios = inject(AnunciosService);
  private readonly propostasService = inject(PropostasAnuncioService);
  private readonly toast = inject(ToastService);
  readonly auth = inject(AuthService);

  get propostaPendente(): boolean {
    return this.propostas.some((proposta) => proposta.status === 'Pendente');
  }

  get contatoVendedor(): PropostaAnuncio['contatoVendedor'] {
    return this.propostas.find((proposta) => proposta.status === 'Aceita')?.contatoLiberado ?? null;
  }

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    this.anuncios.obter(id).subscribe({
      next: (anuncio) => {
        this.anuncio = anuncio;
        this.ehVendedor = this.auth.getCurrentUser()?.usuarioId === anuncio.vendedorId;
        this.carregando = false;
        if (this.auth.isAuthenticated()) this.carregarPropostas(id);
      },
      error: (error: unknown) => this.reportError(error),
    });
  }

  enviar(): void {
    if (!this.anuncio || !this.preco || this.preco <= 0) {
      this.toast.show('warning', 'Informe um valor de proposta maior que zero.');
      return;
    }
    this.enviando = true;
    this.propostasService.criar(this.anuncio.id, {
      preco: this.preco,
      mensagem: this.mensagem.trim() || undefined,
    }).subscribe({
      next: () => {
        this.feedback = 'Proposta enviada. O vendedor foi notificado.';
        this.toast.show('success', 'Proposta enviada com sucesso.');
        this.enviando = false;
        this.carregarPropostas(this.anuncio!.id);
      },
      error: (error: unknown) => {
        this.reportError(error);
        this.enviando = false;
      },
    });
  }

  responder(proposta: PropostaAnuncio, aceitar: boolean): void {
    const action = aceitar
      ? this.propostasService.aceitar(proposta.id)
      : this.propostasService.recusar(proposta.id);
    action.subscribe({
      next: () => {
        if (aceitar && this.anuncio) this.anuncio.status = 'Vendido';
        this.toast.show(aceitar ? 'success' : 'warning', aceitar ? 'Proposta aceita.' : 'Proposta recusada.');
        if (this.anuncio) this.carregarPropostas(this.anuncio.id);
      },
      error: (error: unknown) => this.reportError(error),
    });
  }

  private carregarPropostas(id: number): void {
    this.propostasService.listarDoAnuncio(id).subscribe({
      next: (data) => {
        this.propostas = data;
        this.scrollToRequestedProposal();
      },
      error: (error: unknown) => this.reportError(error),
    });
  }

  private scrollToRequestedProposal(): void {
    const propostaId = Number(this.route.snapshot.queryParamMap?.get('propostaId'));
    if (!propostaId || !this.propostas.some((proposta) => proposta.id === propostaId)) return;

    globalThis.setTimeout(() => {
      document.getElementById(`proposta-${propostaId}`)?.scrollIntoView({ block: 'center' });
    });
  }

  private reportError(error: unknown): void {
    this.erro = errorMessage(error);
    this.toast.show('error', this.erro);
    this.carregando = false;
  }
}

@Component({
  standalone: true,
  imports: [FormsModule, RouterLink, CurrencyPipe],
  template: `
    <section class="feed-page">
      <div class="hero hero-peach">
        <div>
          <span class="eyebrow">ACHADOS DA COMUNIDADE</span>
          <h1>Tem alguém<br />vendendo por aí.</h1>
          <p>Explore anúncios de pessoas próximas e encontre seu próximo achado.</p>
        </div>
        <div class="hero-mark" aria-hidden="true">⌖</div>
      </div>
      <div class="section-heading">
        <div><span class="eyebrow">PRODUTOS DISPONÍVEIS</span><h2>Anúncios ativos</h2></div>
        <span class="result-count">{{ anuncios.length }} anúncios</span>
      </div>
      <div class="filter-panel">
        <label class="search-control"><span class="control-icon">⌕</span>
          <input [(ngModel)]="busca" name="busca" placeholder="Buscar um produto..." (keyup.enter)="filtrar()" />
        </label>
        <select [(ngModel)]="categoriaId" name="categoria"><option value="">Todas as categorias</option>
          @for (categoria of categorias; track categoria.id) { <option [value]="categoria.id">{{ categoria.nome }}</option> }
        </select>
        <select [(ngModel)]="estado" name="estado" (ngModelChange)="carregarCidades()"><option value="">Todos os estados</option>
          @for (uf of estados; track uf.id) { <option [value]="uf.sigla">{{ uf.nome }} ({{ uf.sigla }})</option> }
        </select>
        <select [(ngModel)]="cidade" name="cidade" [disabled]="!estado"><option value="">Todas as cidades</option>
          @for (municipio of cidades; track municipio.id) { <option [value]="municipio.nome">{{ municipio.nome }}</option> }
        </select>
        <button class="button button-primary" type="button" (click)="filtrar()">Buscar</button>
      </div>
      @if (erro) { <div class="alert alert-error">{{ erro }}</div> }
      @if (carregando) { <div class="loading-state">Carregando anúncios...</div> }
      @if (!carregando && anuncios.length === 0) {
        <div class="empty-state"><div class="empty-icon">◇</div><h3>Nenhum anúncio encontrado</h3>
          <p>Volte mais tarde ou publique um anúncio para a comunidade.</p></div>
      }
      <div class="listing-grid">
        @for (anuncio of anuncios; track anuncio.id) {
          <a class="listing-card listing-card-link" [routerLink]="['/anuncios', anuncio.id]">
            @if (anuncio.fotoUrl) { <img class="listing-photo" [src]="anuncio.fotoUrl" [alt]="anuncio.titulo" /> }
            @else { <div class="listing-photo listing-photo-placeholder" aria-hidden="true">◇</div> }
            <div class="card-topline"><span class="category-pill">{{ anuncio.categoria || 'Geral' }}</span>
              <span class="status-pill status-green">{{ anuncio.condicao }}</span></div>
            <h3>{{ anuncio.titulo }}</h3>
            <p class="card-description">{{ anuncio.descricao || 'Fale com o vendedor para saber mais.' }}</p>
            <div class="price-row"><strong>{{ anuncio.preco | currency:'BRL' }}</strong></div>
            <div class="card-meta"><span>⌖ {{ anuncio.cidade }}, {{ anuncio.estado }}</span><span>{{ anuncio.vendedor || 'Vendedor' }}</span></div>
            <div class="card-bottom"><span>Disponível agora</span><span class="text-action">{{ ehDono(anuncio) ? 'Gerenciar anúncio' : 'Ver anúncio' }} →</span></div>
          </a>
        }
      </div>
    </section>
  `,
})
export class AnunciosFeedPage implements OnInit {
  anuncios: Anuncio[] = [];
  categorias: Categoria[] = [];
  estados: LocalidadeEstado[] = [];
  cidades: LocalidadeCidade[] = [];
  busca = '';
  categoriaId = '';
  estado = '';
  cidade = '';
  carregando = false;
  erro = '';

  private readonly service = inject(AnunciosService);
  private readonly categoriasService = inject(CategoriasService);
  private readonly ibge = inject(IbgeService);
  private readonly auth = inject(AuthService);

  ehDono(anuncio: Anuncio): boolean {
    return this.auth.getCurrentUser()?.usuarioId === anuncio.vendedorId;
  }

  ngOnInit(): void {
    this.categoriasService.listar().subscribe({
      next: (data) => (this.categorias = data),
      error: (error: unknown) => (this.erro = errorMessage(error)),
    });
    this.ibge.listarEstados().subscribe({
      next: (data) => (this.estados = data),
      error: (error: unknown) => (this.erro = errorMessage(error)),
    });
    this.filtrar();
  }

  carregarCidades(): void {
    this.cidade = '';
    this.cidades = [];
    if (this.estado) {
      this.ibge.listarCidades(this.estado).subscribe({
        next: (data) => (this.cidades = data),
        error: (error: unknown) => (this.erro = errorMessage(error)),
      });
    }
  }

  filtrar(): void {
    this.carregando = true;
    this.erro = '';
    this.service
      .listar({
        categoriaId: this.categoriaId ? Number(this.categoriaId) : undefined,
        estado: this.estado || undefined,
        cidade: this.cidade || undefined,
        busca: this.busca.trim() || undefined,
      })
      .subscribe({
        next: (data) => {
          this.anuncios = data;
          this.carregando = false;
        },
        error: (error: unknown) => {
          this.erro = errorMessage(error);
          this.carregando = false;
        },
      });
  }
}

@Component({
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <section class="auth-layout">
      <div class="auth-intro">
        <span class="eyebrow">BOM TER VOCÊ DE VOLTA</span>
        <h1>Seu próximo negócio começa aqui.</h1>
        <p>Entre para acompanhar seus pedidos, ofertas e tudo o que acontece na sua área.</p>
        <div class="auth-note"><span>✦</span> Comprar e vender nunca foi tão direto.</div>
      </div>
      <form class="form-card auth-card" [formGroup]="loginForm" (ngSubmit)="entrar()" novalidate>
        <span class="eyebrow">ACESSO À CONTA</span>
        <h2>Entrar</h2>
        <p class="form-subtitle">Acesse sua conta PedeAí.</p>
        @if (erro) { <div class="alert alert-error">{{ erro }}</div> }
        <label class="field">
          <span>E-mail</span>
          <input type="email" formControlName="email" autocomplete="email" (input)="normalizarEmail()" />
          @if (campoErro('email')) { <small class="field-error">{{ campoErro('email') }}</small> }
        </label>
        <label class="field">
          <span>Senha</span>
          <input type="password" formControlName="senha" autocomplete="current-password" />
          @if (campoErro('senha')) { <small class="field-error">{{ campoErro('senha') }}</small> }
        </label>
        <button class="button button-primary button-wide" [disabled]="enviando || (submitted && loginForm.invalid)" type="submit">{{ enviando ? 'Entrando...' : 'Entrar na conta' }}</button>
        <p class="form-footnote">Ainda não tem uma conta? <a routerLink="/cadastro">Cadastre-se</a></p>
      </form>
    </section>
  `,
})
export class LoginPage {
  readonly loginForm = new FormGroup({
    email: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.pattern(EMAIL_PATTERN)] }),
    senha: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
  });
  erro = '';
  enviando = false;
  submitted = false;
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly toast = inject(ToastService);

  campoErro(field: string): string {
    const control = this.loginForm.get(field);
    return inputErrorMessage(control, field, this.submitted || !!control?.touched);
  }

  normalizarEmail(): void {
    const control = this.loginForm.controls.email;
    const email = control.value.replace(/\s/g, '');
    if (email !== control.value) control.setValue(email, { emitEvent: false });
  }

  entrar(): void {
    this.submitted = true;
    this.erro = '';
    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      this.toast.show('warning', 'Revise o e-mail e a senha antes de entrar.');
      return;
    }

    if (this.enviando) return;
    this.enviando = true;
    this.auth.login({
      email: this.loginForm.controls.email.value.trim(),
      senha: this.loginForm.controls.senha.value,
    }).subscribe({
      next: (_response: AuthResponse) => {
        this.toast.show('success', 'Login realizado com sucesso.');
        const returnUrl = safeInternalReturnUrl(this.route.snapshot.queryParamMap.get('returnUrl'));
        void this.router.navigateByUrl(returnUrl ?? '/pedidos');
      },
      error: (error: unknown) => {
        this.erro = errorMessage(error);
        this.toast.show('error', this.erro);
        this.enviando = false;
      },
    });
  }
}

@Component({
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, PhoneMaskDirective],
  template: `
    <section class="auth-layout register-layout">
      <div class="auth-intro">
        <span class="eyebrow">BEM-VINDO À NOVA FORMA DE NEGOCIAR</span>
        <h1>O que você procura está mais perto.</h1>
        <p>Crie sua conta grátis e conecte-se a pessoas da sua região.</p>
        <div class="auth-note"><span>✦</span> Uma comunidade feita de bons encontros.</div>
      </div>
      <form class="form-card auth-card" [formGroup]="cadastroForm" (ngSubmit)="cadastrar()" novalidate>
        <span class="eyebrow">COMECE AGORA</span><h2>Criar conta</h2>
        <p class="form-subtitle">Leva só um minutinho.</p>
        @if (erro) { <div class="alert alert-error">{{ erro }}</div> }
        <div class="field-row">
          <label class="field">
            <span>Nome</span>
            <input formControlName="nome" autocomplete="given-name" />
            @if (campoErro('nome')) { <small class="field-error">{{ campoErro('nome') }}</small> }
          </label>
          <label class="field">
            <span>Sobrenome</span>
            <input formControlName="sobrenome" autocomplete="family-name" />
            @if (campoErro('sobrenome')) { <small class="field-error">{{ campoErro('sobrenome') }}</small> }
          </label>
        </div>
        <label class="field">
          <span>E-mail</span>
          <input type="email" formControlName="email" autocomplete="email" (input)="normalizarEmail()" />
          @if (campoErro('email')) { <small class="field-error">{{ campoErro('email') }}</small> }
        </label>
        <label class="field">
          <span>Senha <small>(mínimo de 8 caracteres)</small></span>
          <input type="password" formControlName="senha" autocomplete="new-password" />
          @if (campoErro('senha')) { <small class="field-error">{{ campoErro('senha') }}</small> }
        </label>
        <label class="field">
          <span>Confirmar senha</span>
          <input type="password" formControlName="confirmarSenha" autocomplete="new-password" />
          @if (campoErro('confirmarSenha')) { <small class="field-error">{{ campoErro('confirmarSenha') }}</small> }
        </label>
        <label class="field">
          <span>Telefone <small>(opcional)</small></span>
          <input type="tel" formControlName="telefone" appPhoneMask autocomplete="tel" inputmode="numeric" placeholder="(11) 91234-5678" />
          @if (campoErro('telefone')) { <small class="field-error">{{ campoErro('telefone') }}</small> }
        </label>
        <div class="field-row">
          <label class="field"><span>Estado</span><select formControlName="estado" (change)="carregarCidades()">
            <option value="">Selecione</option>@for (uf of estados; track uf.id) { <option [value]="uf.sigla">{{ uf.sigla }} · {{ uf.nome }}</option> }
          </select>@if (campoErro('estado')) { <small class="field-error">{{ campoErro('estado') }}</small> }</label>
          <label class="field"><span>Cidade</span><select formControlName="cidade" [disabled]="!cadastroForm.controls.estado.value">
            <option value="">Selecione</option>@for (municipio of cidades; track municipio.id) { <option [value]="municipio.nome">{{ municipio.nome }}</option> }
          </select>@if (campoErro('cidade')) { <small class="field-error">{{ campoErro('cidade') }}</small> }</label>
        </div>
        <label class="terms-check">
          <input type="checkbox" formControlName="aceitouTermos" />
          <span>Li e concordo com os <a href="https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709.htm" target="_blank" rel="noopener noreferrer">Termos e Condições e com a Lei Geral de Proteção de Dados (LGPD)</a>.</span>
        </label>
        @if (campoErro('aceitouTermos')) { <p class="terms-warning">{{ campoErro('aceitouTermos') }}</p> }
        <button class="button button-primary button-wide" [disabled]="enviando || (submitted && cadastroForm.invalid)" type="submit">{{ enviando ? 'Criando conta...' : 'Criar minha conta' }}</button>
        <p class="form-footnote">Já tem uma conta? <a routerLink="/login">Entrar</a></p>
      </form>
    </section>
  `,
})
export class CadastroPage implements OnInit {
  readonly cadastroForm = new FormGroup(
    {
      nome: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.minLength(2), Validators.pattern(NAME_PATTERN)] }),
      sobrenome: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.minLength(2), Validators.pattern(NAME_PATTERN)] }),
      email: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.pattern(EMAIL_PATTERN)] }),
      senha: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.minLength(8)] }),
      confirmarSenha: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      telefone: new FormControl('', { nonNullable: true, validators: [brazilianPhoneValidator] }),
      estado: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.pattern(STATE_PATTERN)] }),
      cidade: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      aceitouTermos: new FormControl(false, { nonNullable: true, validators: [Validators.requiredTrue] }),
    },
    { validators: [passwordConfirmationValidator] },
  );
  estados: LocalidadeEstado[] = [];
  cidades: LocalidadeCidade[] = [];
  erro = '';
  enviando = false;
  submitted = false;

  private readonly ibge = inject(IbgeService);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);

  ngOnInit(): void {
    this.ibge.listarEstados().subscribe({
      next: (data) => (this.estados = data),
      error: (error: unknown) => (this.erro = errorMessage(error)),
    });
  }

  carregarCidades(): void {
    this.cadastroForm.controls.cidade.setValue('');
    this.cidades = [];
    const estado = this.cadastroForm.controls.estado.value;
    if (estado) {
      this.ibge.listarCidades(estado).subscribe({
        next: (data) => (this.cidades = data),
        error: (error: unknown) => (this.erro = errorMessage(error)),
      });
    }
  }

  campoErro(field: string): string {
    const control = this.cadastroForm.get(field);
    return inputErrorMessage(
      control,
      field,
      this.submitted || !!control?.touched,
      this.cadastroForm.errors,
    );
  }

  normalizarEmail(): void {
    const control = this.cadastroForm.controls.email;
    const email = control.value.replace(/\s/g, '');
    if (email !== control.value) control.setValue(email, { emitEvent: false });
  }

  cadastrar(): void {
    this.submitted = true;
    if (this.cadastroForm.invalid) {
      this.cadastroForm.markAllAsTouched();
      const message = this.cadastroForm.controls.aceitouTermos.invalid
        ? 'É necessário aceitar os Termos e Condições e a LGPD para criar sua conta.'
        : 'Revise os campos destacados antes de criar sua conta.';
      this.toast.show('warning', message);
      return;
    }
    if (this.enviando) return;
    this.erro = '';
    this.enviando = true;
    const { nome, sobrenome, email, senha, telefone, estado, cidade } = this.cadastroForm.getRawValue();
    this.auth
      .register({
        nome: `${nome.trim()} ${sobrenome.trim()}`.trim(),
        email: email.trim().toLowerCase(),
        senha,
        telefone: telefone || undefined,
        estado,
        cidade,
      })
      .subscribe({
        next: () => {
          this.toast.show('success', 'Sua conta foi criada com sucesso.');
          void this.router.navigate(['/pedidos']);
        },
        error: (error: unknown) => {
          this.erro = errorMessage(error);
          this.toast.show('error', this.erro);
          this.enviando = false;
        },
      });
  }
}

@Component({
  standalone: true,
  imports: [FormsModule, RouterLink, BrlCurrencyMaskDirective],
  template: `
    <section class="content-page narrow-page">
      <a class="back-link" [routerLink]="isPedido ? '/pedidos' : '/anuncios'">← Voltar</a>
      <div class="page-heading">
        <span class="eyebrow">{{ isPedido ? 'ENCONTRE O QUE PROCURA' : 'COMPARTILHE COM A COMUNIDADE' }}</span>
        <h1>{{ editing ? (isPedido ? 'Editar pedido' : 'Editar anúncio') : (isPedido ? 'Criar um pedido' : 'Criar um anúncio') }}</h1>
        <p>{{ isPedido ? 'Conte o que você procura e receba ofertas de vendedores.' : 'Publique seu produto e encontre quem está procurando.' }}</p>
      </div>
      @if (sucesso !== null) {
        <div class="success-panel">
          <div class="success-check">✓</div>
          <h2>{{ editing ? (isPedido ? 'Pedido atualizado!' : 'Anúncio atualizado!') : (isPedido ? 'Pedido publicado!' : 'Anúncio publicado!') }}</h2>
          <p>{{ editing ? 'Suas alterações foram salvas.' : matchingAlertMessage(sucesso, isPedido ? 'vendedores' : 'compradores') }}</p>
          <a class="button button-primary" [routerLink]="isPedido ? '/pedidos' : '/anuncios'">Ver {{ isPedido ? 'pedidos' : 'anúncios' }}</a>
        </div>
      } @else {
        <form class="form-card listing-form" (ngSubmit)="salvar()">
          @if (erro) { <div class="alert alert-error">{{ erro }}</div> }
          <div class="field-row">
            <label class="field"><span>Categoria</span><select name="categoriaId" [(ngModel)]="categoriaId" required>
              <option value="">Selecione uma categoria</option>@for (categoria of categorias; track categoria.id) { <option [value]="categoria.id">{{ categoria.nome }}</option> }
            </select></label>
            <label class="field"><span>{{ isPedido ? 'Condição aceita' : 'Condição' }}</span><select name="condicao" [(ngModel)]="condicao" required>
              @if (isPedido) { <option value="Qualquer">Qualquer condição</option> }
              <option value="Novo">Novo</option><option value="Usado">Usado</option>
            </select></label>
          </div>
          <label class="field"><span>Título</span><input name="titulo" [(ngModel)]="titulo" required maxlength="120" placeholder="Ex.: Bicicleta aro 29" /></label>
          <label class="field"><span>Descrição <small>(opcional)</small></span><textarea name="descricao" [(ngModel)]="descricao" rows="4" placeholder="Adicione detalhes que ajudem a comunidade..."></textarea></label>
          <div class="field">
            <span>Foto {{ isPedido ? 'de referência' : 'do produto' }} <small>(opcional · JPG, PNG ou WEBP até 5 MB)</small></span>
            <label class="image-upload-control">
              <input type="file" accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp" [disabled]="enviandoFoto" (change)="selecionarFoto($event)" />
              <span>{{ enviandoFoto ? 'Enviando imagem...' : 'Escolher imagem' }}</span>
            </label>
            @if (fotoUrl) {
              <div class="image-preview-wrap"><img class="image-preview" [src]="fotoUrl" alt="Pré-visualização da imagem" />
                <button class="button button-outline button-small" type="button" (click)="removerFoto()">Remover foto</button>
              </div>
            }
          </div>
          <label class="field"><span>{{ isPedido ? 'Preço máximo' : 'Preço' }}</span><input type="text" inputmode="numeric" autocomplete="off" appBrlCurrencyMask name="preco" [(ngModel)]="preco" required /></label>
          <div class="field-row">
            <label class="field"><span>Estado</span><select name="estado" [(ngModel)]="estado" required (ngModelChange)="carregarCidades()">
              <option value="">Selecione</option>@for (uf of estados; track uf.id) { <option [value]="uf.sigla">{{ uf.sigla }} · {{ uf.nome }}</option> }
            </select></label>
            <label class="field"><span>Cidade</span><select name="cidade" [(ngModel)]="cidade" required [disabled]="!estado">
              <option value="">Selecione</option>@for (municipio of cidades; track municipio.id) { <option [value]="municipio.nome">{{ municipio.nome }}</option> }
            </select></label>
          </div>
          <button class="button button-primary button-wide" [disabled]="enviando || enviandoFoto" type="submit">{{ enviando ? 'Salvando...' : editing ? 'Salvar alterações' : (isPedido ? 'Publicar pedido' : 'Publicar anúncio') }}</button>
        </form>
      }
    </section>
  `,
})
export class ListingFormPage implements OnInit {
  isPedido = true;
  editing = false;
  editingId = 0;
  categorias: Categoria[] = [];
  estados: LocalidadeEstado[] = [];
  cidades: LocalidadeCidade[] = [];
  titulo = '';
  descricao = '';
  preco = 0;
  categoriaId = '';
  estado = '';
  cidade = '';
  fotoUrl: string | null = null;
  condicao: 'Novo' | 'Usado' | 'Qualquer' = 'Qualquer';
  sucesso: number | null = null;
  erro = '';
  enviando = false;
  enviandoFoto = false;

  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly categoriasService = inject(CategoriasService);
  private readonly ibge = inject(IbgeService);
  private readonly pedidos = inject(PedidosService);
  private readonly anuncios = inject(AnunciosService);
  private readonly uploads = inject(UploadsService);
  private readonly toast = inject(ToastService);
  private readonly auth = inject(AuthService);
  readonly matchingAlertMessage = matchingAlertMessage;

  ngOnInit(): void {
    this.isPedido = this.route.snapshot.data['kind'] === 'pedido';
    this.editing = this.route.snapshot.data['edit'] === true;
    this.editingId = Number(this.route.snapshot.paramMap.get('id')) || 0;
    this.condicao = this.isPedido ? 'Qualquer' : 'Usado';
    this.categoriasService.listar().subscribe({
      next: (data) => (this.categorias = data),
      error: (error: unknown) => this.reportError(error),
    });
    this.ibge.listarEstados().subscribe({
      next: (data) => (this.estados = data),
      error: (error: unknown) => this.reportError(error),
    });
    if (this.editing && this.editingId) this.carregarParaEdicao();
  }

  carregarCidades(preservarCidade = false): void {
    if (!preservarCidade) this.cidade = '';
    this.cidades = [];
    if (this.estado) {
      this.ibge.listarCidades(this.estado).subscribe({
        next: (data) => (this.cidades = data),
        error: (error: unknown) => this.reportError(error),
      });
    }
  }

  selecionarFoto(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    if (!/\.(jpe?g|png|webp)$/i.test(file.name) || file.size > 5 * 1024 * 1024) {
      this.toast.show('warning', 'Escolha uma imagem JPG, PNG ou WEBP de até 5 MB.');
      input.value = '';
      return;
    }
    const previousUrl = this.fotoUrl;
    const previewUrl = URL.createObjectURL(file);
    this.fotoUrl = previewUrl;
    this.enviandoFoto = true;
    this.uploads.enviar(file).subscribe({
      next: (result) => {
        if (this.fotoUrl === previewUrl) this.fotoUrl = result.url;
        URL.revokeObjectURL(previewUrl);
        this.enviandoFoto = false;
        this.toast.show('success', 'Imagem enviada com sucesso.');
      },
      error: (error: unknown) => {
        if (this.fotoUrl === previewUrl) this.fotoUrl = previousUrl;
        URL.revokeObjectURL(previewUrl);
        this.enviandoFoto = false;
        this.reportError(error);
        input.value = '';
      },
    });
  }

  removerFoto(): void {
    this.fotoUrl = null;
  }

  salvar(): void {
    if (this.enviandoFoto) return;
    this.erro = '';
    if (!Number.isFinite(this.preco) || this.preco <= 0) {
      this.erro = 'Informe um valor maior que zero.';
      this.toast.show('warning', this.erro);
      return;
    }
    this.enviando = true;
    const common = {
      titulo: this.titulo.trim(),
      descricao: this.descricao.trim() || undefined,
      cidade: this.cidade,
      estado: this.estado,
      categoriaId: Number(this.categoriaId),
      fotoUrl: this.fotoUrl,
    };
    if (this.isPedido) {
      const request: PedidoRequest = {
        ...common,
        precoMaximo: this.preco,
        condicaoAceita: this.condicao,
      };
      const save = this.editing
        ? this.pedidos.atualizar(this.editingId, request)
        : this.pedidos.criar(request);
      save.subscribe({
        next: (result) => {
          this.sucesso = result.vendedoresAlertados ?? 0;
          this.enviando = false;
          this.toast.show('success', this.editing ? 'Pedido editado com sucesso.' : 'Pedido criado com sucesso.');
        },
        error: (error: unknown) => {
          this.reportError(error);
          this.enviando = false;
        },
      });
      return;
    }
    const request: AnuncioRequest = {
      ...common,
      preco: this.preco,
      condicao: this.condicao === 'Qualquer' ? 'Usado' : this.condicao,
    };
    const save = this.editing
      ? this.anuncios.atualizar(this.editingId, request)
      : this.anuncios.criar(request);
    save.subscribe({
      next: (result) => {
        this.sucesso = result.compradoresAlertados ?? 0;
        this.enviando = false;
        this.toast.show('success', this.editing ? 'Anúncio editado com sucesso.' : 'Anúncio criado com sucesso.');
      },
      error: (error: unknown) => {
        this.reportError(error);
        this.enviando = false;
      },
    });
  }

  private carregarParaEdicao(): void {
    if (this.isPedido) {
      this.pedidos.obter(this.editingId).subscribe({
        next: (pedido) => {
          if (pedido.compradorId !== this.auth.getCurrentUser()?.usuarioId) {
            this.toast.show('error', 'Você não tem permissão para editar este pedido.');
            void this.router.navigate(['/minha-area']);
            return;
          }
          this.titulo = pedido.titulo;
          this.descricao = pedido.descricao ?? '';
          this.preco = pedido.precoMaximo;
          this.categoriaId = String(pedido.categoriaId);
          this.condicao = pedido.condicaoAceita as 'Novo' | 'Usado' | 'Qualquer';
          this.estado = pedido.estado;
          this.cidade = pedido.cidade;
          this.fotoUrl = pedido.fotoUrl ?? null;
          this.carregarCidades(true);
        },
        error: (error: unknown) => this.reportError(error),
      });
      return;
    }
    this.anuncios.obter(this.editingId).subscribe({
      next: (anuncio) => {
        if (anuncio.vendedorId !== this.auth.getCurrentUser()?.usuarioId) {
          this.toast.show('error', 'Você não tem permissão para editar este anúncio.');
          void this.router.navigate(['/minha-area']);
          return;
        }
        this.titulo = anuncio.titulo;
        this.descricao = anuncio.descricao ?? '';
        this.preco = anuncio.preco;
        this.categoriaId = String(anuncio.categoriaId);
        this.condicao = anuncio.condicao as 'Novo' | 'Usado';
        this.estado = anuncio.estado;
        this.cidade = anuncio.cidade;
        this.fotoUrl = anuncio.fotoUrl ?? null;
        this.carregarCidades(true);
      },
      error: (error: unknown) => this.reportError(error),
    });
  }

  private reportError(error: unknown): void {
    this.erro = errorMessage(error);
    this.toast.show('error', this.erro);
  }
}

@Component({
  standalone: true,
  imports: [FormsModule, RouterLink, CurrencyPipe, BrlCurrencyMaskDirective],
  template: `
    <section class="content-page">
      <a class="back-link" routerLink="/pedidos">← Voltar aos pedidos</a>
      @if (erro) { <div class="alert alert-error">{{ erro }}</div> }
      @if (carregando) { <div class="loading-state">Carregando pedido...</div> }
      @if (pedido) {
        <div class="detail-layout">
          <article class="detail-main">
            <div class="detail-overline"><span class="category-pill">{{ pedido.categoria }}</span><span class="status-pill status-green">{{ pedido.status }}</span></div>
            @if (pedido.fotoUrl) { <img class="detail-photo" [src]="pedido.fotoUrl" [alt]="'Foto de referência: ' + pedido.titulo" /> }
            @else { <div class="detail-photo detail-photo-placeholder" aria-hidden="true">⌕</div> }
            <h1>{{ pedido.titulo }}</h1>
            <p class="detail-description">{{ pedido.descricao || 'O comprador não adicionou uma descrição.' }}</p>
            <div class="detail-price"><span>PREÇO MÁXIMO</span><strong>{{ pedido.precoMaximo | currency:'BRL' }}</strong></div>
            <div class="detail-facts">
              <div><span>LOCALIZAÇÃO</span><strong>{{ pedido.cidade }}, {{ pedido.estado }}</strong></div>
              <div><span>CONDIÇÃO</span><strong>{{ pedido.condicaoAceita }}</strong></div>
              <div><span>CATEGORIA</span><strong>{{ pedido.categoria }}</strong></div>
              <div><span>OFERTAS</span><strong>{{ pedido.totalOfertas || 0 }}</strong></div>
            </div>
            <div class="posted-by">Pedido publicado por <strong>{{ pedido.comprador || 'membro PedeAí' }}</strong></div>
            @if (ehComprador && pedido.status === 'Aberto') { <a class="button button-outline detail-edit" [routerLink]="['/pedidos', pedido.id, 'editar']">Editar pedido</a> }
          </article>
          <aside class="form-card offer-card">
            @if (ehComprador) {
              <span class="eyebrow">PROPOSTAS DA COMUNIDADE</span><h2>Ofertas recebidas</h2>
              <div class="alert">Este pedido pertence a você. Aqui você pode acompanhar as ofertas recebidas.</div>
              @if (ofertas.length === 0) { <p class="muted">Ainda não há ofertas para este pedido.</p> }
              @for (oferta of ofertas; track oferta.id) {
                <article class="offer-item">
                  <div class="offer-item-head"><strong>{{ oferta.preco | currency:'BRL' }}</strong><span class="status-pill" [class.status-green]="oferta.status === 'Aceita'">{{ oferta.status }}</span></div>
                  <p>{{ oferta.mensagem || 'Sem mensagem adicional.' }}</p><small>Por {{ oferta.vendedor || 'vendedor' }}{{ oferta.anuncioTitulo ? ' · ' + oferta.anuncioTitulo : '' }}</small>
                  @if (oferta.contatoLiberado; as contato) { <div class="contact-panel"><b>Contato liberado</b><span>{{ contato.nome }}</span><a [href]="'mailto:' + contato.email">{{ contato.email }}</a>@if (contato.telefone) { <span>{{ contato.telefone }}</span> }</div> }
                  @if (oferta.status === 'Pendente' && pedido.status === 'Aberto') {
                    <div class="button-row"><button type="button" class="button button-primary button-small" (click)="responder(oferta, true)">Aceitar</button><button type="button" class="button button-outline button-small" (click)="responder(oferta, false)">Recusar</button></div>
                  }
                </article>
              }
            } @else if (auth.isAuthenticated()) {
              <span class="eyebrow">FAÇA UMA OFERTA</span><h2>Tem o que procura?</h2>
              @if (ofertaAceita; as aceita) {
                <div class="contact-panel"><b>Oferta aceita · contato liberado</b><span>{{ aceita.nome }}</span><a [href]="'mailto:' + aceita.email">{{ aceita.email }}</a>@if (aceita.telefone) { <span>{{ aceita.telefone }}</span> }</div>
              }
              <p class="muted">Envie sua proposta diretamente para quem publicou este pedido.</p>
              @if (feedback) { <div class="alert alert-success">{{ feedback }}</div> }
              @if (pedido.status === 'Aberto') { <form (ngSubmit)="enviarOferta()">
                <label class="field"><span>Sua oferta</span><input type="text" inputmode="numeric" autocomplete="off" appBrlCurrencyMask name="preco" [(ngModel)]="precoOferta" required /></label>
                <label class="field"><span>Mensagem <small>(opcional)</small></span><textarea name="mensagem" [(ngModel)]="mensagemOferta" rows="3"></textarea></label>
                <label class="field"><span>Vincular anúncio ativo <small>(opcional)</small></span><select name="anuncio" [(ngModel)]="anuncioId">
                  <option value="">Não vincular</option>@for (anuncio of meusAnuncios; track anuncio.id) { <option [value]="anuncio.id">{{ anuncio.titulo }}</option> }
                </select></label>
                <button class="button button-primary button-wide" [disabled]="enviando" type="submit">{{ enviando ? 'Enviando...' : 'Enviar oferta' }}</button>
              </form> } @else if (!ofertaAceita) { <div class="alert">Este pedido não está mais aberto para ofertas.</div> }
            } @else {
              <span class="eyebrow">INTERESSADO?</span><h2>Entre para enviar uma oferta</h2><p class="muted">Acesse sua conta para falar com o comprador.</p>
              <a class="button button-primary button-wide" routerLink="/login">Entrar na conta</a>
            }
          </aside>
        </div>
      }
    </section>
  `,
})
export class PedidoDetailPage implements OnInit {
  pedido: Pedido | null = null;
  ofertas: Oferta[] = [];
  meusAnuncios: Anuncio[] = [];
  carregando = true;
  enviando = false;
  erro = '';
  feedback = '';
  ehComprador = false;
  precoOferta: number | null = null;
  mensagemOferta = '';
  anuncioId = '';

  private readonly route = inject(ActivatedRoute);
  private readonly pedidos = inject(PedidosService);
  private readonly ofertasService = inject(OfertasService);
  private readonly anunciosService = inject(AnunciosService);
  private readonly toast = inject(ToastService);
  readonly auth = inject(AuthService);

  get ofertaAceita(): Oferta['contatoLiberado'] {
    return this.ofertas.find((oferta) => oferta.status === 'Aceita')?.contatoLiberado ?? null;
  }

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    this.pedidos.obter(id).subscribe({
      next: (pedido) => {
        this.pedido = pedido;
        this.carregando = false;
        this.ehComprador = this.auth.getCurrentUser()?.usuarioId === pedido.compradorId;
        if (this.auth.isAuthenticated()) {
          this.carregarOfertas(id);
          if (!this.ehComprador) this.carregarAnuncios();
        }
      },
      error: (error: unknown) => {
        this.erro = errorMessage(error);
        this.carregando = false;
      },
    });
  }

  enviarOferta(): void {
    if (!this.pedido || !this.precoOferta || this.precoOferta <= 0) {
      this.toast.show('warning', 'Informe um valor de oferta maior que zero.');
      return;
    }
    this.enviando = true;
    this.erro = '';
    this.ofertasService
      .criar(this.pedido.id, {
        preco: this.precoOferta,
        mensagem: this.mensagemOferta.trim() || undefined,
        anuncioId: this.anuncioId ? Number(this.anuncioId) : undefined,
      })
      .subscribe({
        next: () => {
          this.feedback = 'Oferta enviada! O comprador foi notificado.';
          this.enviando = false;
          this.toast.show('success', 'Oferta enviada com sucesso.');
        },
        error: (error: unknown) => {
          this.erro = errorMessage(error);
          this.toast.show('error', this.erro);
          this.enviando = false;
        },
      });
  }

  responder(oferta: Oferta, aceitar: boolean): void {
    const request = aceitar
      ? this.ofertasService.aceitar(oferta.id)
      : this.ofertasService.recusar(oferta.id);
    request.subscribe({
      next: () => {
        this.toast.show(aceitar ? 'success' : 'warning', aceitar ? 'Oferta aceita.' : 'Oferta recusada.');
        if (aceitar) this.pedido && (this.pedido.status = 'Concluido');
        if (this.pedido) this.carregarOfertas(this.pedido.id);
      },
      error: (error: unknown) => {
        this.erro = errorMessage(error);
        this.toast.show('error', this.erro);
      },
    });
  }

  private carregarOfertas(id: number): void {
    this.ofertasService.listarDoPedido(id).subscribe({
      next: (data) => (this.ofertas = data),
      error: (error: unknown) => {
        this.erro = errorMessage(error);
        this.toast.show('error', this.erro);
      },
    });
  }

  private carregarAnuncios(): void {
    this.anunciosService.meus().subscribe({
      next: (data) => (this.meusAnuncios = data.filter((anuncio) => anuncio.status === 'Ativo')),
      error: (error: unknown) => (this.erro = errorMessage(error)),
    });
  }
}

@Component({
  standalone: true,
  imports: [FormsModule, RouterLink, CurrencyPipe, DatePipe],
  template: `
    <section class="content-page">
      <div class="page-heading"><span class="eyebrow">SEU ESPAÇO</span><h1>Minha área</h1><p>Acompanhe seus pedidos, anúncios e negociações.</p></div>
      @if (erro) { <div class="alert alert-error">{{ erro }}</div> }
      <div class="tabs" role="tablist">
        <button type="button" [class.selected]="aba === 'pedidos'" (click)="aba = 'pedidos'">Meus pedidos <span>{{ pedidos.length }}</span></button>
        <button type="button" [class.selected]="aba === 'anuncios'" (click)="aba = 'anuncios'">Meus anúncios <span>{{ anuncios.length }}</span></button>
        <button type="button" [class.selected]="aba === 'recebidas'" (click)="aba = 'recebidas'">Propostas recebidas <span>{{ propostasRecebidas.length }}</span></button>
        <button type="button" [class.selected]="aba === 'ofertas'" (click)="aba = 'ofertas'">Minhas ofertas <span>{{ ofertas.length }}</span></button>
        <button type="button" [class.selected]="aba === 'propostas'" (click)="aba = 'propostas'">Propostas em anúncios <span>{{ propostasAnuncio.length }}</span></button>
      </div>
      @if (aba === 'pedidos') {
        <div class="dashboard-list">
          @for (pedido of pedidos; track pedido.id) {
            <article class="dashboard-item">
              @if (pedido.fotoUrl) { <img class="dashboard-photo" [src]="pedido.fotoUrl" [alt]="pedido.titulo" /> }
              @else { <div class="dashboard-photo dashboard-photo-placeholder" aria-hidden="true">⌕</div> }
              <div class="dashboard-copy"><span class="category-pill">{{ pedido.categoria }}</span><h3>{{ pedido.titulo }}</h3><p>{{ pedido.cidade }}, {{ pedido.estado }} · {{ pedido.precoMaximo | currency:'BRL' }} · {{ pedido.totalOfertas || 0 }} ofertas</p></div>
              <div class="dashboard-actions">@if (pedido.status === 'Aberto') { <a class="button button-outline button-small" [routerLink]="['/pedidos', pedido.id, 'editar']">Editar</a> }<select aria-label="Status do pedido" [ngModel]="pedido.status" (ngModelChange)="statusPedido(pedido, $event)"><option>Aberto</option><option>Concluido</option><option>Cancelado</option></select><button class="button button-danger button-small" type="button" (click)="excluirPedido(pedido)">Excluir</button></div>
            </article>
          }
          @if (!pedidos.length) { <div class="empty-state compact"><h3>Você ainda não publicou pedidos</h3><a class="text-action" routerLink="/pedidos/novo">Criar meu primeiro pedido →</a></div> }
        </div>
      }
      @if (aba === 'anuncios') {
        <div class="dashboard-list">
          @for (anuncio of anuncios; track anuncio.id) {
            <article class="dashboard-item">
              @if (anuncio.fotoUrl) { <img class="dashboard-photo" [src]="anuncio.fotoUrl" [alt]="anuncio.titulo" /> }
              @else { <div class="dashboard-photo dashboard-photo-placeholder" aria-hidden="true">◇</div> }
              <div class="dashboard-copy"><span class="category-pill">{{ anuncio.categoria }}</span><h3><a [routerLink]="['/anuncios', anuncio.id]">{{ anuncio.titulo }}</a></h3><p>{{ anuncio.cidade }}, {{ anuncio.estado }} · {{ anuncio.preco | currency:'BRL' }}</p></div>
              <div class="dashboard-actions"><a class="button button-outline button-small" [routerLink]="['/anuncios', anuncio.id, 'editar']">Editar</a><select aria-label="Status do anúncio" [ngModel]="anuncio.status" (ngModelChange)="statusAnuncio(anuncio, $event)"><option>Ativo</option><option>Vendido</option><option>Pausado</option></select><button class="button button-danger button-small" type="button" (click)="excluirAnuncio(anuncio)">Excluir</button></div>
            </article>
          }
          @if (!anuncios.length) { <div class="empty-state compact"><h3>Você ainda não publicou anúncios</h3><a class="text-action" routerLink="/anuncios/novo">Criar meu primeiro anúncio →</a></div> }
        </div>
      }
      @if (aba === 'ofertas') {
        <div class="dashboard-list">
          @for (oferta of ofertas; track oferta.id) {
            <article class="dashboard-item"><div class="dashboard-copy"><span class="status-pill" [class.status-green]="oferta.status === 'Aceita'">{{ oferta.status }}</span><h3><a [routerLink]="['/pedidos', oferta.pedidoId]">{{ oferta.pedidoTitulo || 'Pedido' }}</a></h3><p>{{ oferta.preco | currency:'BRL' }}{{ oferta.mensagem ? ' · ' + oferta.mensagem : '' }}</p>
              @if (oferta.contatoComprador; as contato) { <div class="contact-inline"><strong>Contato liberado: {{ contato.nome }}</strong><a [href]="'mailto:' + contato.email">{{ contato.email }}</a>@if (contato.telefone) { <span>{{ contato.telefone }}</span> }</div> }
            </div><span class="date-label">{{ oferta.status }}</span></article>
          }
          @if (!ofertas.length) { <div class="empty-state compact"><h3>Você ainda não enviou ofertas</h3><a class="text-action" routerLink="/pedidos">Explorar pedidos →</a></div> }
        </div>
      }
      @if (aba === 'recebidas') {
        <div class="dashboard-list">
          @for (proposta of propostasRecebidas; track proposta.id) {
            <article class="dashboard-item">
              @if (proposta.compradorFotoUrl) { <img class="dashboard-photo" [src]="proposta.compradorFotoUrl" [alt]="'Foto de ' + proposta.comprador" /> }
              @else { <div class="dashboard-photo dashboard-photo-placeholder" aria-hidden="true">{{ proposta.comprador?.slice(0, 1) || '?' }}</div> }
              <div class="dashboard-copy">
                <span class="status-pill" [class.status-green]="proposta.status === 'Aceita'">{{ proposta.status }}</span>
                <h3><a [routerLink]="['/anuncios', proposta.anuncioId]">{{ proposta.anuncioTitulo || 'Anúncio' }}</a> · {{ proposta.comprador || 'Comprador' }}</h3>
                <p>{{ proposta.preco | currency:'BRL' }} · {{ proposta.criadaEm | date:'dd/MM/yyyy · HH:mm' }}</p>
                <p>{{ proposta.mensagem || 'Sem mensagem adicional.' }}</p>
                @if (proposta.contatoLiberado; as contato) { <div class="contact-inline"><strong>Contato liberado: {{ contato.nome }}</strong><a [href]="'mailto:' + contato.email">{{ contato.email }}</a>@if (contato.telefone) { <span>{{ contato.telefone }}</span> }</div> }
              </div>
              @if (proposta.status === 'Pendente' && proposta.anuncioStatus === 'Ativo') {
                <div class="dashboard-actions">
                  <button class="button button-primary button-small" type="button" (click)="responderPropostaRecebida(proposta, true)">Aceitar</button>
                  <button class="button button-outline button-small" type="button" (click)="responderPropostaRecebida(proposta, false)">Recusar</button>
                </div>
              }
            </article>
          }
          @if (!propostasRecebidas.length) { <div class="empty-state compact"><h3>Você ainda não recebeu propostas</h3></div> }
        </div>
      }
      @if (aba === 'propostas') {
        <div class="dashboard-list">
          @for (proposta of propostasAnuncio; track proposta.id) {
            <article class="dashboard-item"><div class="dashboard-copy">
              <span class="status-pill" [class.status-green]="proposta.status === 'Aceita'">{{ proposta.status }}</span>
              <h3><a [routerLink]="['/anuncios', proposta.anuncioId]">{{ proposta.anuncioTitulo || 'Anúncio' }}</a></h3>
              <p>{{ proposta.preco | currency:'BRL' }}{{ proposta.mensagem ? ' · ' + proposta.mensagem : '' }}</p>
              @if (proposta.contatoVendedor; as contato) { <div class="contact-inline"><strong>Contato liberado: {{ contato.nome }}</strong><a [href]="'mailto:' + contato.email">{{ contato.email }}</a>@if (contato.telefone) { <span>{{ contato.telefone }}</span> }</div> }
            </div><span class="date-label">{{ proposta.status }}</span></article>
          }
          @if (!propostasAnuncio.length) { <div class="empty-state compact"><h3>Você ainda não enviou propostas em anúncios</h3><a class="text-action" routerLink="/anuncios">Explorar anúncios →</a></div> }
        </div>
      }
    </section>
  `,
})
export class MinhaAreaPage implements OnInit {
  pedidos: Pedido[] = [];
  anuncios: Anuncio[] = [];
  ofertas: Oferta[] = [];
  propostasAnuncio: PropostaAnuncio[] = [];
  propostasRecebidas: PropostaAnuncio[] = [];
  aba: 'pedidos' | 'anuncios' | 'recebidas' | 'ofertas' | 'propostas' = 'pedidos';
  erro = '';

  private readonly pedidosService = inject(PedidosService);
  private readonly anunciosService = inject(AnunciosService);
  private readonly ofertasService = inject(OfertasService);
  private readonly propostasService = inject(PropostasAnuncioService);
  private readonly toast = inject(ToastService);

  ngOnInit(): void {
    this.atualizarDados();
  }

  statusPedido(pedido: Pedido, status: string): void {
    this.pedidosService.atualizarStatus(pedido.id, { status }).subscribe({
      next: () => {
        pedido.status = status;
        this.pedidos = [...this.pedidos];
        this.toast.show('info', 'Status do pedido atualizado.');
      },
      error: (error: unknown) => this.reportError(error),
    });
  }

  statusAnuncio(anuncio: Anuncio, status: string): void {
    this.anunciosService.atualizarStatus(anuncio.id, { status }).subscribe({
      next: () => {
        anuncio.status = status;
        this.anuncios = [...this.anuncios];
        this.toast.show('info', 'Status do anúncio atualizado.');
      },
      error: (error: unknown) => this.reportError(error),
    });
  }

  responderPropostaRecebida(proposta: PropostaAnuncio, aceitar: boolean): void {
    const request = aceitar
      ? this.propostasService.aceitar(proposta.id)
      : this.propostasService.recusar(proposta.id);
    request.subscribe({
      next: () => {
        this.toast.show(aceitar ? 'success' : 'warning', aceitar ? 'Proposta aceita.' : 'Proposta recusada.');
        this.propostasService.recebidas().subscribe({
          next: (data) => (this.propostasRecebidas = data),
          error: (error: unknown) => this.reportError(error),
        });
        if (aceitar) {
          this.anunciosService.meus().subscribe({
            next: (data) => (this.anuncios = data),
            error: (error: unknown) => this.reportError(error),
          });
        }
      },
      error: (error: unknown) => this.reportError(error),
    });
  }

  excluirPedido(pedido: Pedido): void {
    if (!globalThis.confirm(`Excluir o pedido "${pedido.titulo}"?`)) {
      this.toast.show('warning', 'Exclusão cancelada.');
      return;
    }
    this.pedidosService.excluir(pedido.id).subscribe({
      next: () => {
        this.pedidos = this.pedidos.filter((item) => item.id !== pedido.id);
        this.toast.show('info', 'Pedido excluído.');
      },
      error: (error: unknown) => this.reportError(error),
    });
  }

  excluirAnuncio(anuncio: Anuncio): void {
    if (!globalThis.confirm(`Excluir o anúncio "${anuncio.titulo}"?`)) {
      this.toast.show('warning', 'Exclusão cancelada.');
      return;
    }
    this.anunciosService.excluir(anuncio.id).subscribe({
      next: () => {
        this.anuncios = this.anuncios.filter((item) => item.id !== anuncio.id);
        this.toast.show('info', 'Anúncio excluído.');
      },
      error: (error: unknown) => this.reportError(error),
    });
  }

  private atualizarDados(): void {
    this.pedidosService.meus().subscribe({
      next: (data) => (this.pedidos = data),
      error: (error: unknown) => (this.erro = errorMessage(error)),
    });
    this.anunciosService.meus().subscribe({
      next: (data) => (this.anuncios = data),
      error: (error: unknown) => (this.erro = errorMessage(error)),
    });
    this.ofertasService.minhas().subscribe({
      next: (data) => (this.ofertas = data),
      error: (error: unknown) => this.reportError(error),
    });
    this.propostasService.minhas().subscribe({
      next: (data) => (this.propostasAnuncio = data),
      error: (error: unknown) => this.reportError(error),
    });
    this.propostasService.recebidas().subscribe({
      next: (data) => (this.propostasRecebidas = data),
      error: (error: unknown) => this.reportError(error),
    });
  }

  private reportError(error: unknown): void {
    this.erro = errorMessage(error);
    this.toast.show('error', this.erro);
  }
}

@Component({
  standalone: true,
  imports: [ReactiveFormsModule, PhoneMaskDirective],
  template: `
    <section class="content-page narrow-page">
      <div class="page-heading"><span class="eyebrow">SUA CONTA</span><h1>Configurações</h1><p>Atualize seus dados e sua foto de perfil.</p></div>
      @if (erro) { <div class="alert alert-error">{{ erro }}</div> }
      @if (carregando) { <div class="loading-state">Carregando seu perfil...</div> }
      @if (!carregando) {
        <form class="form-card listing-form" [formGroup]="perfilForm" (ngSubmit)="salvar()" novalidate>
          <div class="profile-photo-picker">
            @if (fotoUrl) { <img [src]="fotoUrl" alt="Pré-visualização da foto de perfil" /> }
            @else { <div class="profile-photo-placeholder">{{ perfilForm.controls.nome.value.slice(0, 1).toUpperCase() || '?' }}</div> }
            <div><strong>Foto de perfil</strong><p>JPG, PNG ou WEBP · até 5 MB</p>
              <label class="image-upload-control"><input type="file" accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp" [disabled]="enviandoFoto" (change)="selecionarFoto($event)" /><span>{{ enviandoFoto ? 'Enviando...' : 'Escolher foto' }}</span></label>
            </div>
          </div>
          <div class="field-row">
            <label class="field"><span>Nome</span><input formControlName="nome" autocomplete="given-name" />
              @if (campoErro('nome')) { <small class="field-error">{{ campoErro('nome') }}</small> }
            </label>
            <label class="field"><span>Sobrenome</span><input formControlName="sobrenome" autocomplete="family-name" />
              @if (campoErro('sobrenome')) { <small class="field-error">{{ campoErro('sobrenome') }}</small> }
            </label>
          </div>
          <label class="field"><span>E-mail</span><input name="email" [value]="email" disabled /></label>
          <label class="field"><span>Telefone</span><input type="tel" formControlName="telefone" appPhoneMask autocomplete="tel" inputmode="numeric" placeholder="(11) 91234-5678" />
            @if (campoErro('telefone')) { <small class="field-error">{{ campoErro('telefone') }}</small> }
          </label>
          <div class="field-row">
            <label class="field"><span>Estado</span><select formControlName="estado" (change)="carregarCidades()">
              <option value="">Selecione</option>@for (uf of estados; track uf.id) { <option [value]="uf.sigla">{{ uf.sigla }} · {{ uf.nome }}</option> }
            </select>@if (campoErro('estado')) { <small class="field-error">{{ campoErro('estado') }}</small> }</label>
            <label class="field"><span>Cidade</span><select formControlName="cidade" [disabled]="!perfilForm.controls.estado.value">
              <option value="">Selecione</option>@for (municipio of cidades; track municipio.id) { <option [value]="municipio.nome">{{ municipio.nome }}</option> }
            </select>@if (campoErro('cidade')) { <small class="field-error">{{ campoErro('cidade') }}</small> }</label>
          </div>
          <button class="button button-primary button-wide" [disabled]="salvando || enviandoFoto || (submitted && perfilForm.invalid)" type="submit">{{ salvando ? 'Salvando...' : 'Salvar configurações' }}</button>
        </form>
      }
    </section>
  `,
})
export class ConfiguracoesPage implements OnInit {
  carregando = true;
  salvando = false;
  enviandoFoto = false;
  erro = '';
  submitted = false;
  email = '';
  readonly perfilForm = new FormGroup({
    nome: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.minLength(2), Validators.pattern(NAME_PATTERN)] }),
    sobrenome: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.minLength(2), Validators.pattern(NAME_PATTERN)] }),
    telefone: new FormControl('', { nonNullable: true, validators: [brazilianPhoneValidator] }),
    cidade: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    estado: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.pattern(STATE_PATTERN)] }),
  });
  fotoUrl: string | null = null;
  estados: LocalidadeEstado[] = [];
  cidades: LocalidadeCidade[] = [];

  private readonly usuarios = inject(UsuariosService);
  private readonly ibge = inject(IbgeService);
  private readonly uploads = inject(UploadsService);
  private readonly auth = inject(AuthService);
  private readonly toast = inject(ToastService);

  ngOnInit(): void {
    this.ibge.listarEstados().subscribe({
      next: (items) => (this.estados = items),
      error: (error: unknown) => this.reportError(error),
    });
    this.usuarios.obterPerfil().subscribe({
      next: (perfil) => {
        const [nome, ...sobrenome] = perfil.nome.trim().split(/\s+/);
        this.perfilForm.setValue({
          nome: nome ?? '',
          sobrenome: sobrenome.join(' '),
          telefone: perfil.telefone?.replace(/\D/g, '') ?? '',
          cidade: perfil.cidade,
          estado: perfil.estado,
        }, { emitEvent: false });
        this.email = perfil.email;
        this.fotoUrl = perfil.fotoUrl ?? null;
        this.carregando = false;
        this.carregarCidades(true);
      },
      error: (error: unknown) => {
        this.reportError(error);
        this.carregando = false;
      },
    });
  }

  carregarCidades(preservarCidade = false): void {
    if (!preservarCidade) this.perfilForm.controls.cidade.setValue('');
    this.cidades = [];
    const estado = this.perfilForm.controls.estado.value;
    if (!estado) return;
    this.ibge.listarCidades(estado).subscribe({
      next: (items) => (this.cidades = items),
      error: (error: unknown) => this.reportError(error),
    });
  }

  selecionarFoto(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    if (!/\.(jpe?g|png|webp)$/i.test(file.name) || file.size > 5 * 1024 * 1024) {
      this.toast.show('warning', 'Escolha uma imagem JPG, PNG ou WEBP de até 5 MB.');
      input.value = '';
      return;
    }
    const previousUrl = this.fotoUrl;
    const previewUrl = URL.createObjectURL(file);
    this.fotoUrl = previewUrl;
    this.enviandoFoto = true;
    this.uploads.enviar(file).subscribe({
      next: ({ url }) => {
        if (this.fotoUrl === previewUrl) this.fotoUrl = url;
        URL.revokeObjectURL(previewUrl);
        this.enviandoFoto = false;
        this.toast.show('success', 'Foto enviada. Salve as configurações para aplicá-la.');
      },
      error: (error: unknown) => {
        if (this.fotoUrl === previewUrl) this.fotoUrl = previousUrl;
        URL.revokeObjectURL(previewUrl);
        this.reportError(error);
        this.enviandoFoto = false;
        input.value = '';
      },
    });
  }

  salvar(): void {
    this.submitted = true;
    if (this.perfilForm.invalid) {
      this.perfilForm.markAllAsTouched();
      this.toast.show('warning', 'Revise os campos destacados antes de salvar.');
      return;
    }
    if (this.salvando || this.enviandoFoto) return;

    const { nome, sobrenome, telefone, cidade, estado } = this.perfilForm.getRawValue();
    this.salvando = true;
    this.usuarios.atualizarPerfil({
      nome: `${nome.trim()} ${sobrenome.trim()}`.trim(),
      telefone: telefone || undefined,
      cidade,
      estado,
      fotoUrl: this.fotoUrl,
    }).subscribe({
      next: (perfil: PerfilUsuario) => {
        this.auth.atualizarFotoEUsuario({ nome: perfil.nome, fotoUrl: perfil.fotoUrl });
        this.toast.show('success', 'Configurações salvas com sucesso.');
        this.salvando = false;
      },
      error: (error: unknown) => {
        this.reportError(error);
        this.salvando = false;
      },
    });
  }

  private reportError(error: unknown): void {
    this.erro = errorMessage(error);
    this.toast.show('error', this.erro);
  }

  campoErro(field: string): string {
    const control = this.perfilForm.get(field);
    return inputErrorMessage(control, field, this.submitted || !!control?.touched);
  }
}

@Component({
  standalone: true,
  imports: [RouterLink, DatePipe],
  template: `
    <section class="content-page">
      <div class="page-heading"><span class="eyebrow">FIQUE POR DENTRO</span><h1>Notificações</h1><p>Atualizações sobre pedidos e ofertas da comunidade.</p></div>
      @if (erro) { <div class="alert alert-error">{{ erro }}</div> }
      <div class="notification-list">
        @for (notificacao of notificacoes; track notificacao.id) {
          <article class="notification-item" [class.unread]="!notificacao.lida">
            <div class="notification-dot"></div><div class="notification-copy"><div class="notification-meta"><span>{{ notificacao.canal }}</span><time>{{ notificacao.enviadaEm | date:'dd/MM/yyyy · HH:mm' }}</time>@if (!notificacao.lida) { <b>Nova</b> }</div>
              <p>{{ notificacao.mensagem }}</p>
              <div class="notification-actions">
                @if (actionFor(notificacao); as action) {
                  <a class="text-action" [routerLink]="action.commands" [queryParams]="action.queryParams">{{ action.label }} →</a>
                }
                @if (!notificacao.lida) { <button type="button" class="text-action button-link" (click)="marcarLida(notificacao)">Marcar como lida</button> }
              </div>
            </div>
          </article>
        }
        @if (!notificacoes.length) { <div class="empty-state"><div class="empty-icon">✦</div><h3>Você está em dia!</h3><p>Quando houver novidades, elas aparecerão aqui.</p></div> }
      </div>
    </section>
  `,
})
export class NotificacoesPage implements OnInit {
  notificacoes: Notificacao[] = [];
  erro = '';
  private readonly service = inject(NotificacoesService);
  private readonly toast = inject(ToastService);
  readonly actionFor = notificationAction;

  ngOnInit(): void {
    this.service.listar().subscribe({
      next: (data) => (this.notificacoes = data),
      error: (error: unknown) => (this.erro = errorMessage(error)),
    });
  }

  marcarLida(item: Notificacao): void {
    this.service.marcarComoLida(item.id).subscribe({
      next: () => {
        item.lida = true;
        this.notificacoes = [...this.notificacoes];
        this.toast.show('info', 'Notificação marcada como lida.');
      },
      error: (error: unknown) => {
        this.erro = errorMessage(error);
        this.toast.show('error', this.erro);
      },
    });
  }
}
