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
public class StrengthTestsController : ControllerBase
{
    private readonly AppDbContext _context;

    public StrengthTestsController(AppDbContext context)
    {
        _context = context;
    }

    private async Task<User?> GetCurrentUserAsync()
    {
        var supabaseId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
        return await _context.Users.FirstOrDefaultAsync(u => u.SupabaseId == supabaseId);
    }

    private async Task<bool> IsPremiumUserAsync()
    {
        var user = await GetCurrentUserAsync();
        return user?.IsPremium ?? false;
    }

    [HttpGet]
    public async Task<ActionResult<IEnumerable<StrengthTest>>> GetStrengthTests()
    {
        var user = await GetCurrentUserAsync();
        if (user == null) return Unauthorized();

        // Premium feature enforcement
        if (!user.IsPremium)
        {
            return Forbid("Strength tests are a premium feature");
        }

        var tests = await _context.StrengthTests
            .Where(s => s.UserId == user.Id)
            .OrderByDescending(s => s.TestDate)
            .ToListAsync();

        return Ok(tests);
    }

    [HttpPost]
    public async Task<ActionResult<StrengthTest>> CreateStrengthTest([FromBody] StrengthTest test)
    {
        var user = await GetCurrentUserAsync();
        if (user == null) return Unauthorized();

        // Premium feature enforcement
        if (!user.IsPremium)
        {
            return Forbid("Strength tests are a premium feature");
        }

        test.Id = Guid.NewGuid();
        test.UserId = user.Id;
        test.CreatedAt = DateTime.UtcNow;
        test.UpdatedAt = DateTime.UtcNow;

        _context.StrengthTests.Add(test);
        await _context.SaveChangesAsync();

        return CreatedAtAction(nameof(GetStrengthTests), new { id = test.Id }, test);
    }

    [HttpDelete("{id}")]
    public async Task<IActionResult> DeleteStrengthTest(Guid id)
    {
        var user = await GetCurrentUserAsync();
        if (user == null) return Unauthorized();

        var test = await _context.StrengthTests
            .FirstOrDefaultAsync(s => s.Id == id && s.UserId == user.Id);

        if (test == null)
        {
            return NotFound();
        }

        _context.StrengthTests.Remove(test);
        await _context.SaveChangesAsync();

        return NoContent();
    }
}
