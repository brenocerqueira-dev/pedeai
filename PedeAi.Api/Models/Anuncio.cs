namespace PedeAi.Api.Models;

public class Anuncio
{
    public int Id { get; set; }
    public string Titulo { get; set; } = string.Empty;
    public string? Descricao { get; set; }
    public string? FotoUrl { get; set; }
    public decimal Preco { get; set; }
    public string Cidade { get; set; } = string.Empty;

    public string Estado { get; set; } = string.Empty; // Ex: "BA", "SP"
    public string Condicao { get; set; } = "Usado"; // Novo, Usado
    public string Status { get; set; } = "Ativo"; // Ativo, Vendido, Pausado
    public DateTime CriadoEm { get; set; } = DateTime.UtcNow;

    public int VendedorId { get; set; }
    public Usuario Vendedor { get; set; } = null!;

    public int CategoriaId { get; set; }
    public Categoria Categoria { get; set; } = null!;
    public ICollection<PropostaAnuncio> Propostas { get; set; } = new List<PropostaAnuncio>();
}