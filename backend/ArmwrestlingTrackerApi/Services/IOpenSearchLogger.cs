using Nest;

namespace ArmwrestlingTrackerApi.Services;

public interface IOpenSearchLogger
{
    Task LogRequestAsync(string method, string path, int statusCode, long durationMs, string? userId = null);
    Task LogErrorAsync(string message, string? stackTrace, string? userId = null);
}

public class OpenSearchLogger : IOpenSearchLogger
{
    private readonly IElasticClient? _elasticClient;
    private readonly bool _enabled;
    private readonly string _indexPrefix;

    public OpenSearchLogger(IConfiguration configuration)
    {
        _enabled = configuration.GetValue<bool>("OpenSearch:Enabled");
        _indexPrefix = configuration["OpenSearch:IndexPrefix"] ?? "armwrestling-tracker";

        if (_enabled)
        {
            var url = configuration["OpenSearch:Url"] ?? "http://localhost:9200";
            var settings = new ConnectionSettings(new Uri(url))
                .DefaultIndex($"{_indexPrefix}-logs");
            
            _elasticClient = new ElasticClient(settings);
        }
    }

    public async Task LogRequestAsync(string method, string path, int statusCode, long durationMs, string? userId = null)
    {
        if (!_enabled || _elasticClient == null) return;

        try
        {
            var logEntry = new
            {
                Timestamp = DateTime.UtcNow,
                Type = "request",
                Method = method,
                Path = path,
                StatusCode = statusCode,
                DurationMs = durationMs,
                UserId = userId
            };

            await _elasticClient.IndexAsync(logEntry, idx => idx.Index($"{_indexPrefix}-requests-{DateTime.UtcNow:yyyy-MM}"));
        }
        catch
        {
            // Suppress logging errors to not break main flow
        }
    }

    public async Task LogErrorAsync(string message, string? stackTrace, string? userId = null)
    {
        if (!_enabled || _elasticClient == null) return;

        try
        {
            var errorEntry = new
            {
                Timestamp = DateTime.UtcNow,
                Type = "error",
                Message = message,
                StackTrace = stackTrace,
                UserId = userId
            };

            await _elasticClient.IndexAsync(errorEntry, idx => idx.Index($"{_indexPrefix}-errors-{DateTime.UtcNow:yyyy-MM}"));
        }
        catch
        {
            // Suppress logging errors to not break main flow
        }
    }
}
