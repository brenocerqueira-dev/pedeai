using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using PedeAi.Api.Data;
using PedeAi.Api.DTOs;
using PedeAi.Api.Models;
using PedeAi.Api.Services;
using System.Security.Cryptography;
using System.Text;

namespace PedeAi.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AuthController : ControllerBase
{
    private static readonly PasswordHasher<Usuario> PasswordHasher = new();
    private readonly AppDbContext _context;
    private readonly TokenService _tokenService;

    public AuthController(AppDbContext context, TokenService tokenService)
    {
        _context = context;
        _tokenService = tokenService;
    }

    [HttpPost("register")]
    public async Task<ActionResult<AuthResponseDto>> Register(RegisterDto dto)
    {
        var email = dto.Email.Trim().ToLowerInvariant();
        var emailExiste = await _context.Usuarios.AnyAsync(u => u.Email.ToUpper() == email.ToUpper());
        if (emailExiste)
            return BadRequest("Já existe um usuário cadastrado com este e-mail.");

        var usuario = new Usuario
        {
            Nome = dto.Nome.Trim(),
            Email = email,
            Telefone = string.IsNullOrWhiteSpace(dto.Telefone) ? null : dto.Telefone,
            Cidade = dto.Cidade.Trim(),
            Estado = dto.Estado.Trim().ToUpperInvariant()
        };
        usuario.Senha = PasswordHasher.HashPassword(usuario, dto.Senha);

        _context.Usuarios.Add(usuario);
        await _context.SaveChangesAsync();

        var token = _tokenService.GerarToken(usuario);
        return Ok(new AuthResponseDto(usuario.Id, usuario.Nome, usuario.Email, token, usuario.FotoUrl));
    }

    [HttpPost("login")]
    public async Task<ActionResult<AuthResponseDto>> Login(LoginDto dto)
    {
        var email = dto.Email.Trim().ToLowerInvariant();
        var usuario = await _context.Usuarios
            .FirstOrDefaultAsync(u => u.Email.ToUpper() == email.ToUpper());

        if (usuario is null)
            return Unauthorized("E-mail ou senha inválidos.");

        if (IsPasswordHash(usuario.Senha))
        {
            var verification = PasswordHasher.VerifyHashedPassword(usuario, usuario.Senha, dto.Senha);
            if (verification == PasswordVerificationResult.Failed)
                return Unauthorized("E-mail ou senha inválidos.");

            if (verification == PasswordVerificationResult.SuccessRehashNeeded)
            {
                usuario.Senha = PasswordHasher.HashPassword(usuario, dto.Senha);
                await _context.SaveChangesAsync();
            }
        }
        else
        {
            if (!CryptographicOperations.FixedTimeEquals(
                    Encoding.UTF8.GetBytes(usuario.Senha),
                    Encoding.UTF8.GetBytes(dto.Senha)))
                return Unauthorized("E-mail ou senha inválidos.");

            usuario.Senha = PasswordHasher.HashPassword(usuario, dto.Senha);
            await _context.SaveChangesAsync();
        }

        var token = _tokenService.GerarToken(usuario);
        return Ok(new AuthResponseDto(usuario.Id, usuario.Nome, usuario.Email, token, usuario.FotoUrl));
    }

    private static bool IsPasswordHash(string value)
    {
        try
        {
            var bytes = Convert.FromBase64String(value);
            return bytes.Length >= 49 && bytes[0] == 0x01;
        }
        catch (FormatException)
        {
            return false;
        }
    }
}