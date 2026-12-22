namespace PedeAi.Api.Models;

public class Notificacao
{
    public const string Geral = "Geral";
    public const string PedidoCompativel = "PedidoCompativel";
    public const string AnuncioCompativel = "AnuncioCompativel";
    public const string PropostaAnuncioRecebida = "PropostaAnuncioRecebida";
    public const string PropostaAnuncioAceita = "PropostaAnuncioAceita";
    public const string PropostaAnuncioRecusada = "PropostaAnuncioRecusada";
    public const string PropostaAnuncioOutraAceita = "PropostaAnuncioOutraAceita";
    public const string OfertaPedidoRecebida = "OfertaPedidoRecebida";
    public const string OfertaPedidoAceita = "OfertaPedidoAceita";
    public const string OfertaPedidoRecusada = "OfertaPedidoRecusada";
    public const string OfertaPedidoOutraAceita = "OfertaPedidoOutraAceita";

    public int Id { get; set; }
    public string Mensagem { get; set; } = string.Empty;
    public string Tipo { get; set; } = Geral;
    public string Canal { get; set; } = "Sistema"; // Sistema, Email
    public bool Lida { get; set; } = false;
    public DateTime EnviadaEm { get; set; } = DateTime.UtcNow;

    public int UsuarioId { get; set; }
    public Usuario Usuario { get; set; } = null!;

    public int? PedidoId { get; set; }
    public Pedido? Pedido { get; set; }

    public int? AnuncioId { get; set; }
    public Anuncio? Anuncio { get; set; }

    public int? PropostaAnuncioId { get; set; }
    public PropostaAnuncio? PropostaAnuncio { get; set; }
}