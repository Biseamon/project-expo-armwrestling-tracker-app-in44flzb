using ArmwrestlingTrackerApi.Services;
using System.Net;
using System.Security.Claims;
using System.Text.Json;

namespace ArmwrestlingTrackerApi.Middleware;

public class ErrorHandlingMiddleware
{
    private readonly RequestDelegate _next;
    private readonly ILogger<ErrorHandlingMiddleware> _logger;
    private readonly IOpenSearchLogger _openSearchLogger;

    public ErrorHandlingMiddleware(
        RequestDelegate next,
        ILogger<ErrorHandlingMiddleware> logger,
        IOpenSearchLogger openSearchLogger)
    {
        _next = next;
        _logger = logger;
        _openSearchLogger = openSearchLogger;
    }

    public async Task InvokeAsync(HttpContext context)
    {
        try
        {
            await _next(context);
        }
        catch (Exception ex)
        {
            await HandleExceptionAsync(context, ex);
        }
    }

    private async Task HandleExceptionAsync(HttpContext context, Exception exception)
    {
        var userId = context.User?.FindFirst(ClaimTypes.NameIdentifier)?.Value;
        
        _logger.LogError(exception, "An unhandled exception occurred");
        
        await _openSearchLogger.LogErrorAsync(
            exception.Message,
            exception.StackTrace,
            userId
        );

        context.Response.ContentType = "application/json";
        context.Response.StatusCode = (int)HttpStatusCode.InternalServerError;

        var response = new
        {
            error = "An error occurred while processing your request",
            message = exception.Message,
            statusCode = context.Response.StatusCode
        };

        var jsonResponse = JsonSerializer.Serialize(response);
        await context.Response.WriteAsync(jsonResponse);
    }
}
