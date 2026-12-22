using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace PedeAi.Api.Migrations
{
    /// <inheritdoc />
    public partial class AddNotificationReferences : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<int>(
                name: "AnuncioId",
                table: "Notificacoes",
                type: "int",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "PropostaAnuncioId",
                table: "Notificacoes",
                type: "int",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "Tipo",
                table: "Notificacoes",
                type: "longtext",
                nullable: false,
                defaultValue: "Geral")
                .Annotation("MySql:CharSet", "utf8mb4");

            migrationBuilder.CreateIndex(
                name: "IX_Notificacoes_AnuncioId",
                table: "Notificacoes",
                column: "AnuncioId");

            migrationBuilder.CreateIndex(
                name: "IX_Notificacoes_PropostaAnuncioId",
                table: "Notificacoes",
                column: "PropostaAnuncioId");

            migrationBuilder.AddForeignKey(
                name: "FK_Notificacoes_Anuncios_AnuncioId",
                table: "Notificacoes",
                column: "AnuncioId",
                principalTable: "Anuncios",
                principalColumn: "Id",
                onDelete: ReferentialAction.SetNull);

            migrationBuilder.AddForeignKey(
                name: "FK_Notificacoes_PropostasAnuncio_PropostaAnuncioId",
                table: "Notificacoes",
                column: "PropostaAnuncioId",
                principalTable: "PropostasAnuncio",
                principalColumn: "Id",
                onDelete: ReferentialAction.SetNull);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_Notificacoes_Anuncios_AnuncioId",
                table: "Notificacoes");

            migrationBuilder.DropForeignKey(
                name: "FK_Notificacoes_PropostasAnuncio_PropostaAnuncioId",
                table: "Notificacoes");

            migrationBuilder.DropIndex(
                name: "IX_Notificacoes_AnuncioId",
                table: "Notificacoes");

            migrationBuilder.DropIndex(
                name: "IX_Notificacoes_PropostaAnuncioId",
                table: "Notificacoes");

            migrationBuilder.DropColumn(
                name: "AnuncioId",
                table: "Notificacoes");

            migrationBuilder.DropColumn(
                name: "PropostaAnuncioId",
                table: "Notificacoes");

            migrationBuilder.DropColumn(
                name: "Tipo",
                table: "Notificacoes");
        }
    }
}
