using System.Threading.Channels;

namespace PedeAi.Api.Services;

public record AlertaExternoJob(
    string DestinatarioEmail,
    string DestinatarioNome,
    string Assunto,
    string Mensagem
);

public class NotificacaoQueue
{
    private readonly Channel<AlertaExternoJob> _channel = Channel.CreateUnbounded<AlertaExternoJob>();

    public ValueTask EnfileirarAsync(AlertaExternoJob job, CancellationToken cancellationToken = default)
        => _channel.Writer.WriteAsync(job, cancellationToken);

    public IAsyncEnumerable<AlertaExternoJob> LerTodosAsync(CancellationToken cancellationToken)
        => _channel.Reader.ReadAllAsync(cancellationToken);
}   