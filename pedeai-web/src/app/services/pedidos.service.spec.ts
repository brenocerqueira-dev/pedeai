import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { PedidosService } from './pedidos.service';
import { environment } from '../../environments/environment';

const pedidosUrl = `${environment.apiUrl}/Pedidos`;

describe('PedidosService', () => {
  let service: PedidosService;
  let controller: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(PedidosService);
    controller = TestBed.inject(HttpTestingController);
  });

  afterEach(() => controller.verify());

  it('requests the feed without empty filter query parameters', () => {
    service.listar().subscribe();

    const request = controller.expectOne(pedidosUrl);
    expect(request.request.params.keys()).toEqual([]);
    request.flush([]);
  });

  it('sends location filters as the UF and municipality name', () => {
    service.listar({ estado: 'BA', cidade: 'Salvador' }).subscribe();

    const request = controller.expectOne(
      (candidate) => candidate.url === pedidosUrl,
    );
    expect(request.request.params.get('estado')).toBe('BA');
    expect(request.request.params.get('cidade')).toBe('Salvador');
    request.flush([]);
  });
});
