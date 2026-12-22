namespace PedeAi.Api.Services;

public class NotificacaoWorker : BackgroundService
{
    private readonly NotificacaoQueue _queue;
    private readonly ILogger<NotificacaoWorker> _logger;

    public NotificacaoWorker(NotificacaoQueue queue, ILogger<NotificacaoWorker> logger)
    {
        _queue = queue;
        _logger = logger;
    }

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        await foreach (var job in _queue.LerTodosAsync(stoppingToken))
        {
            try
            {
                // Simula o envio assíncrono (SMTP / e-mail) sem travar a requisição HTTP
                await Task.Delay(200, stoppingToken);

                _logger.LogInformation(
                    "[FILA DE ALERTAS] E-mail preparado para {Nome} <{Email}> | Assunto: {Assunto} | Mensagem: {Mensagem}",
                    job.DestinatarioNome,
                    job.DestinatarioEmail,
                    job.Assunto,
                    job.Mensagem);
            }
            catch (Exception ex) when (ex is not OperationCanceledException)
            {
                _logger.LogError(ex, "Falha ao processar alerta em segundo plano para {Email}", job.DestinatarioEmail);
            }
        }
    }
}