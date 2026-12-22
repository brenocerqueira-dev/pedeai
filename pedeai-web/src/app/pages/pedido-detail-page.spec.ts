import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { AuthService } from '../services/auth.service';
import { AnunciosService } from '../services/anuncios.service';
import { OfertasService } from '../services/ofertas.service';
import { PedidosService } from '../services/pedidos.service';
import { ToastService } from '../services/toast.service';
import { PedidoDetailPage } from './pages';

describe('PedidoDetailPage ownership', () => {
  let fixture: ComponentFixture<PedidoDetailPage>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [PedidoDetailPage],
      providers: [
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: { get: () => '42' } } },
        },
        {
          provide: PedidosService,
          useValue: {
            obter: () => of({
              id: 42,
              titulo: 'Fox 2009',
              precoMaximo: 59990,
              cidade: 'Salvador',
              estado: 'BA',
              condicaoAceita: 'Qualquer',
              status: 'Aberto',
              categoriaId: 5,
              categoria: 'Veículos',
              compradorId: 7,
              comprador: 'Comprador',
            }),
          },
        },
        { provide: OfertasService, useValue: { listarDoPedido: () => of([]) } },
        { provide: AnunciosService, useValue: {} },
        {
          provide: AuthService,
          useValue: {
            isAuthenticated: () => true,
            getCurrentUser: () => ({ usuarioId: 7 }),
          },
        },
        { provide: ToastService, useValue: { show: () => {} } },
      ],
    });

    fixture = TestBed.createComponent(PedidoDetailPage);
    fixture.detectChanges();
    fixture.detectChanges();
  });

  it('hides the offer form and shows the owner notice and management link', () => {
    expect(fixture.nativeElement.textContent).toContain('Este pedido pertence a você.');
    expect(fixture.nativeElement.querySelector('input[appBrlCurrencyMask]')).toBeNull();
    expect(fixture.nativeElement.textContent).toContain('Editar pedido');
  });
});
