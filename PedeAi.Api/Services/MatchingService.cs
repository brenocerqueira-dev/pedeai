using System.Globalization;
using System.Text;
using Microsoft.EntityFrameworkCore;
using PedeAi.Api.Data;
using PedeAi.Api.Models;

namespace PedeAi.Api.Services;

public class MatchingService
{
    private const int LimiteAlertasDiarios = 10;

    private readonly AppDbContext _context;
    private readonly NotificacaoQueue _queue;

    public MatchingService(AppDbContext context, NotificacaoQueue queue)
    {
        _context = context;
        _queue = queue;
    }

    public async Task<int> ProcessarNovoPedidoAsync(Pedido pedido)
    {
        if (pedido.Status != "Aberto")
            return 0;

        var anunciosCandidatos = await _context.Anuncios
            .Include(a => a.Vendedor)
            .Where(a => a.Status == "Ativo"
                     && a.CategoriaId == pedido.CategoriaId
                     && a.Preco <= pedido.PrecoMaximo
                     && a.VendedorId != pedido.CompradorId)
            .ToListAsync();

        var anunciosCompativeis = anunciosCandidatos
            .Where(a => LocalizacoesCompativeis(a.Cidade, a.Estado, pedido.Cidade, pedido.Estado))
            .Where(a => CondicoesCompativeis(pedido.CondicaoAceita, a.Condicao))
            .Where(a => MatchingTextMatcher.Matches(
                pedido.Titulo, pedido.Descricao, a.Titulo, a.Descricao))
            .GroupBy(a => a.VendedorId)
            .Select(grupo => grupo.OrderBy(a => a.Preco).ThenBy(a => a.Id).First())
            .ToList();

        var inicioDoDia = DateTime.UtcNow.Date;
        var jobsParaEnfileirar = new List<AlertaExternoJob>();

        foreach (var anuncio in anunciosCompativeis)
        {
            var jaNotificado = await _context.Notificacoes.AnyAsync(n =>
                n.UsuarioId == anuncio.VendedorId
                && n.PedidoId == pedido.Id
                && (n.Tipo == Notificacao.PedidoCompativel
                    || (n.Tipo == Notificacao.Geral
                        && n.Mensagem.StartsWith("Novo pedido compatível com seu anúncio:"))));
            if (jaNotificado)
                continue;

            var alertasHoje = await _context.Notificacoes
                .CountAsync(n => n.UsuarioId == anuncio.VendedorId
                              && n.Canal == "Sistema"
                              && n.EnviadaEm >= inicioDoDia);
            if (alertasHoje >= LimiteAlertasDiarios)
                continue;

            var mensagem = $"Novo pedido compatível com seu anúncio: \"{pedido.Titulo}\" (até {FormatarPreco(pedido.PrecoMaximo)}) em {pedido.Cidade}/{pedido.Estado}.";

            _context.Notificacoes.Add(new Notificacao
            {
                UsuarioId = anuncio.VendedorId,
                Tipo = Notificacao.PedidoCompativel,
                PedidoId = pedido.Id,
                Canal = "Sistema",
                Mensagem = mensagem
            });

            jobsParaEnfileirar.Add(new AlertaExternoJob(
                anuncio.Vendedor.Email,
                anuncio.Vendedor.Nome,
                $"PedeAí: alguém procura \"{pedido.Titulo}\"",
                mensagem));
        }

        await PersistirEEnfileirarAsync(jobsParaEnfileirar);
        return jobsParaEnfileirar.Count;
    }

    public async Task<int> ProcessarNovoAnuncioAsync(Anuncio anuncio)
    {
        if (anuncio.Status != "Ativo")
            return 0;

        var pedidosCandidatos = await _context.Pedidos
            .Include(p => p.Comprador)
            .Where(p => p.Status == "Aberto"
                     && p.CategoriaId == anuncio.CategoriaId
                     && anuncio.Preco <= p.PrecoMaximo
                     && p.CompradorId != anuncio.VendedorId)
            .ToListAsync();

        var pedidosCompativeis = pedidosCandidatos
            .Where(p => LocalizacoesCompativeis(p.Cidade, p.Estado, anuncio.Cidade, anuncio.Estado))
            .Where(p => CondicoesCompativeis(p.CondicaoAceita, anuncio.Condicao))
            .Where(p => MatchingTextMatcher.Matches(
                p.Titulo, p.Descricao, anuncio.Titulo, anuncio.Descricao))
            .GroupBy(p => p.CompradorId)
            .Select(grupo => grupo
                .OrderBy(p => p.PrecoMaximo - anuncio.Preco)
                .ThenByDescending(p => p.CriadoEm)
                .ThenBy(p => p.Id)
                .First())
            .ToList();

        var inicioDoDia = DateTime.UtcNow.Date;
        var jobsParaEnfileirar = new List<AlertaExternoJob>();

        foreach (var pedido in pedidosCompativeis)
        {
            var jaNotificado = await _context.Notificacoes.AnyAsync(n =>
                n.UsuarioId == pedido.CompradorId
                && n.AnuncioId == anuncio.Id
                && n.Tipo == Notificacao.AnuncioCompativel);
            if (jaNotificado)
                continue;

            var alertasHoje = await _context.Notificacoes
                .CountAsync(n => n.UsuarioId == pedido.CompradorId
                              && n.Canal == "Sistema"
                              && n.EnviadaEm >= inicioDoDia);
            if (alertasHoje >= LimiteAlertasDiarios)
                continue;

            var mensagem = $"Um vendedor anunciou \"{anuncio.Titulo}\" por {FormatarPreco(anuncio.Preco)}, compatível com seu pedido \"{pedido.Titulo}\"!";

            _context.Notificacoes.Add(new Notificacao
            {
                UsuarioId = pedido.CompradorId,
                Tipo = Notificacao.AnuncioCompativel,
                PedidoId = pedido.Id,
                AnuncioId = anuncio.Id,
                Canal = "Sistema",
                Mensagem = mensagem
            });

            jobsParaEnfileirar.Add(new AlertaExternoJob(
                pedido.Comprador.Email,
                pedido.Comprador.Nome,
                $"PedeAí: oferta compatível com \"{pedido.Titulo}\"",
                mensagem));
        }

        await PersistirEEnfileirarAsync(jobsParaEnfileirar);
        return jobsParaEnfileirar.Count;
    }

    private async Task PersistirEEnfileirarAsync(List<AlertaExternoJob> jobs)
    {
        if (jobs.Count == 0)
            return;

        await _context.SaveChangesAsync();
        foreach (var job in jobs)
            await _queue.EnfileirarAsync(job);
    }

    private static bool LocalizacoesCompativeis(
        string cidade1,
        string estado1,
        string cidade2,
        string estado2) =>
        Normalizar(cidade1) == Normalizar(cidade2)
        && Normalizar(estado1) == Normalizar(estado2);

    private static bool CondicoesCompativeis(string condicaoAceita, string condicaoAnuncio) =>
        string.Equals(Normalizar(condicaoAceita), "QUALQUER", StringComparison.Ordinal)
        || string.Equals(Normalizar(condicaoAceita), Normalizar(condicaoAnuncio), StringComparison.Ordinal);

    private static string Normalizar(string texto)
    {
        var normalizado = texto.Trim().Normalize(NormalizationForm.FormD);
        var sb = new StringBuilder(normalizado.Length);

        foreach (var c in normalizado)
        {
            if (CharUnicodeInfo.GetUnicodeCategory(c) == UnicodeCategory.NonSpacingMark)
                continue;

            sb.Append(char.IsLetterOrDigit(c) ? char.ToUpperInvariant(c) : ' ');
        }

        return string.Join(' ', sb.ToString().Split(' ', StringSplitOptions.RemoveEmptyEntries));
    }

    private static string FormatarPreco(decimal preco) =>
        preco.ToString("C2", CultureInfo.GetCultureInfo("pt-BR"));
}
