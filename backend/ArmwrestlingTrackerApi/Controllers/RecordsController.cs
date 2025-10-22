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
public class RecordsController : ControllerBase
{
    private readonly AppDbContext _context;

    public RecordsController(AppDbContext context)
    {
        _context = context;
    }

    private async Task<User?> GetCurrentUserAsync()
    {
        var supabaseId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
        return await _context.Users.FirstOrDefaultAsync(u => u.SupabaseId == supabaseId);
    }

    [HttpGet]
    public async Task<ActionResult<IEnumerable<Record>>> GetRecords()
    {
        var user = await GetCurrentUserAsync();
        if (user == null) return Unauthorized();

        var records = await _context.Records
            .Where(r => r.UserId == user.Id)
            .OrderByDescending(r => r.Date)
            .ToListAsync();

        return Ok(records);
    }

    [HttpPost]
    public async Task<ActionResult<Record>> CreateRecord([FromBody] Record record)
    {
        var user = await GetCurrentUserAsync();
        if (user == null) return Unauthorized();

        record.Id = Guid.NewGuid();
        record.UserId = user.Id;
        record.CreatedAt = DateTime.UtcNow;
        record.UpdatedAt = DateTime.UtcNow;

        _context.Records.Add(record);
        await _context.SaveChangesAsync();

        return CreatedAtAction(nameof(GetRecords), new { id = record.Id }, record);
    }

    [HttpDelete("{id}")]
    public async Task<IActionResult> DeleteRecord(Guid id)
    {
        var user = await GetCurrentUserAsync();
        if (user == null) return Unauthorized();

        var record = await _context.Records
            .FirstOrDefaultAsync(r => r.Id == id && r.UserId == user.Id);

        if (record == null)
        {
            return NotFound();
        }

        _context.Records.Remove(record);
        await _context.SaveChangesAsync();

        return NoContent();
    }

    [HttpPost("sync")]
    public async Task<ActionResult> SyncRecords([FromBody] List<Record> records)
    {
        var user = await GetCurrentUserAsync();
        if (user == null) return Unauthorized();

        foreach (var record in records)
        {
            var existing = await _context.Records
                .FirstOrDefaultAsync(r => r.Id == record.Id && r.UserId == user.Id);

            if (existing == null)
            {
                record.UserId = user.Id;
                record.CreatedAt = DateTime.UtcNow;
                record.UpdatedAt = DateTime.UtcNow;
                _context.Records.Add(record);
            }
        }

        await _context.SaveChangesAsync();

        return Ok(new { success = true, message = "Records synced successfully" });
    }
}
