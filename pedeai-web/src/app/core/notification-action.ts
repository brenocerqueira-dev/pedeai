import { Notificacao } from '../models/market.models';

export interface NotificationAction {
  label: string;
  commands: string[];
  queryParams?: Record<string, number>;
}

export function notificationAction(notification: Notificacao): NotificationAction | null {
  if (notification.anuncioId) {
    const isProposal = !!notification.propostaAnuncioId;
    return {
      label: isProposal
        ? 'Ver proposta recebida'
        : notification.tipo === 'AnuncioCompativel'
          ? 'Ver anúncio e enviar proposta'
          : 'Ver anúncio',
      commands: ['/anuncios', String(notification.anuncioId)],
      ...(isProposal ? { queryParams: { propostaId: notification.propostaAnuncioId! } } : {}),
    };
  }

  if (notification.pedidoId) {
    return {
      label: notification.tipo === 'PedidoCompativel'
        ? 'Ver pedido e enviar oferta'
        : 'Ver pedido e responder',
      commands: ['/pedidos', String(notification.pedidoId)],
    };
  }

  return null;
}
