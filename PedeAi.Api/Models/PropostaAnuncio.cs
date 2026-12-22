namespace PedeAi.Api.Models;

public class PropostaAnuncio
{
    public int Id { get; set; }
    public int AnuncioId { get; set; }
    public Anuncio Anuncio { get; set; } = null!;
    public int CompradorId { get; set; }
    public Usuario Comprador { get; set; } = null!;
    public decimal Preco { get; set; }
    public string? Mensagem { get; set; }
    public string Status { get; set; } = "Pendente";
    public DateTime CriadaEm { get; set; } = DateTime.UtcNow;
}
