namespace PedeAi.Api.Models;

public class Categoria
{
    public int Id { get; set; }
    public string Nome { get; set; } = string.Empty;

    public ICollection<Pedido> Pedidos { get; set; } = new List<Pedido>();
    public ICollection<Anuncio> Anuncios { get; set; } = new List<Anuncio>();
}