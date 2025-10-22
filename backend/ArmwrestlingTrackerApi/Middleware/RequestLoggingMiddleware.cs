using ArmwrestlingTrackerApi.Services;
using System.Diagnostics;
using System.Security.Claims;

namespace ArmwrestlingTrackerApi.Middleware;

public class RequestLoggingMiddleware
{
    private readonly RequestDelegate _next;
    private readonly IOpenSearchLogger _logger;

    public RequestLoggingMiddleware(RequestDelegate next, IOpenSearchLogger logger)
    {
        _next = next;
        _logger = logger;
    }

    public async Task InvokeAsync(HttpContext context)
    {
        var stopwatch = Stopwatch.StartNew();

        await _next(context);

        stopwatch.Stop();

        var userId = context.User?.FindFirst(ClaimTypes.NameIdentifier)?.Value;
        
        await _logger.LogRequestAsync(
            context.Request.Method,
            context.Request.Path,
            context.Response.StatusCode,
            stopwatch.ElapsedMilliseconds,
            userId
        );
    }
}
