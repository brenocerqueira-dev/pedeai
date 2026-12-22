using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace PedeAi.Api.Controllers;

[Authorize]
[ApiController]
[Route("api/[controller]")]
public class UploadsController : ControllerBase
{
    private static readonly HashSet<string> ExtensoesPermitidas = new(StringComparer.OrdinalIgnoreCase)
    {
        ".jpg", ".jpeg", ".png", ".webp"
    };

    private const long TamanhoMaximo = 5 * 1024 * 1024;
    private readonly IWebHostEnvironment _environment;

    public UploadsController(IWebHostEnvironment environment) => _environment = environment;

    [HttpPost]
    [RequestSizeLimit(TamanhoMaximo + 64 * 1024)]
    public async Task<IActionResult> Enviar([FromForm] IFormFile? file, CancellationToken cancellationToken)
    {
        if (file is null || file.Length == 0)
            return BadRequest("Selecione uma imagem.");
        if (file.Length > TamanhoMaximo)
            return BadRequest("A imagem deve ter no máximo 5 MB.");

        var extensao = Path.GetExtension(file.FileName);
        if (!ExtensoesPermitidas.Contains(extensao))
            return BadRequest("Use uma imagem JPG, JPEG, PNG ou WEBP.");

        var nome = $"{Guid.NewGuid():N}{extensao.ToLowerInvariant()}";
        var pasta = Path.Combine(_environment.WebRootPath ?? Path.Combine(_environment.ContentRootPath, "wwwroot"), "uploads");
        Directory.CreateDirectory(pasta);

        await using (var stream = System.IO.File.Create(Path.Combine(pasta, nome)))
            await file.CopyToAsync(stream, cancellationToken);

        var url = $"{Request.Scheme}://{Request.Host}/uploads/{nome}";
        return Ok(new { url });
    }
}
