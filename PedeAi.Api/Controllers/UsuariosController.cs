using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using PedeAi.Api.Data;
using PedeAi.Api.DTOs;

namespace PedeAi.Api.Controllers;

[Authorize]
[ApiController]
[Route("api/[controller]")]
public class UsuariosController : ControllerBase
{
    private readonly AppDbContext _context;

    public UsuariosController(AppDbContext context) => _context = context;

    [HttpGet("me")]
    public async Task<IActionResult> ObterPerfil()
    {
        var usuarioId = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        var usuario = await _context.Usuarios
            .Where(u => u.Id == usuarioId)
            .Select(u => new
            {
                Id = u.Id,
                u.Nome,
                u.Email,
                u.Telefone,
                u.Cidade,
                u.Estado,
                u.FotoUrl
            })
            .FirstOrDefaultAsync();

        return usuario is null ? NotFound() : Ok(usuario);
    }

    [HttpPut("me")]
    public async Task<IActionResult> AtualizarPerfil(AtualizarUsuarioDto dto)
    {
        if (string.IsNullOrWhiteSpace(dto.Nome))
            return BadRequest("O nome é obrigatório.");
        var estado = dto.Estado?.Trim();
        if (string.IsNullOrWhiteSpace(dto.Cidade) || string.IsNullOrWhiteSpace(estado)
            || estado.Length != 2 || !estado.All(char.IsAsciiLetter))
            return BadRequest("Informe a cidade e a sigla do estado com 2 letras.");

        var usuarioId = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        var usuario = await _context.Usuarios.FindAsync(usuarioId);
        if (usuario is null)
            return NotFound();

        usuario.Nome = dto.Nome.Trim();
        usuario.Telefone = string.IsNullOrWhiteSpace(dto.Telefone) ? null : dto.Telefone;
        usuario.Cidade = dto.Cidade.Trim();
        usuario.Estado = estado.ToUpperInvariant();
        usuario.FotoUrl = dto.FotoUrl;
        await _context.SaveChangesAsync();

        return Ok(new
        {
            Id = usuario.Id,
            usuario.Nome,
            usuario.Email,
            usuario.Telefone,
            usuario.Cidade,
            usuario.Estado,
            usuario.FotoUrl
        });
    }
}
