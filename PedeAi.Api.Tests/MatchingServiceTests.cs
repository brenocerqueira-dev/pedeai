using Microsoft.EntityFrameworkCore;
using PedeAi.Api.Data;
using PedeAi.Api.Models;
using PedeAi.Api.Services;

namespace PedeAi.Api.Tests;

public class MatchingServiceTests
{
    [Fact]
    public async Task NotifiesVendorForFox2009RequestWithGenericTitleSuffix()
    {
        await using var context = CreateContext();
        var category = new Categoria { Id = 5, Nome = "Veículos" };
        var buyer = NewUser(7, "buyer@example.com");
        var seller = NewUser(8, "seller@example.com");
        var request = new Pedido
        {
            Id = 42,
            Titulo = "Fox 2009 Completo",
            PrecoMaximo = 59990,
            Cidade = "São Paulo",
            Estado = "SP",
            CondicaoAceita = "Qualquer",
            Status = "Aberto",
            CategoriaId = category.Id,
            CompradorId = buyer.Id
        };
        var ad = new Anuncio
        {
            Id = 31,
            Titulo = "Fox 2009",
            Preco = 59990,
            Cidade = "Sao Paulo",
            Estado = "sp",
            Condicao = "Usado",
            Status = "Ativo",
            CategoriaId = category.Id,
            VendedorId = seller.Id
        };

        context.AddRange(category, buyer, seller, request, ad);
        await context.SaveChangesAsync();

        var service = new MatchingService(context, new NotificacaoQueue());
        var notifiedVendors = await service.ProcessarNovoPedidoAsync(request);

        Assert.Equal(1, notifiedVendors);
        Assert.Contains(await context.Notificacoes.ToListAsync(), notification =>
            notification.UsuarioId == seller.Id
            && notification.PedidoId == request.Id
            && notification.Tipo == Notificacao.PedidoCompativel);
    }

    private static AppDbContext CreateContext()
    {
        var options = new DbContextOptionsBuilder<AppDbContext>()
            .UseInMemoryDatabase(Guid.NewGuid().ToString())
            .Options;
        return new AppDbContext(options);
    }

    private static Usuario NewUser(int id, string email) => new()
    {
        Id = id,
        Nome = $"Usuário {id}",
        Email = email,
        Senha = "hashed-password",
        Cidade = "São Paulo",
        Estado = "SP"
    };
}
