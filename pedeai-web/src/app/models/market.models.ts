export interface AuthSession {
  token: string;
  usuarioId: number;
  nome: string;
  email: string;
  fotoUrl?: string | null;
}

export interface AuthResponse extends AuthSession {}

export interface RegisterRequest {
  nome: string;
  email: string;
  senha: string;
  telefone?: string;
  cidade: string;
  estado: string;
}

export interface LoginRequest {
  email: string;
  senha: string;
}

export interface Categoria {
  id: number;
  nome: string;
}

export interface LocalidadeEstado {
  id: number;
  sigla: string;
  nome: string;
}

export interface LocalidadeCidade {
  id: number;
  nome: string;
}

export interface ListingFilters {
  categoriaId?: number;
  estado?: string;
  cidade?: string;
  busca?: string;
}

export interface Pedido {
  id: number;
  titulo: string;
  descricao?: string | null;
  fotoUrl?: string | null;
  precoMaximo: number;
  cidade: string;
  estado: string;
  condicaoAceita: 'Novo' | 'Usado' | 'Qualquer' | string;
  status: string;
  criadoEm?: string;
  validoAte?: string;
  categoriaId: number;
  categoria: string;
  compradorId?: number;
  comprador?: string;
  totalOfertas?: number;
}

export interface Anuncio {
  id: number;
  titulo: string;
  descricao?: string | null;
  fotoUrl?: string | null;
  preco: number;
  cidade: string;
  estado: string;
  condicao: 'Novo' | 'Usado' | string;
  status: string;
  criadoEm?: string;
  categoriaId: number;
  categoria: string;
  vendedorId?: number;
  vendedor?: string;
}

export interface PedidoRequest {
  titulo: string;
  descricao?: string;
  precoMaximo: number;
  cidade: string;
  estado: string;
  condicaoAceita: 'Novo' | 'Usado' | 'Qualquer';
  categoriaId: number;
  fotoUrl?: string | null;
}

export interface AnuncioRequest {
  titulo: string;
  descricao?: string;
  preco: number;
  cidade: string;
  estado: string;
  condicao: 'Novo' | 'Usado';
  categoriaId: number;
  fotoUrl?: string | null;
}

export interface PedidoCreateResponse {
  id: number;
  titulo: string;
  status: string;
  vendedoresAlertados?: number;
}

export interface AnuncioCreateResponse {
  id: number;
  titulo: string;
  status: string;
  compradoresAlertados?: number;
}

export interface UpdateStatusRequest {
  status: string;
}

export interface Contato {
  nome: string;
  email: string;
  telefone?: string | null;
  cidade: string;
  estado: string;
}

export interface Oferta {
  id: number;
  pedidoId?: number;
  pedidoTitulo?: string;
  preco: number;
  mensagem?: string | null;
  status: 'Pendente' | 'Aceita' | 'Recusada' | string;
  criadaEm?: string;
  anuncioId?: number | null;
  anuncioTitulo?: string | null;
  vendedor?: string;
  contatoLiberado?: Contato | null;
  contatoComprador?: Contato | null;
}

export interface OfertaRequest {
  preco: number;
  mensagem?: string;
  anuncioId?: number;
}

export interface Notificacao {
  id: number;
  mensagem: string;
  tipo: string;
  canal: string;
  lida: boolean;
  enviadaEm: string;
  pedidoId?: number | null;
  anuncioId?: number | null;
  propostaAnuncioId?: number | null;
}

export interface PerfilUsuario {
  id: number;
  nome: string;
  email: string;
  telefone?: string | null;
  cidade: string;
  estado: string;
  fotoUrl?: string | null;
}

export interface AtualizarPerfilRequest {
  nome: string;
  telefone?: string;
  cidade: string;
  estado: string;
  fotoUrl?: string | null;
}

export interface PropostaAnuncio {
  id: number;
  anuncioId: number;
  anuncioTitulo?: string;
  anuncioStatus?: string;
  compradorId?: number;
  compradorFotoUrl?: string | null;
  preco: number;
  mensagem?: string | null;
  status: 'Pendente' | 'Aceita' | 'Recusada' | string;
  criadaEm?: string;
  comprador?: string;
  contatoLiberado?: Contato | null;
  contatoVendedor?: Contato | null;
}

export interface CriarPropostaAnuncioRequest {
  preco: number;
  mensagem?: string;
}
