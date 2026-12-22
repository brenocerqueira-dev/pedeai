using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using PedeAi.Api.Data;

namespace PedeAi.Api.Controllers;

[Authorize]
[ApiController]
[Route("api/[controller]")]
public class NotificacoesController : ControllerBase
{
    private readonly AppDbContext _context;

    public NotificacoesController(AppDbContext context) => _context = context;

    [HttpGet]
    public async Task<IActionResult> MinhasNotificacoes()
    {
        var usuarioId = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

        var notificacoes = await _context.Notificacoes
            .Where(n => n.UsuarioId == usuarioId)
            .OrderByDescending(n => n.EnviadaEm)
            .ThenByDescending(n => n.Id)
            .Select(n => new
            {
                n.Id,
                n.Mensagem,
                n.Canal,
                n.Lida,
                n.EnviadaEm,
                n.Tipo,
                n.PedidoId,
                n.AnuncioId,
                n.PropostaAnuncioId
            })
            .ToListAsync();

        return Ok(notificacoes);
    }

    [HttpPatch("{id}/lida")]
    public async Task<IActionResult> MarcarComoLida(int id)
    {
        var usuarioId = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        var notificacao = await _context.Notificacoes
            .FirstOrDefaultAsync(n => n.Id == id && n.UsuarioId == usuarioId);

        if (notificacao is null) return NotFound();

        notificacao.Lida = true;
        await _context.SaveChangesAsync();
        return NoContent();
    }
}