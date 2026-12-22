using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using PedeAi.Api.Data;
using PedeAi.Api.DTOs;
using PedeAi.Api.Models;
using PedeAi.Api.Services;

namespace PedeAi.Api.Controllers;

[Authorize]
[ApiController]
[Route("api/[controller]")]
public class PedidosController : ControllerBase
{
    private static readonly string[] CondicoesValidas = { "Novo", "Usado", "Qualquer" };
    private static readonly string[] StatusValidos = { "Aberto", "Concluido", "Cancelado" };

    private readonly AppDbContext _context;
    private readonly MatchingService _matchingService;

    public PedidosController(AppDbContext context, MatchingService matchingService)
    {
        _context = context;
        _matchingService = matchingService;
    }

    [HttpGet]
    public async Task<IActionResult> Listar(
        [FromQuery] int? categoriaId,
        [FromQuery] string? estado,
        [FromQuery] string? cidade,
        [FromQuery] string? busca)
    {
        var query = _context.Pedidos
            .Where(p => p.Status == "Aberto")
            .AsQueryable();

        if (categoriaId.HasValue)
            query = query.Where(p => p.CategoriaId == categoriaId.Value);

        if (!string.IsNullOrWhiteSpace(estado))
            query = query.Where(p => p.Estado == estado.Trim().ToUpper());

        if (!string.IsNullOrWhiteSpace(cidade))
            query = query.Where(p => p.Cidade.ToLower().Contains(cidade.Trim().ToLower()));

        if (!string.IsNullOrWhiteSpace(busca))
            query = query.Where(p => p.Titulo.ToLower().Contains(busca.Trim().ToLower()));

        var pedidos = await query
            .OrderByDescending(p => p.CriadoEm)
            .Select(p => new
            {
                p.Id,
                p.Titulo,
                p.Descricao,
                p.FotoUrl,
                p.PrecoMaximo,
                p.Cidade,
                p.Estado,
                p.CondicaoAceita,
                p.Status,
                p.CriadoEm,
                p.ValidoAte,
                p.CategoriaId,
                Categoria = p.Categoria.Nome,
                p.CompradorId,
                Comprador = p.Comprador.Nome,
                TotalOfertas = p.Ofertas.Count
            })
            .ToListAsync();

        return Ok(pedidos);
    }

    [Authorize]
    [HttpGet("meus")]
    public async Task<IActionResult> MeusPedidos()
    {
        var usuarioId = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

        var pedidos = await _context.Pedidos
            .Where(p => p.CompradorId == usuarioId)
            .OrderByDescending(p => p.CriadoEm)
            .Select(p => new
            {
                p.Id,
                p.Titulo,
                p.Descricao,
                p.FotoUrl,
                p.PrecoMaximo,
                p.Cidade,
                p.Estado,
                p.CondicaoAceita,
                p.Status,
                p.CriadoEm,
                p.ValidoAte,
                p.CategoriaId,
                Categoria = p.Categoria.Nome,
                TotalOfertas = p.Ofertas.Count
            })
            .ToListAsync();

        return Ok(pedidos);
    }

    [HttpGet("{id:int}")]
    public async Task<IActionResult> ObterPorId(int id)
    {
        var pedido = await _context.Pedidos
            .Where(p => p.Id == id)
            .Select(p => new
            {
                p.Id,
                p.Titulo,
                p.Descricao,
                p.FotoUrl,
                p.PrecoMaximo,
                p.Cidade,
                p.Estado,
                p.CondicaoAceita,
                p.Status,
                p.CriadoEm,
                p.ValidoAte,
                p.CategoriaId,
                Categoria = p.Categoria.Nome,
                p.CompradorId,
                Comprador = p.Comprador.Nome,
                TotalOfertas = p.Ofertas.Count
            })
            .FirstOrDefaultAsync();

        if (pedido is null)
            return NotFound("Pedido não encontrado.");

        return Ok(pedido);
    }

    [Authorize]
    [HttpPost]
    public async Task<IActionResult> Criar(CriarPedidoDto dto)
    {
        if (string.IsNullOrWhiteSpace(dto.Titulo))
            return BadRequest("O título do pedido é obrigatório.");

        if (dto.PrecoMaximo <= 0)
            return BadRequest("O preço máximo deve ser maior que zero.");

        if (string.IsNullOrWhiteSpace(dto.Cidade) || string.IsNullOrWhiteSpace(dto.Estado) || dto.Estado.Trim().Length != 2)
            return BadRequest("Informe a cidade e a sigla do estado (2 letras, ex.: BA).");

        var condicao = string.IsNullOrWhiteSpace(dto.CondicaoAceita)
            ? "Qualquer"
            : CondicoesValidas.FirstOrDefault(c => c.Equals(dto.CondicaoAceita.Trim(), StringComparison.OrdinalIgnoreCase));

        if (condicao is null)
            return BadRequest("Condição inválida. Use: Novo, Usado ou Qualquer.");

        var categoriaExiste = await _context.Categorias.AnyAsync(c => c.Id == dto.CategoriaId);
        if (!categoriaExiste)
            return BadRequest("Categoria informada não existe.");

        var usuarioId = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

        var pedido = new Pedido
        {
            Titulo = dto.Titulo.Trim(),
            Descricao = dto.Descricao?.Trim(),
            FotoUrl = dto.FotoUrl,
            PrecoMaximo = dto.PrecoMaximo,
            Cidade = dto.Cidade.Trim(),
            Estado = dto.Estado.Trim().ToUpper(),
            CondicaoAceita = condicao,
            CategoriaId = dto.CategoriaId,
            CompradorId = usuarioId
        };

        _context.Pedidos.Add(pedido);
        await _context.SaveChangesAsync();

        var vendedoresAlertados = await _matchingService.ProcessarNovoPedidoAsync(pedido);

        return CreatedAtAction(nameof(ObterPorId), new { id = pedido.Id }, new
        {
            pedido.Id,
            pedido.Titulo,
            pedido.Status,
            pedido.FotoUrl,
            VendedoresAlertados = vendedoresAlertados
        });
    }

    [Authorize]
    [HttpPut("{id:int}")]
    public async Task<IActionResult> Atualizar(int id, AtualizarPedidoDto dto)
    {
        var usuarioId = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        var pedido = await _context.Pedidos.FindAsync(id);

        if (pedido is null) return NotFound("Pedido não encontrado.");
        if (pedido.CompradorId != usuarioId) return Forbid();
        if (pedido.Status != "Aberto") return BadRequest("Apenas pedidos abertos podem ser editados.");

        if (string.IsNullOrWhiteSpace(dto.Titulo))
            return BadRequest("O título do pedido é obrigatório.");

        if (dto.PrecoMaximo <= 0)
            return BadRequest("O preço máximo deve ser maior que zero.");

        if (string.IsNullOrWhiteSpace(dto.Cidade) || string.IsNullOrWhiteSpace(dto.Estado) || dto.Estado.Trim().Length != 2)
            return BadRequest("Informe a cidade e a sigla do estado (2 letras, ex.: BA).");

        var condicao = string.IsNullOrWhiteSpace(dto.CondicaoAceita)
            ? "Qualquer"
            : CondicoesValidas.FirstOrDefault(c => c.Equals(dto.CondicaoAceita.Trim(), StringComparison.OrdinalIgnoreCase));

        if (condicao is null)
            return BadRequest("Condição inválida. Use: Novo, Usado ou Qualquer.");

        var categoriaExiste = await _context.Categorias.AnyAsync(c => c.Id == dto.CategoriaId);
        if (!categoriaExiste)
            return BadRequest("Categoria informada não existe.");

        pedido.Titulo = dto.Titulo.Trim();
        pedido.Descricao = dto.Descricao?.Trim();
        pedido.FotoUrl = dto.FotoUrl;
        pedido.PrecoMaximo = dto.PrecoMaximo;
        pedido.Cidade = dto.Cidade.Trim();
        pedido.Estado = dto.Estado.Trim().ToUpper();
        pedido.CondicaoAceita = condicao;
        pedido.CategoriaId = dto.CategoriaId;

        await _context.SaveChangesAsync();

        var novosVendedoresAlertados = await _matchingService.ProcessarNovoPedidoAsync(pedido);

        return Ok(new
        {
            pedido.Id,
            pedido.Titulo,
            pedido.Status,
            pedido.FotoUrl,
            VendedoresAlertados = novosVendedoresAlertados
        });
    }

    [Authorize]
    [HttpPatch("{id:int}")]
    public async Task<IActionResult> AtualizarStatus(int id, AtualizarStatusPedidoDto dto)
    {
        var usuarioId = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        var pedido = await _context.Pedidos.FindAsync(id);

        if (pedido is null) return NotFound("Pedido não encontrado.");
        if (pedido.CompradorId != usuarioId) return Forbid();

        var status = StatusValidos.FirstOrDefault(s => s.Equals(dto.Status?.Trim(), StringComparison.OrdinalIgnoreCase));
        if (status is null)
            return BadRequest("Status inválido. Use: Aberto, Concluido ou Cancelado.");

        pedido.Status = status;
        await _context.SaveChangesAsync();

        return Ok(new { pedido.Id, pedido.Status });
    }

    [Authorize]
    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Excluir(int id)
    {
        var usuarioId = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        var pedido = await _context.Pedidos.FindAsync(id);

        if (pedido is null) return NotFound("Pedido não encontrado.");
        if (pedido.CompradorId != usuarioId) return Forbid();

        // Desvincula notificações antigas para manter o histórico e evitar erro de FK no MySQL
        var notificacoesVinculadas = await _context.Notificacoes
            .Where(n => n.PedidoId == id)
            .ToListAsync();

        foreach (var notificacao in notificacoesVinculadas)
            notificacao.PedidoId = null;

        _context.Pedidos.Remove(pedido);
        await _context.SaveChangesAsync();

        return NoContent();
    }
}