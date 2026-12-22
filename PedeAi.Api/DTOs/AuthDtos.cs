using System.ComponentModel.DataAnnotations;

namespace PedeAi.Api.DTOs;

public record RegisterDto(
    [param: Required]
    [param: RegularExpression(@"^\p{L}{2,}(?: \p{L}{2,})+$", ErrorMessage = "Informe nome e sobrenome usando apenas letras e espaços simples.")]
    string Nome,
    [param: Required]
    [param: EmailAddress]
    [param: RegularExpression(@"^(?!.*\.\.)[A-Za-z0-9!#$%&'*+/=?^_`{|}~-]+(?:\.[A-Za-z0-9!#$%&'*+/=?^_`{|}~-]+)*@(?:[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?\.)+[A-Za-z]{2,63}$", ErrorMessage = "Informe um e-mail válido com domínio e extensão.")]
    string Email,
    [param: Required]
    [param: MinLength(8, ErrorMessage = "A senha deve ter pelo menos 8 caracteres.")]
    string Senha,
    [param: BrazilianPhone]
    string? Telefone,
    [param: Required]
    string Cidade,
    [param: Required]
    [param: RegularExpression(@"^[A-Za-z]{2}$", ErrorMessage = "Informe a sigla do estado com 2 letras.")]
    string Estado
);

public record LoginDto(
    [param: Required]
    [param: EmailAddress]
    [param: RegularExpression(@"^(?!.*\.\.)[A-Za-z0-9!#$%&'*+/=?^_`{|}~-]+(?:\.[A-Za-z0-9!#$%&'*+/=?^_`{|}~-]+)*@(?:[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?\.)+[A-Za-z]{2,63}$", ErrorMessage = "Informe um e-mail válido com domínio e extensão.")]
    string Email,
    [param: Required]
    string Senha
);

public record AuthResponseDto(
    int UsuarioId,
    string Nome,
    string Email,
    string Token,
    string? FotoUrl = null
);

public record AtualizarUsuarioDto(
    [param: Required]
    [param: RegularExpression(@"^\p{L}{2,}(?: \p{L}{2,})+$", ErrorMessage = "Informe nome e sobrenome usando apenas letras e espaços simples.")]
    string Nome,
    [param: BrazilianPhone]
    string? Telefone,
    [param: Required]
    string Cidade,
    [param: Required]
    [param: RegularExpression(@"^[A-Za-z]{2}$", ErrorMessage = "Informe a sigla do estado com 2 letras.")]
    string Estado,
    string? FotoUrl
);