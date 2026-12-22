using System.Security.Claims;
using System.Globalization;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using PedeAi.Api.Data;
using PedeAi.Api.DTOs;
using PedeAi.Api.Models;

namespace PedeAi.Api.Controllers;

[Authorize]
[ApiController]
[Route("api")]
public class PropostasAnuncioController : ControllerBase
{
    private readonly AppDbContext _context;

    public PropostasAnuncioController(AppDbContext context) => _context = context;

    [HttpPost("anuncios/{anuncioId:int}/propostas")]
    public async Task<IActionResult> Criar(int anuncioId, CriarPropostaAnuncioDto dto)
    {
        var compradorId = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        if (dto.Preco <= 0)
            return BadRequest("O preço da proposta deve ser maior que zero.");

        var anuncio = await _context.Anuncios.FindAsync(anuncioId);
        if (anuncio is null)
            return NotFound("Anúncio não encontrado.");
        if (anuncio.VendedorId == compradorId)
            return BadRequest("Você não pode enviar uma proposta para o seu próprio anúncio.");
        if (anuncio.Status != "Ativo")
            return BadRequest("Este anúncio não está disponível.");
        if (await _context.PropostasAnuncio.AnyAsync(p =>
                p.AnuncioId == anuncioId && p.CompradorId == compradorId && p.Status == "Pendente"))
            return BadRequest("Você já possui uma proposta pendente para este anúncio.");

        var proposta = new PropostaAnuncio
        {
            AnuncioId = anuncioId,
            CompradorId = compradorId,
            Preco = dto.Preco,
            Mensagem = dto.Mensagem?.Trim()
        };
        _context.PropostasAnuncio.Add(proposta);
        var comprador = await _context.Usuarios.FindAsync(compradorId);
        if (comprador is null)
            return Unauthorized();

        var mensagemPreview = proposta.Mensagem is { Length: > 160 }
            ? $"{proposta.Mensagem[..160]}…"
            : proposta.Mensagem;
        _context.Notificacoes.Add(new Notificacao
        {
            UsuarioId = anuncio.VendedorId,
            Tipo = Notificacao.PropostaAnuncioRecebida,
            AnuncioId = anuncioId,
            PropostaAnuncio = proposta,
            Canal = "Sistema",
            Mensagem = $"Você recebeu uma proposta de {FormatarPreco(dto.Preco)} de {comprador.Nome} para o anúncio \"{anuncio.Titulo}\"."
                + (string.IsNullOrWhiteSpace(mensagemPreview) ? string.Empty : $" Mensagem: \"{mensagemPreview}\"")
        });
        await _context.SaveChangesAsync();

        return Created($"/api/anuncios/{anuncioId}/propostas", new
        {
            proposta.Id,
            proposta.AnuncioId,
            proposta.Preco,
            proposta.Mensagem,
            proposta.Status,
            proposta.CriadaEm
        });
    }

    [HttpGet("anuncios/{anuncioId:int}/propostas")]
    public async Task<IActionResult> ListarDoAnuncio(int anuncioId)
    {
        var usuarioId = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        var anuncio = await _context.Anuncios
            .Include(a => a.Vendedor)
            .FirstOrDefaultAsync(a => a.Id == anuncioId);
        if (anuncio is null)
            return NotFound("Anúncio não encontrado.");

        var ehVendedor = anuncio.VendedorId == usuarioId;
        var query = _context.PropostasAnuncio
            .Include(p => p.Comprador)
            .Where(p => p.AnuncioId == anuncioId);
        if (!ehVendedor)
            query = query.Where(p => p.CompradorId == usuarioId);

        var propostas = await query.OrderBy(p => p.Preco).ToListAsync();
        return Ok(propostas.Select(p => new
        {
            p.Id,
            p.AnuncioId,
            p.Preco,
            p.Mensagem,
            p.Status,
            p.CriadaEm,
            Comprador = p.Comprador.Nome,
            CompradorId = p.CompradorId,
            CompradorFotoUrl = p.Comprador.FotoUrl,
            ContatoLiberado = p.Status == "Aceita"
                ? (object)(ehVendedor
                    ? new { p.Comprador.Nome, p.Comprador.Email, p.Comprador.Telefone, p.Comprador.Cidade, p.Comprador.Estado }
                    : new { anuncio.Vendedor.Nome, anuncio.Vendedor.Email, anuncio.Vendedor.Telefone, anuncio.Vendedor.Cidade, anuncio.Vendedor.Estado })
                : null
        }));
    }

    [HttpGet("propostas-anuncios/recebidas")]
    public async Task<IActionResult> Recebidas()
    {
        var vendedorId = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        var propostas = await _context.PropostasAnuncio
            .Include(p => p.Anuncio)
            .Include(p => p.Comprador)
            .Where(p => p.Anuncio.VendedorId == vendedorId)
            .OrderByDescending(p => p.CriadaEm)
            .ToListAsync();

        return Ok(propostas.Select(p => new
        {
            p.Id,
            p.AnuncioId,
            AnuncioTitulo = p.Anuncio.Titulo,
            AnuncioStatus = p.Anuncio.Status,
            p.CompradorId,
            Comprador = p.Comprador.Nome,
            CompradorFotoUrl = p.Comprador.FotoUrl,
            p.Preco,
            p.Mensagem,
            p.Status,
            p.CriadaEm,
            ContatoLiberado = p.Status == "Aceita"
                ? new
                {
                    p.Comprador.Nome,
                    p.Comprador.Email,
                    p.Comprador.Telefone,
                    p.Comprador.Cidade,
                    p.Comprador.Estado
                }
                : null
        }));
    }

    [HttpGet("propostas-anuncios/minhas")]
    public async Task<IActionResult> Minhas()
    {
        var compradorId = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        var propostas = await _context.PropostasAnuncio
            .Include(p => p.Anuncio)
                .ThenInclude(a => a.Vendedor)
            .Where(p => p.CompradorId == compradorId)
            .OrderByDescending(p => p.CriadaEm)
            .ToListAsync();

        return Ok(propostas.Select(p => new
        {
            p.Id,
            p.AnuncioId,
            AnuncioTitulo = p.Anuncio.Titulo,
            p.Preco,
            p.Mensagem,
            p.Status,
            p.CriadaEm,
            ContatoVendedor = p.Status == "Aceita"
                ? new
                {
                    p.Anuncio.Vendedor.Nome,
                    p.Anuncio.Vendedor.Email,
                    p.Anuncio.Vendedor.Telefone,
                    p.Anuncio.Vendedor.Cidade,
                    p.Anuncio.Vendedor.Estado
                }
                : null
        }));
    }

    [HttpPatch("propostas-anuncios/{id:int}/aceitar")]
    public async Task<IActionResult> Aceitar(int id)
    {
        var vendedorId = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        var proposta = await _context.PropostasAnuncio
            .Include(p => p.Anuncio)
                .ThenInclude(a => a.Propostas)
            .Include(p => p.Anuncio)
                .ThenInclude(a => a.Vendedor)
            .Include(p => p.Comprador)
            .FirstOrDefaultAsync(p => p.Id == id);
        if (proposta is null)
            return NotFound("Proposta não encontrada.");
        if (proposta.Anuncio.VendedorId != vendedorId)
            return Forbid();
        if (proposta.Anuncio.Status != "Ativo" || proposta.Status != "Pendente")
            return BadRequest("A proposta ou o anúncio não está mais disponível.");

        proposta.Status = "Aceita";
        proposta.Anuncio.Status = "Vendido";
        foreach (var outra in proposta.Anuncio.Propostas.Where(p => p.Id != id && p.Status == "Pendente"))
        {
            outra.Status = "Recusada";
            _context.Notificacoes.Add(new Notificacao
            {
                UsuarioId = outra.CompradorId,
                Tipo = Notificacao.PropostaAnuncioOutraAceita,
                AnuncioId = proposta.AnuncioId,
                PropostaAnuncioId = outra.Id,
                Canal = "Sistema",
                Mensagem = $"Outra proposta foi aceita para o anúncio \"{proposta.Anuncio.Titulo}\"."
            });
        }
        _context.Notificacoes.Add(new Notificacao
        {
            UsuarioId = proposta.CompradorId,
            Tipo = Notificacao.PropostaAnuncioAceita,
            AnuncioId = proposta.AnuncioId,
            PropostaAnuncioId = proposta.Id,
            Canal = "Sistema",
            Mensagem = $"Sua proposta para o anúncio \"{proposta.Anuncio.Titulo}\" foi aceita! Contato do vendedor: {proposta.Anuncio.Vendedor.Nome} | {proposta.Anuncio.Vendedor.Email}."
        });
        await _context.SaveChangesAsync();

        return Ok(new
        {
            proposta.Id,
            proposta.Status,
            AnuncioStatus = proposta.Anuncio.Status,
            ContatoVendedor = new
            {
                proposta.Anuncio.Vendedor.Nome,
                proposta.Anuncio.Vendedor.Email,
                proposta.Anuncio.Vendedor.Telefone,
                proposta.Anuncio.Vendedor.Cidade,
                proposta.Anuncio.Vendedor.Estado
            }
        });
    }

    [HttpPatch("propostas-anuncios/{id:int}/recusar")]
    public async Task<IActionResult> Recusar(int id)
    {
        var vendedorId = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        var proposta = await _context.PropostasAnuncio
            .Include(p => p.Anuncio)
            .FirstOrDefaultAsync(p => p.Id == id);
        if (proposta is null)
            return NotFound("Proposta não encontrada.");
        if (proposta.Anuncio.VendedorId != vendedorId)
            return Forbid();
        if (proposta.Status != "Pendente")
            return BadRequest("Esta proposta não está pendente.");

        proposta.Status = "Recusada";
        _context.Notificacoes.Add(new Notificacao
        {
            UsuarioId = proposta.CompradorId,
            Tipo = Notificacao.PropostaAnuncioRecusada,
            AnuncioId = proposta.AnuncioId,
            PropostaAnuncioId = proposta.Id,
            Canal = "Sistema",
            Mensagem = $"Sua proposta para o anúncio \"{proposta.Anuncio.Titulo}\" foi recusada."
        });
        await _context.SaveChangesAsync();
        return Ok(new { proposta.Id, proposta.Status });
    }

    private static string FormatarPreco(decimal preco) =>
        preco.ToString("C2", CultureInfo.GetCultureInfo("pt-BR"));
}
