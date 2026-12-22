namespace PedeAi.Api.Models;

public class Oferta
{
    public int Id { get; set; }
    public decimal Preco { get; set; }
    public string? Mensagem { get; set; }
    public string Status { get; set; } = "Pendente"; // Pendente, Aceita, Recusada
    public DateTime CriadaEm { get; set; } = DateTime.UtcNow;

    public int PedidoId { get; set; }
    public Pedido Pedido { get; set; } = null!;

    public int VendedorId { get; set; }
    public Usuario Vendedor { get; set; } = null!;

    public int? AnuncioId { get; set; }
    public Anuncio? Anuncio { get; set; }
}