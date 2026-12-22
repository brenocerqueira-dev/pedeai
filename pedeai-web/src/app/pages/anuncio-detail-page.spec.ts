import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { AuthService } from '../services/auth.service';
import { AnunciosService } from '../services/anuncios.service';
import { PropostasAnuncioService } from '../services/propostas-anuncio.service';
import { ToastService } from '../services/toast.service';
import { PropostaAnuncio } from '../models/market.models';
import { AnuncioDetailPage } from './pages';

describe('AnuncioDetailPage proposals', () => {
  const anuncio = {
    id: 31,
    titulo: 'Bicicleta urbana',
    descricao: '',
    preco: 950,
    cidade: 'Salvador',
    estado: 'BA',
    condicao: 'Usado',
    status: 'Ativo',
    categoriaId: 1,
    categoria: 'Esportes',
    vendedorId: 22,
    vendedor: 'Vendedora',
  };

  function createPage(
    currentUserId: number,
    propostas: PropostaAnuncio[],
  ): {
    fixture: ComponentFixture<AnuncioDetailPage>;
    service: jasmine.SpyObj<PropostasAnuncioService>;
  } {
    const service = jasmine.createSpyObj<PropostasAnuncioService>(
      'PropostasAnuncioService',
      ['listarDoAnuncio', 'criar', 'aceitar', 'recusar'],
    );
    service.listarDoAnuncio.and.returnValue(of(propostas));
    service.aceitar.and.returnValue(of({}));
    service.recusar.and.returnValue(of({}));

    TestBed.configureTestingModule({
      imports: [AnuncioDetailPage],
      providers: [
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: { get: () => '31' } } },
        },
        { provide: AnunciosService, useValue: { obter: () => of({ ...anuncio }) } },
        { provide: PropostasAnuncioService, useValue: service },
        {
          provide: AuthService,
          useValue: {
            isAuthenticated: () => true,
            getCurrentUser: () => ({ usuarioId: currentUserId }),
          },
        },
        { provide: ToastService, useValue: { show: () => {} } },
      ],
    });

    const fixture = TestBed.createComponent(AnuncioDetailPage);
    fixture.detectChanges();
    fixture.detectChanges();
    return { fixture, service };
  }

  it('shows the offer form to a buyer who opens a matching active ad', () => {
    const { fixture } = createPage(7, []);

    expect(fixture.nativeElement.textContent).toContain('Enviar proposta');
    expect(fixture.nativeElement.querySelector('input[appBrlCurrencyMask]')).not.toBeNull();
  });

  it('shows received proposal details and lets the owner accept it', () => {
    const proposal: PropostaAnuncio = {
      id: 8,
      anuncioId: 31,
      preco: 800,
      mensagem: 'Posso retirar amanhã.',
      status: 'Pendente',
      criadaEm: '2026-12-21T12:00:00Z',
      comprador: 'Ana Compradora',
      compradorFotoUrl: null,
    };
    const { fixture, service } = createPage(22, [proposal]);

    expect(fixture.nativeElement.textContent).toContain('Ana Compradora');
    expect(fixture.nativeElement.textContent).toContain('Posso retirar amanhã.');
    expect(fixture.nativeElement.textContent).toContain('R$800.00');
    expect(fixture.nativeElement.textContent).toContain('Este anúncio pertence a você.');
    expect(fixture.nativeElement.querySelector('input[appBrlCurrencyMask]')).toBeNull();

    const buttons = fixture.nativeElement.querySelectorAll('button') as NodeListOf<HTMLButtonElement>;
    const accept = Array.from(buttons)
      .find((button) => button.textContent?.trim() === 'Aceitar')!;
    accept.click();

    expect(service.aceitar).toHaveBeenCalledWith(8);
  });
});
