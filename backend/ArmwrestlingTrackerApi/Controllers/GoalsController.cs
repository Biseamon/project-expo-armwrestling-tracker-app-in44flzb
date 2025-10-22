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
public class GoalsController : ControllerBase
{
    private readonly AppDbContext _context;

    public GoalsController(AppDbContext context)
    {
        _context = context;
    }

    private async Task<User?> GetCurrentUserAsync()
    {
        var supabaseId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
        return await _context.Users.FirstOrDefaultAsync(u => u.SupabaseId == supabaseId);
    }

    [HttpGet]
    public async Task<ActionResult<IEnumerable<Goal>>> GetGoals()
    {
        var user = await GetCurrentUserAsync();
        if (user == null) return Unauthorized();

        var goals = await _context.Goals
            .Where(g => g.UserId == user.Id)
            .OrderByDescending(g => g.Deadline)
            .ToListAsync();

        return Ok(goals);
    }

    [HttpGet("{id}")]
    public async Task<ActionResult<Goal>> GetGoal(Guid id)
    {
        var user = await GetCurrentUserAsync();
        if (user == null) return Unauthorized();

        var goal = await _context.Goals
            .FirstOrDefaultAsync(g => g.Id == id && g.UserId == user.Id);

        if (goal == null)
        {
            return NotFound();
        }

        return Ok(goal);
    }

    [HttpPost]
    public async Task<ActionResult<Goal>> CreateGoal([FromBody] Goal goal)
    {
        var user = await GetCurrentUserAsync();
        if (user == null) return Unauthorized();

        goal.Id = Guid.NewGuid();
        goal.UserId = user.Id;
        goal.CreatedAt = DateTime.UtcNow;
        goal.UpdatedAt = DateTime.UtcNow;

        _context.Goals.Add(goal);
        await _context.SaveChangesAsync();

        return CreatedAtAction(nameof(GetGoal), new { id = goal.Id }, goal);
    }

    [HttpPut("{id}")]
    public async Task<IActionResult> UpdateGoal(Guid id, [FromBody] Goal goal)
    {
        var user = await GetCurrentUserAsync();
        if (user == null) return Unauthorized();

        var existingGoal = await _context.Goals
            .FirstOrDefaultAsync(g => g.Id == id && g.UserId == user.Id);

        if (existingGoal == null)
        {
            return NotFound();
        }

        existingGoal.Title = goal.Title;
        existingGoal.Type = goal.Type;
        existingGoal.Target = goal.Target;
        existingGoal.Current = goal.Current;
        existingGoal.Deadline = goal.Deadline;
        existingGoal.UpdatedAt = DateTime.UtcNow;

        await _context.SaveChangesAsync();

        return NoContent();
    }

    [HttpDelete("{id}")]
    public async Task<IActionResult> DeleteGoal(Guid id)
    {
        var user = await GetCurrentUserAsync();
        if (user == null) return Unauthorized();

        var goal = await _context.Goals
            .FirstOrDefaultAsync(g => g.Id == id && g.UserId == user.Id);

        if (goal == null)
        {
            return NotFound();
        }

        _context.Goals.Remove(goal);
        await _context.SaveChangesAsync();

        return NoContent();
    }

    [HttpPost("sync")]
    public async Task<ActionResult> SyncGoals([FromBody] List<Goal> goals)
    {
        var user = await GetCurrentUserAsync();
        if (user == null) return Unauthorized();

        foreach (var goal in goals)
        {
            var existing = await _context.Goals
                .FirstOrDefaultAsync(g => g.Id == goal.Id && g.UserId == user.Id);

            if (existing == null)
            {
                goal.UserId = user.Id;
                goal.CreatedAt = DateTime.UtcNow;
                goal.UpdatedAt = DateTime.UtcNow;
                _context.Goals.Add(goal);
            }
            else
            {
                existing.Title = goal.Title;
                existing.Type = goal.Type;
                existing.Target = goal.Target;
                existing.Current = goal.Current;
                existing.Deadline = goal.Deadline;
                existing.UpdatedAt = DateTime.UtcNow;
            }
        }

        await _context.SaveChangesAsync();

        return Ok(new { success = true, message = "Goals synced successfully" });
    }
}
