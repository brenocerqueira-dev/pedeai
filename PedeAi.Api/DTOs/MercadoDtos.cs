namespace PedeAi.Api.DTOs;

public record CriarPedidoDto(
    string Titulo,
    string? Descricao,
    decimal PrecoMaximo,
    string Cidade,
    string Estado,
    string CondicaoAceita, // "Novo", "Usado" ou "Qualquer"
    int CategoriaId,
    string? FotoUrl = null
);

public record AtualizarPedidoDto(
    string Titulo,
    string? Descricao,
    decimal PrecoMaximo,
    string Cidade,
    string Estado,
    string CondicaoAceita,
    int CategoriaId,
    string? FotoUrl = null
);

public record AtualizarStatusPedidoDto(
    string Status // "Aberto", "Concluido", "Cancelado"
);

public record CriarAnuncioDto(
    string Titulo,
    string? Descricao,
    decimal Preco,
    string Cidade,
    string Estado,
    string Condicao, // "Novo" ou "Usado"
    int CategoriaId,
    string? FotoUrl = null
);

public record AtualizarAnuncioDto(
    string Titulo,
    string? Descricao,
    decimal Preco,
    string Cidade,
    string Estado,
    string Condicao,
    int CategoriaId,
    string? FotoUrl = null
);

public record AtualizarStatusAnuncioDto(
    string Status // "Ativo", "Vendido", "Pausado"
);