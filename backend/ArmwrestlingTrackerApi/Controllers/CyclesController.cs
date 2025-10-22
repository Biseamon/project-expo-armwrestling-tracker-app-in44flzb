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
public class CyclesController : ControllerBase
{
    private readonly AppDbContext _context;

    public CyclesController(AppDbContext context)
    {
        _context = context;
    }

    private async Task<User?> GetCurrentUserAsync()
    {
        var supabaseId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
        return await _context.Users.FirstOrDefaultAsync(u => u.SupabaseId == supabaseId);
    }

    [HttpGet]
    public async Task<ActionResult<IEnumerable<Cycle>>> GetCycles()
    {
        var user = await GetCurrentUserAsync();
        if (user == null) return Unauthorized();

        var cycles = await _context.Cycles
            .Where(c => c.UserId == user.Id)
            .OrderByDescending(c => c.StartDate)
            .ToListAsync();

        return Ok(cycles);
    }

    [HttpGet("{id}")]
    public async Task<ActionResult<Cycle>> GetCycle(Guid id)
    {
        var user = await GetCurrentUserAsync();
        if (user == null) return Unauthorized();

        var cycle = await _context.Cycles
            .FirstOrDefaultAsync(c => c.Id == id && c.UserId == user.Id);

        if (cycle == null)
        {
            return NotFound();
        }

        return Ok(cycle);
    }

    [HttpPost]
    public async Task<ActionResult<Cycle>> CreateCycle([FromBody] Cycle cycle)
    {
        var user = await GetCurrentUserAsync();
        if (user == null) return Unauthorized();

        cycle.Id = Guid.NewGuid();
        cycle.UserId = user.Id;
        cycle.CreatedAt = DateTime.UtcNow;
        cycle.UpdatedAt = DateTime.UtcNow;

        _context.Cycles.Add(cycle);
        await _context.SaveChangesAsync();

        return CreatedAtAction(nameof(GetCycle), new { id = cycle.Id }, cycle);
    }

    [HttpPut("{id}")]
    public async Task<IActionResult> UpdateCycle(Guid id, [FromBody] Cycle cycle)
    {
        var user = await GetCurrentUserAsync();
        if (user == null) return Unauthorized();

        var existingCycle = await _context.Cycles
            .FirstOrDefaultAsync(c => c.Id == id && c.UserId == user.Id);

        if (existingCycle == null)
        {
            return NotFound();
        }

        existingCycle.Name = cycle.Name;
        existingCycle.StartDate = cycle.StartDate;
        existingCycle.EndDate = cycle.EndDate;
        existingCycle.Goals = cycle.Goals;
        existingCycle.UpdatedAt = DateTime.UtcNow;

        await _context.SaveChangesAsync();

        return NoContent();
    }

    [HttpDelete("{id}")]
    public async Task<IActionResult> DeleteCycle(Guid id)
    {
        var user = await GetCurrentUserAsync();
        if (user == null) return Unauthorized();

        var cycle = await _context.Cycles
            .FirstOrDefaultAsync(c => c.Id == id && c.UserId == user.Id);

        if (cycle == null)
        {
            return NotFound();
        }

        _context.Cycles.Remove(cycle);
        await _context.SaveChangesAsync();

        return NoContent();
    }

    [HttpPost("sync")]
    public async Task<ActionResult> SyncCycles([FromBody] List<Cycle> cycles)
    {
        var user = await GetCurrentUserAsync();
        if (user == null) return Unauthorized();

        foreach (var cycle in cycles)
        {
            var existing = await _context.Cycles
                .FirstOrDefaultAsync(c => c.Id == cycle.Id && c.UserId == user.Id);

            if (existing == null)
            {
                cycle.UserId = user.Id;
                cycle.CreatedAt = DateTime.UtcNow;
                cycle.UpdatedAt = DateTime.UtcNow;
                _context.Cycles.Add(cycle);
            }
            else
            {
                existing.Name = cycle.Name;
                existing.StartDate = cycle.StartDate;
                existing.EndDate = cycle.EndDate;
                existing.Goals = cycle.Goals;
                existing.UpdatedAt = DateTime.UtcNow;
            }
        }

        await _context.SaveChangesAsync();

        return Ok(new { success = true, message = "Cycles synced successfully" });
    }
}
