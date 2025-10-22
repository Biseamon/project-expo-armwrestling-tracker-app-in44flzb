namespace ArmwrestlingTrackerApi.Services;

public interface IApiKeyValidationService
{
    Task<bool> ValidateApiKeyAsync(string? apiKey);
}

public class ApiKeyValidationService : IApiKeyValidationService
{
    private readonly IConfiguration _configuration;

    public ApiKeyValidationService(IConfiguration configuration)
    {
        _configuration = configuration;
    }

    public Task<bool> ValidateApiKeyAsync(string? apiKey)
    {
        if (string.IsNullOrWhiteSpace(apiKey))
        {
            return Task.FromResult(false);
        }

        var validKeys = _configuration.GetSection("ApiKeys:ValidKeys").Get<string[]>() ?? Array.Empty<string>();
        return Task.FromResult(validKeys.Contains(apiKey));
    }
}
