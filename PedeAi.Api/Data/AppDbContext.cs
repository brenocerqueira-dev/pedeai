using Microsoft.EntityFrameworkCore;
using PedeAi.Api.Models;

namespace PedeAi.Api.Data;

public class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options) { }

    public DbSet<Usuario> Usuarios => Set<Usuario>();
    public DbSet<Categoria> Categorias => Set<Categoria>();
    public DbSet<Pedido> Pedidos => Set<Pedido>();
    public DbSet<Anuncio> Anuncios => Set<Anuncio>();
    public DbSet<Oferta> Ofertas => Set<Oferta>();
    public DbSet<Notificacao> Notificacoes => Set<Notificacao>();
    public DbSet<PropostaAnuncio> PropostasAnuncio => Set<PropostaAnuncio>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        modelBuilder.Entity<Usuario>()
            .HasIndex(u => u.Email)
            .IsUnique();

        modelBuilder.Entity<Pedido>()
            .Property(p => p.PrecoMaximo)
            .HasPrecision(10, 2);

        modelBuilder.Entity<Anuncio>()
            .Property(a => a.Preco)
            .HasPrecision(10, 2);

        modelBuilder.Entity<Oferta>()
            .Property(o => o.Preco)
            .HasPrecision(10, 2);

        modelBuilder.Entity<PropostaAnuncio>()
            .Property(p => p.Preco)
            .HasPrecision(10, 2);

        modelBuilder.Entity<PropostaAnuncio>()
            .HasOne(p => p.Anuncio)
            .WithMany(a => a.Propostas)
            .HasForeignKey(p => p.AnuncioId)
            .OnDelete(DeleteBehavior.Cascade);

        modelBuilder.Entity<PropostaAnuncio>()
            .HasOne(p => p.Comprador)
            .WithMany(u => u.PropostasAnuncio)
            .HasForeignKey(p => p.CompradorId)
            .OnDelete(DeleteBehavior.Restrict);

        modelBuilder.Entity<Notificacao>()
            .Property(n => n.Tipo)
            .HasDefaultValue(Notificacao.Geral);

        modelBuilder.Entity<Notificacao>()
            .HasOne(n => n.Anuncio)
            .WithMany()
            .HasForeignKey(n => n.AnuncioId)
            .OnDelete(DeleteBehavior.SetNull);

        modelBuilder.Entity<Notificacao>()
            .HasOne(n => n.PropostaAnuncio)
            .WithMany()
            .HasForeignKey(n => n.PropostaAnuncioId)
            .OnDelete(DeleteBehavior.SetNull);

        modelBuilder.Entity<Oferta>()
            .HasOne(o => o.Vendedor)
            .WithMany(u => u.Ofertas)
            .HasForeignKey(o => o.VendedorId)
            .OnDelete(DeleteBehavior.Restrict);

        modelBuilder.Entity<Oferta>()
            .HasOne(o => o.Anuncio)
            .WithMany()
            .HasForeignKey(o => o.AnuncioId)
            .OnDelete(DeleteBehavior.SetNull);

        // Categorias iniciais (seed)
        modelBuilder.Entity<Categoria>().HasData(
            new Categoria { Id = 1, Nome = "Celulares e Telefonia" },
            new Categoria { Id = 2, Nome = "Informática e Games" },
            new Categoria { Id = 3, Nome = "Eletrodomésticos" },
            new Categoria { Id = 4, Nome = "Móveis e Decoração" },
            new Categoria { Id = 5, Nome = "Veículos e Peças" },
            new Categoria { Id = 6, Nome = "Instrumentos Musicais" },
            new Categoria { Id = 7, Nome = "Outros" }
        );
    }
}