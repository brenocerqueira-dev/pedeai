import { Routes } from '@angular/router';
import { authGuard } from './core/auth.guard';
import { guestGuard } from './core/guest.guard';
import { listingOwnerGuard } from './core/listing-owner.guard';
import { LandingPageComponent } from './pages/landing-page.component';
import { AuthService } from './services/auth.service';
import { inject } from '@angular/core';
import {
  AnunciosFeedPage,
  CadastroPage,
  ListingFormPage,
  LoginPage,
  MinhaAreaPage,
  NotificacoesPage,
  ConfiguracoesPage,
  AnuncioDetailPage,
  PedidoDetailPage,
  PedidosFeedPage,
} from './pages/pages';

export const routes: Routes = [
  { path: '', component: LandingPageComponent, pathMatch: 'full' },
  { path: 'login', component: LoginPage, canActivate: [guestGuard] },
  { path: 'cadastro', component: CadastroPage, canActivate: [guestGuard] },
  { path: 'pedidos', component: PedidosFeedPage, pathMatch: 'full', canActivate: [authGuard] },
  { path: 'pedidos/novo', component: ListingFormPage, canActivate: [authGuard], data: { kind: 'pedido' } },
  { path: 'anuncios/novo', component: ListingFormPage, canActivate: [authGuard], data: { kind: 'anuncio' } },
  { path: 'pedidos/:id/editar', component: ListingFormPage, canActivate: [authGuard, listingOwnerGuard], data: { kind: 'pedido', edit: true } },
  { path: 'anuncios/:id/editar', component: ListingFormPage, canActivate: [authGuard, listingOwnerGuard], data: { kind: 'anuncio', edit: true } },
  { path: 'pedidos/:id', component: PedidoDetailPage, canActivate: [authGuard] },
  { path: 'anuncios', component: AnunciosFeedPage, canActivate: [authGuard] },
  { path: 'anuncios/:id', component: AnuncioDetailPage, canActivate: [authGuard] },
  { path: 'minha-area', component: MinhaAreaPage, canActivate: [authGuard] },
  { path: 'notificacoes', component: NotificacoesPage, canActivate: [authGuard] },
  { path: 'configuracoes', component: ConfiguracoesPage, canActivate: [authGuard] },
  {
    path: '**',
    redirectTo: () => inject(AuthService).isAuthenticated() ? '/pedidos' : '/',
  },
];
