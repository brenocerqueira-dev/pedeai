namespace PedeAi.Api.Models;

public class Usuario
{
    public int Id { get; set; }
    public string Nome { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string Senha { get; set; } = string.Empty;
    public string? Telefone { get; set; }
    public string? FotoUrl { get; set; }
    public string Cidade { get; set; } = string.Empty;
    public string Estado { get; set; } = string.Empty; // Ex: "BA", "SP"

    public DateTime CriadoEm { get; set; } = DateTime.UtcNow;

    public ICollection<Pedido> Pedidos { get; set; } = new List<Pedido>();
    public ICollection<Anuncio> Anuncios { get; set; } = new List<Anuncio>();
    public ICollection<Oferta> Ofertas { get; set; } = new List<Oferta>();
    public ICollection<Notificacao> Notificacoes { get; set; } = new List<Notificacao>();
    public ICollection<PropostaAnuncio> PropostasAnuncio { get; set; } = new List<PropostaAnuncio>();
}