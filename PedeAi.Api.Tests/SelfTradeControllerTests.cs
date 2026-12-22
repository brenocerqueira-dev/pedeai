using System.Security.Claims;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using PedeAi.Api.Controllers;
using PedeAi.Api.Data;
using PedeAi.Api.DTOs;
using PedeAi.Api.Models;

namespace PedeAi.Api.Tests;

public class SelfTradeControllerTests
{
    [Fact]
    public async Task RejectsProposalForUsersOwnAdWithoutCreatingRecords()
    {
        await using var context = CreateContext();
        await SeedOwnerAndAd(context);
        var controller = new PropostasAnuncioController(context);
        SetAuthenticatedUser(controller, userId: 7);

        var result = await controller.Criar(31, new CriarPropostaAnuncioDto(100, "Minha proposta"));

        var badRequest = Assert.IsType<BadRequestObjectResult>(result);
        Assert.Equal("Você não pode enviar uma proposta para o seu próprio anúncio.", badRequest.Value);
        Assert.Empty(context.PropostasAnuncio);
        Assert.Empty(context.Notificacoes);
    }

    [Fact]
    public async Task RejectsOfferForUsersOwnRequestWithoutCreatingRecords()
    {
        await using var context = CreateContext();
        await SeedOwnerAndRequest(context);
        var controller = new OfertasController(context);
        SetAuthenticatedUser(controller, userId: 7);

        var result = await controller.CriarOferta(42, new CriarOfertaDto(100, "Minha oferta", null));

        var badRequest = Assert.IsType<BadRequestObjectResult>(result);
        Assert.Equal("Você não pode enviar uma oferta para o seu próprio pedido.", badRequest.Value);
        Assert.Empty(context.Ofertas);
        Assert.Empty(context.Notificacoes);
    }

    private static AppDbContext CreateContext()
    {
        var options = new DbContextOptionsBuilder<AppDbContext>()
            .UseInMemoryDatabase(Guid.NewGuid().ToString())
            .Options;
        return new AppDbContext(options);
    }

    private static async Task SeedOwnerAndAd(AppDbContext context)
    {
        var category = new Categoria { Id = 5, Nome = "Veículos" };
        var owner = NewOwner();
        context.AddRange(category, owner, new Anuncio
        {
            Id = 31,
            Titulo = "Fox 2009",
            Preco = 50000,
            Cidade = "Salvador",
            Estado = "BA",
            Status = "Vendido",
            CategoriaId = category.Id,
            VendedorId = owner.Id
        });
        await context.SaveChangesAsync();
    }

    private static async Task SeedOwnerAndRequest(AppDbContext context)
    {
        var category = new Categoria { Id = 5, Nome = "Veículos" };
        var owner = NewOwner();
        context.AddRange(category, owner, new Pedido
        {
            Id = 42,
            Titulo = "Fox 2009",
            PrecoMaximo = 59990,
            Cidade = "Salvador",
            Estado = "BA",
            Status = "Concluido",
            CategoriaId = category.Id,
            CompradorId = owner.Id
        });
        await context.SaveChangesAsync();
    }

    private static Usuario NewOwner() => new()
    {
        Id = 7,
        Nome = "Usuário",
        Email = "user@example.com",
        Senha = "hashed-password",
        Cidade = "Salvador",
        Estado = "BA"
    };

    private static void SetAuthenticatedUser(ControllerBase controller, int userId)
    {
        var identity = new ClaimsIdentity(
            [new Claim(ClaimTypes.NameIdentifier, userId.ToString())],
            authenticationType: "test");
        controller.ControllerContext = new ControllerContext
        {
            HttpContext = new DefaultHttpContext
            {
                User = new ClaimsPrincipal(identity)
            }
        };
    }
}
