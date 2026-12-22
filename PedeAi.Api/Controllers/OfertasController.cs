using System.Security.Claims;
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
public class OfertasController : ControllerBase
{
    private readonly AppDbContext _context;

    public OfertasController(AppDbContext context) => _context = context;

    [HttpPost("pedidos/{pedidoId}/ofertas")]
    public async Task<IActionResult> CriarOferta(int pedidoId, CriarOfertaDto dto)
    {
        var vendedorId = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

        if (dto.Preco <= 0)
            return BadRequest("O preço da oferta deve ser maior que zero.");

        var pedido = await _context.Pedidos.FindAsync(pedidoId);
        if (pedido is null)
            return NotFound("Pedido não encontrado.");

        if (pedido.CompradorId == vendedorId)
            return BadRequest("Você não pode enviar uma oferta para o seu próprio pedido.");

        if (pedido.Status != "Aberto")
            return BadRequest("Este pedido não está aberto para receber ofertas.");

        var jaTemOfertaPendente = await _context.Ofertas
            .AnyAsync(o => o.PedidoId == pedidoId && o.VendedorId == vendedorId && o.Status == "Pendente");
        if (jaTemOfertaPendente)
            return BadRequest("Você já possui uma oferta pendente para este pedido.");

        if (dto.AnuncioId.HasValue)
        {
            var anuncioValido = await _context.Anuncios
                .AnyAsync(a => a.Id == dto.AnuncioId.Value
                            && a.VendedorId == vendedorId
                            && a.Status == "Ativo");
            if (!anuncioValido)
                return BadRequest("Anúncio vinculado inválido ou não pertence a você.");
        }

        var oferta = new Oferta
        {
            PedidoId = pedidoId,
            VendedorId = vendedorId,
            AnuncioId = dto.AnuncioId,
            Preco = dto.Preco,
            Mensagem = dto.Mensagem
        };

        _context.Ofertas.Add(oferta);
        _context.Notificacoes.Add(new Notificacao
        {
            UsuarioId = pedido.CompradorId,
            Tipo = Notificacao.OfertaPedidoRecebida,
            PedidoId = pedidoId,
            Canal = "Sistema",
            Mensagem = $"Você recebeu uma oferta de R$ {dto.Preco:F2} para o pedido \"{pedido.Titulo}\"."
        });

        await _context.SaveChangesAsync();

        return Created($"/api/pedidos/{pedidoId}/ofertas", new
        {
            oferta.Id,
            oferta.PedidoId,
            oferta.Preco,
            oferta.Mensagem,
            oferta.Status,
            oferta.AnuncioId
        });
    }

    [HttpGet("pedidos/{pedidoId}/ofertas")]
    public async Task<IActionResult> ListarOfertasDoPedido(int pedidoId)
    {
        var usuarioId = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

        var pedido = await _context.Pedidos
            .Include(p => p.Comprador)
            .FirstOrDefaultAsync(p => p.Id == pedidoId);

        if (pedido is null)
            return NotFound("Pedido não encontrado.");

        var query = _context.Ofertas
            .Include(o => o.Vendedor)
            .Include(o => o.Anuncio)
            .Where(o => o.PedidoId == pedidoId);

        var ehComprador = pedido.CompradorId == usuarioId;
        if (!ehComprador)
            query = query.Where(o => o.VendedorId == usuarioId);

        var ofertas = await query
            .OrderBy(o => o.Preco)
            .ToListAsync();

        var resultado = ofertas.Select(o => new
        {
            o.Id,
            o.Preco,
            o.Mensagem,
            o.Status,
            o.CriadaEm,
            o.AnuncioId,
            AnuncioTitulo = o.Anuncio?.Titulo,
            Vendedor = o.Vendedor.Nome,
            ContatoLiberado = o.Status == "Aceita"
                ? (object)(ehComprador
                    ? new { o.Vendedor.Nome, o.Vendedor.Email, o.Vendedor.Telefone, o.Vendedor.Cidade, o.Vendedor.Estado }
                    : new { pedido.Comprador.Nome, pedido.Comprador.Email, pedido.Comprador.Telefone, pedido.Comprador.Cidade, pedido.Comprador.Estado })
                : null
        });

        return Ok(resultado);
    }

    [HttpGet("ofertas/minhas")]
    public async Task<IActionResult> MinhasOfertas()
    {
        var vendedorId = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

        var ofertas = await _context.Ofertas
            .Include(o => o.Pedido)
                .ThenInclude(p => p.Comprador)
            .Where(o => o.VendedorId == vendedorId)
            .OrderByDescending(o => o.CriadaEm)
            .ToListAsync();

        var resultado = ofertas.Select(o => new
        {
            o.Id,
            o.PedidoId,
            PedidoTitulo = o.Pedido.Titulo,
            o.Preco,
            o.Mensagem,
            o.Status,
            o.CriadaEm,
            ContatoComprador = o.Status == "Aceita"
                ? new
                {
                    o.Pedido.Comprador.Nome,
                    o.Pedido.Comprador.Email,
                    o.Pedido.Comprador.Telefone,
                    o.Pedido.Comprador.Cidade,
                    o.Pedido.Comprador.Estado
                }
                : null
        });

        return Ok(resultado);
    }

    [HttpPatch("ofertas/{id}/aceitar")]
    public async Task<IActionResult> AceitarOferta(int id)
    {
        var usuarioId = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

        var oferta = await _context.Ofertas
            .Include(o => o.Pedido)
                .ThenInclude(p => p.Ofertas)
            .Include(o => o.Pedido)
                .ThenInclude(p => p.Comprador)
            .Include(o => o.Vendedor)
            .Include(o => o.Anuncio)
            .FirstOrDefaultAsync(o => o.Id == id);

        if (oferta is null)
            return NotFound("Oferta não encontrada.");

        if (oferta.Pedido.CompradorId != usuarioId)
            return Forbid();

        if (oferta.Pedido.Status != "Aberto")
            return BadRequest("Este pedido não está mais aberto.");

        if (oferta.Status != "Pendente")
            return BadRequest("Esta oferta não está pendente.");

        oferta.Status = "Aceita";
        oferta.Pedido.Status = "Concluido";

        if (oferta.Anuncio is not null && oferta.Anuncio.Status == "Ativo")
            oferta.Anuncio.Status = "Vendido";

        var comprador = oferta.Pedido.Comprador;
        _context.Notificacoes.Add(new Notificacao
        {
            UsuarioId = oferta.VendedorId,
            Tipo = Notificacao.OfertaPedidoAceita,
            PedidoId = oferta.PedidoId,
            Canal = "Sistema",
            Mensagem = $"Sua oferta de R$ {oferta.Preco:F2} no pedido \"{oferta.Pedido.Titulo}\" foi aceita! Contato do comprador: {comprador.Nome} | {comprador.Email} | {comprador.Telefone ?? "sem telefone"}."
        });

        var outrasOfertas = oferta.Pedido.Ofertas
            .Where(o => o.Id != oferta.Id && o.Status == "Pendente")
            .ToList();

        foreach (var outra in outrasOfertas)
        {
            outra.Status = "Recusada";
            _context.Notificacoes.Add(new Notificacao
            {
                UsuarioId = outra.VendedorId,
                Tipo = Notificacao.OfertaPedidoOutraAceita,
                PedidoId = oferta.PedidoId,
                Canal = "Sistema",
                Mensagem = $"O comprador escolheu outra oferta para o pedido \"{oferta.Pedido.Titulo}\"."
            });
        }

        await _context.SaveChangesAsync();

        return Ok(new
        {
            Mensagem = "Oferta aceita com sucesso!",
            OfertaId = oferta.Id,
            PedidoStatus = oferta.Pedido.Status,
            ContatoVendedor = new
            {
                oferta.Vendedor.Nome,
                oferta.Vendedor.Email,
                oferta.Vendedor.Telefone,
                oferta.Vendedor.Cidade,
                oferta.Vendedor.Estado
            }
        });
    }

    [HttpPatch("ofertas/{id}/recusar")]
    public async Task<IActionResult> RecusarOferta(int id)
    {
        var usuarioId = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

        var oferta = await _context.Ofertas
            .Include(o => o.Pedido)
            .FirstOrDefaultAsync(o => o.Id == id);

        if (oferta is null)
            return NotFound("Oferta não encontrada.");

        if (oferta.Pedido.CompradorId != usuarioId)
            return Forbid();

        if (oferta.Status != "Pendente")
            return BadRequest("Esta oferta não está pendente.");

        oferta.Status = "Recusada";
        _context.Notificacoes.Add(new Notificacao
        {
            UsuarioId = oferta.VendedorId,
            Tipo = Notificacao.OfertaPedidoRecusada,
            PedidoId = oferta.PedidoId,
            Canal = "Sistema",
            Mensagem = $"Sua oferta no pedido \"{oferta.Pedido.Titulo}\" foi recusada pelo comprador."
        });

        await _context.SaveChangesAsync();

        return Ok(new { oferta.Id, oferta.Status });
    }
}