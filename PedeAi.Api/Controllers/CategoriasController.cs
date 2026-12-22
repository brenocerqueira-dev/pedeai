using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using PedeAi.Api.Data;

namespace PedeAi.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class CategoriasController : ControllerBase
{
    private readonly AppDbContext _context;

    public CategoriasController(AppDbContext context) => _context = context;

    [HttpGet]
    public async Task<IActionResult> Listar()
    {
        var categorias = await _context.Categorias
            .Select(c => new { c.Id, c.Nome })
            .ToListAsync();

        return Ok(categorias);
    }
}