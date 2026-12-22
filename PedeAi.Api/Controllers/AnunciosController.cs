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
public class AnunciosController : ControllerBase
{
    private static readonly string[] CondicoesValidas = { "Novo", "Usado" };
    private static readonly string[] StatusValidos = { "Ativo", "Vendido", "Pausado" };

    private readonly AppDbContext _context;
    private readonly MatchingService _matchingService;

    public AnunciosController(AppDbContext context, MatchingService matchingService)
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
        var query = _context.Anuncios
            .Where(a => a.Status == "Ativo")
            .AsQueryable();

        if (categoriaId.HasValue)
            query = query.Where(a => a.CategoriaId == categoriaId.Value);

        if (!string.IsNullOrWhiteSpace(estado))
            query = query.Where(a => a.Estado == estado.Trim().ToUpper());

        if (!string.IsNullOrWhiteSpace(cidade))
            query = query.Where(a => a.Cidade.ToLower().Contains(cidade.Trim().ToLower()));

        if (!string.IsNullOrWhiteSpace(busca))
            query = query.Where(a => a.Titulo.ToLower().Contains(busca.Trim().ToLower()));

        var anuncios = await query
            .OrderByDescending(a => a.CriadoEm)
            .Select(a => new
            {
                a.Id,
                a.Titulo,
                a.Descricao,
                a.FotoUrl,
                a.Preco,
                a.Cidade,
                a.Estado,
                a.Condicao,
                a.Status,
                a.CriadoEm,
                a.CategoriaId,
                Categoria = a.Categoria.Nome,
                a.VendedorId,
                Vendedor = a.Vendedor.Nome
            })
            .ToListAsync();

        return Ok(anuncios);
    }

    [Authorize]
    [HttpGet("meus")]
    public async Task<IActionResult> MeusAnuncios()
    {
        var usuarioId = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

        var anuncios = await _context.Anuncios
            .Where(a => a.VendedorId == usuarioId)
            .OrderByDescending(a => a.CriadoEm)
            .Select(a => new
            {
                a.Id,
                a.Titulo,
                a.Descricao,
                a.FotoUrl,
                a.Preco,
                a.Cidade,
                a.Estado,
                a.Condicao,
                a.Status,
                a.CriadoEm,
                a.CategoriaId,
                Categoria = a.Categoria.Nome
            })
            .ToListAsync();

        return Ok(anuncios);
    }

    [HttpGet("{id:int}")]
    public async Task<IActionResult> ObterPorId(int id)
    {
        var anuncio = await _context.Anuncios
            .Where(a => a.Id == id)
            .Select(a => new
            {
                a.Id,
                a.Titulo,
                a.Descricao,
                a.FotoUrl,
                a.Preco,
                a.Cidade,
                a.Estado,
                a.Condicao,
                a.Status,
                a.CriadoEm,
                a.CategoriaId,
                Categoria = a.Categoria.Nome,
                a.VendedorId,
                Vendedor = a.Vendedor.Nome
            })
            .FirstOrDefaultAsync();

        if (anuncio is null)
            return NotFound("Anúncio não encontrado.");

        return Ok(anuncio);
    }

    [Authorize]
    [HttpPost]
    public async Task<IActionResult> Criar(CriarAnuncioDto dto)
    {
        if (string.IsNullOrWhiteSpace(dto.Titulo))
            return BadRequest("O título do anúncio é obrigatório.");

        if (dto.Preco <= 0)
            return BadRequest("O preço deve ser maior que zero.");

        if (string.IsNullOrWhiteSpace(dto.Cidade) || string.IsNullOrWhiteSpace(dto.Estado) || dto.Estado.Trim().Length != 2)
            return BadRequest("Informe a cidade e a sigla do estado (2 letras, ex.: BA).");

        var condicao = string.IsNullOrWhiteSpace(dto.Condicao)
            ? "Usado"
            : CondicoesValidas.FirstOrDefault(c => c.Equals(dto.Condicao.Trim(), StringComparison.OrdinalIgnoreCase));

        if (condicao is null)
            return BadRequest("Condição inválida. Use: Novo ou Usado.");

        var categoriaExiste = await _context.Categorias.AnyAsync(c => c.Id == dto.CategoriaId);
        if (!categoriaExiste)
            return BadRequest("Categoria informada não existe.");

        var usuarioId = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

        var anuncio = new Anuncio
        {
            Titulo = dto.Titulo.Trim(),
            Descricao = dto.Descricao?.Trim(),
            FotoUrl = dto.FotoUrl,
            Preco = dto.Preco,
            Cidade = dto.Cidade.Trim(),
            Estado = dto.Estado.Trim().ToUpper(),
            Condicao = condicao,
            CategoriaId = dto.CategoriaId,
            VendedorId = usuarioId
        };

        _context.Anuncios.Add(anuncio);
        await _context.SaveChangesAsync();

        var compradoresAlertados = await _matchingService.ProcessarNovoAnuncioAsync(anuncio);

        return CreatedAtAction(nameof(ObterPorId), new { id = anuncio.Id }, new
        {
            anuncio.Id,
            anuncio.Titulo,
            anuncio.Status,
            anuncio.FotoUrl,
            CompradoresAlertados = compradoresAlertados
        });
    }

    [Authorize]
    [HttpPut("{id:int}")]
    public async Task<IActionResult> Atualizar(int id, AtualizarAnuncioDto dto)
    {
        var usuarioId = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        var anuncio = await _context.Anuncios.FindAsync(id);

        if (anuncio is null) return NotFound("Anúncio não encontrado.");
        if (anuncio.VendedorId != usuarioId) return Forbid();

        if (string.IsNullOrWhiteSpace(dto.Titulo))
            return BadRequest("O título do anúncio é obrigatório.");

        if (dto.Preco <= 0)
            return BadRequest("O preço deve ser maior que zero.");

        if (string.IsNullOrWhiteSpace(dto.Cidade) || string.IsNullOrWhiteSpace(dto.Estado) || dto.Estado.Trim().Length != 2)
            return BadRequest("Informe a cidade e a sigla do estado (2 letras, ex.: BA).");

        var condicao = string.IsNullOrWhiteSpace(dto.Condicao)
            ? "Usado"
            : CondicoesValidas.FirstOrDefault(c => c.Equals(dto.Condicao.Trim(), StringComparison.OrdinalIgnoreCase));

        if (condicao is null)
            return BadRequest("Condição inválida. Use: Novo ou Usado.");

        var categoriaExiste = await _context.Categorias.AnyAsync(c => c.Id == dto.CategoriaId);
        if (!categoriaExiste)
            return BadRequest("Categoria informada não existe.");

        anuncio.Titulo = dto.Titulo.Trim();
        anuncio.Descricao = dto.Descricao?.Trim();
        anuncio.FotoUrl = dto.FotoUrl;
        anuncio.Preco = dto.Preco;
        anuncio.Cidade = dto.Cidade.Trim();
        anuncio.Estado = dto.Estado.Trim().ToUpper();
        anuncio.Condicao = condicao;
        anuncio.CategoriaId = dto.CategoriaId;

        await _context.SaveChangesAsync();
        var compradoresAlertados = await _matchingService.ProcessarNovoAnuncioAsync(anuncio);

        return Ok(new
        {
            anuncio.Id,
            anuncio.Titulo,
            anuncio.Status,
            anuncio.FotoUrl,
            CompradoresAlertados = compradoresAlertados
        });
    }

    [Authorize]
    [HttpPatch("{id:int}")]
    public async Task<IActionResult> AtualizarStatus(int id, AtualizarStatusAnuncioDto dto)
    {
        var usuarioId = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        var anuncio = await _context.Anuncios.FindAsync(id);

        if (anuncio is null) return NotFound("Anúncio não encontrado.");
        if (anuncio.VendedorId != usuarioId) return Forbid();

        var status = StatusValidos.FirstOrDefault(s => s.Equals(dto.Status?.Trim(), StringComparison.OrdinalIgnoreCase));
        if (status is null)
            return BadRequest("Status inválido. Use: Ativo, Vendido ou Pausado.");

        anuncio.Status = status;
        await _context.SaveChangesAsync();

        return Ok(new { anuncio.Id, anuncio.Status });
    }

    [Authorize]
    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Excluir(int id)
    {
        var usuarioId = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        var anuncio = await _context.Anuncios.FindAsync(id);

        if (anuncio is null) return NotFound("Anúncio não encontrado.");
        if (anuncio.VendedorId != usuarioId) return Forbid();

        var notificacoesVinculadas = await _context.Notificacoes
            .Where(n => n.AnuncioId == id)
            .ToListAsync();
        foreach (var notificacao in notificacoesVinculadas)
            notificacao.AnuncioId = null;

        _context.Anuncios.Remove(anuncio);
        await _context.SaveChangesAsync();

        return NoContent();
    }
}