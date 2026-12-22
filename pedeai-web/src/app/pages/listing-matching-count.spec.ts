import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { AnunciosService } from '../services/anuncios.service';
import { AuthService } from '../services/auth.service';
import { CategoriasService } from '../services/categorias.service';
import { IbgeService } from '../services/ibge.service';
import { PedidosService } from '../services/pedidos.service';
import { ToastService } from '../services/toast.service';
import { UploadsService } from '../services/uploads.service';
import { ListingFormPage } from './pages';

describe('ListingFormPage matching count', () => {
  let fixture: ComponentFixture<ListingFormPage>;
  let anuncios: jasmine.SpyObj<AnunciosService>;

  beforeEach(() => {
    anuncios = jasmine.createSpyObj<AnunciosService>('AnunciosService', ['criar', 'atualizar']);
    anuncios.criar.and.returnValue(of({
      id: 5,
      titulo: 'Bicicleta',
      status: 'Ativo',
      compradoresAlertados: 3,
    }));

    TestBed.configureTestingModule({
      imports: [ListingFormPage],
      providers: [
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { data: { kind: 'anuncio' }, paramMap: { get: () => null } } },
        },
        { provide: CategoriasService, useValue: { listar: () => of([]) } },
        { provide: IbgeService, useValue: { listarEstados: () => of([]), listarCidades: () => of([]) } },
        { provide: PedidosService, useValue: {} },
        { provide: AnunciosService, useValue: anuncios },
        { provide: UploadsService, useValue: {} },
        { provide: ToastService, useValue: { show: () => {} } },
        { provide: AuthService, useValue: { getCurrentUser: () => ({ usuarioId: 7 }) } },
      ],
    });

    fixture = TestBed.createComponent(ListingFormPage);
    fixture.detectChanges();
  });

  it('displays the unique buyer count returned by the API in Portuguese', () => {
    const page = fixture.componentInstance;
    page.titulo = 'Bicicleta';
    page.preco = 950;
    page.categoriaId = '1';
    page.estado = 'BA';
    page.cidade = 'Salvador';

    page.salvar();
    fixture.detectChanges();

    expect(anuncios.criar).toHaveBeenCalled();
    expect(fixture.nativeElement.textContent).toContain(
      '3 possíveis compradores compatíveis foram alertados.',
    );
  });
});
