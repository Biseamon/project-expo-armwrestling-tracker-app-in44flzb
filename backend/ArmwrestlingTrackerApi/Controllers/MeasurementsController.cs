using ArmwrestlingTrackerApi.Data;
using ArmwrestlingTrackerApi.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;

namespace ArmwrestlingTrackerApi.Controllers;

[Authorize]
[ApiController]
[Route("api/[controller]")]
public class MeasurementsController : ControllerBase
{
    private readonly AppDbContext _context;

    public MeasurementsController(AppDbContext context)
    {
        _context = context;
    }

    private async Task<User?> GetCurrentUserAsync()
    {
        var supabaseId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
        return await _context.Users.FirstOrDefaultAsync(u => u.SupabaseId == supabaseId);
    }

    [HttpGet]
    public async Task<ActionResult<IEnumerable<Measurement>>> GetMeasurements()
    {
        var user = await GetCurrentUserAsync();
        if (user == null) return Unauthorized();

        var measurements = await _context.Measurements
            .Where(m => m.UserId == user.Id)
            .OrderByDescending(m => m.MeasuredAt)
            .ToListAsync();

        return Ok(measurements);
    }

    [HttpGet("{id}")]
    public async Task<ActionResult<Measurement>> GetMeasurement(Guid id)
    {
        var user = await GetCurrentUserAsync();
        if (user == null) return Unauthorized();

        var measurement = await _context.Measurements
            .FirstOrDefaultAsync(m => m.Id == id && m.UserId == user.Id);

        if (measurement == null)
        {
            return NotFound();
        }

        return Ok(measurement);
    }

    [HttpPost]
    public async Task<ActionResult<Measurement>> CreateMeasurement([FromBody] Measurement measurement)
    {
        var user = await GetCurrentUserAsync();
        if (user == null) return Unauthorized();

        measurement.Id = Guid.NewGuid();
        measurement.UserId = user.Id;
        measurement.CreatedAt = DateTime.UtcNow;
        measurement.UpdatedAt = DateTime.UtcNow;

        _context.Measurements.Add(measurement);
        await _context.SaveChangesAsync();

        return CreatedAtAction(nameof(GetMeasurement), new { id = measurement.Id }, measurement);
    }

    [HttpDelete("{id}")]
    public async Task<IActionResult> DeleteMeasurement(Guid id)
    {
        var user = await GetCurrentUserAsync();
        if (user == null) return Unauthorized();

        var measurement = await _context.Measurements
            .FirstOrDefaultAsync(m => m.Id == id && m.UserId == user.Id);

        if (measurement == null)
        {
            return NotFound();
        }

        _context.Measurements.Remove(measurement);
        await _context.SaveChangesAsync();

        return NoContent();
    }

    [HttpPost("sync")]
    public async Task<ActionResult> SyncMeasurements([FromBody] List<Measurement> measurements)
    {
        var user = await GetCurrentUserAsync();
        if (user == null) return Unauthorized();

        foreach (var measurement in measurements)
        {
            var existing = await _context.Measurements
                .FirstOrDefaultAsync(m => m.Id == measurement.Id && m.UserId == user.Id);

            if (existing == null)
            {
                measurement.UserId = user.Id;
                measurement.CreatedAt = DateTime.UtcNow;
                measurement.UpdatedAt = DateTime.UtcNow;
                _context.Measurements.Add(measurement);
            }
        }

        await _context.SaveChangesAsync();

        return Ok(new { success = true, message = "Measurements synced successfully" });
    }
}
