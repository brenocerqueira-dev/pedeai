namespace PedeAi.Api.DTOs;

public record CriarOfertaDto(
    decimal Preco,
    string? Mensagem,
    int? AnuncioId
);

public record CriarPropostaAnuncioDto(
    decimal Preco,
    string? Mensagem
);