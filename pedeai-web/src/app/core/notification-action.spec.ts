import { Notificacao } from '../models/market.models';
import { notificationAction } from './notification-action';

const notification = (overrides: Partial<Notificacao>): Notificacao => ({
  id: 1,
  mensagem: 'Match encontrado',
  tipo: 'AnuncioCompativel',
  canal: 'Sistema',
  lida: false,
  enviadaEm: '2026-12-21T12:00:00Z',
  ...overrides,
});

describe('notificationAction', () => {
  it('opens a matching ad detail where the proposal form is available', () => {
    expect(notificationAction(notification({ anuncioId: 31 }))).toEqual({
      label: 'Ver anúncio e enviar proposta',
      commands: ['/anuncios', '31'],
    });
  });

  it('opens the matching request detail where the offer form is available', () => {
    expect(notificationAction(notification({
      tipo: 'PedidoCompativel',
      pedidoId: 42,
    }))).toEqual({
      label: 'Ver pedido e enviar oferta',
      commands: ['/pedidos', '42'],
    });
  });

  it('links received proposal alerts to the ad and proposal reference', () => {
    expect(notificationAction(notification({
      tipo: 'PropostaAnuncioRecebida',
      anuncioId: 31,
      propostaAnuncioId: 8,
    }))).toEqual({
      label: 'Ver proposta recebida',
      commands: ['/anuncios', '31'],
      queryParams: { propostaId: 8 },
    });
  });
});
