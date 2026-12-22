namespace PedeAi.Api.Models;

public class Pedido
{
    public int Id { get; set; }
    public string Titulo { get; set; } = string.Empty;
    public string? Descricao { get; set; }
    public string? FotoUrl { get; set; }
    public decimal PrecoMaximo { get; set; }
    public string Cidade { get; set; } = string.Empty;
    public string Estado { get; set; } = string.Empty;
    public string CondicaoAceita { get; set; } = "Qualquer"; // Novo, Usado, Qualquer
    public string Status { get; set; } = "Aberto"; // Aberto, Concluido, Expirado, Cancelado
    public DateTime CriadoEm { get; set; } = DateTime.UtcNow;
    public DateTime ValidoAte { get; set; } = DateTime.UtcNow.AddDays(30);

    public int CompradorId { get; set; }
    public Usuario Comprador { get; set; } = null!;

    public int CategoriaId { get; set; }
    public Categoria Categoria { get; set; } = null!;

    public ICollection<Oferta> Ofertas { get; set; } = new List<Oferta>();
}