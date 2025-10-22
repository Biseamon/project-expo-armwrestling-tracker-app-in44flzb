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
public class WorkoutsController : ControllerBase
{
    private readonly AppDbContext _context;

    public WorkoutsController(AppDbContext context)
    {
        _context = context;
    }

    private async Task<User?> GetCurrentUserAsync()
    {
        var supabaseId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
        return await _context.Users.FirstOrDefaultAsync(u => u.SupabaseId == supabaseId);
    }

    [HttpGet]
    public async Task<ActionResult<IEnumerable<Workout>>> GetWorkouts([FromQuery] DateTime? from, [FromQuery] DateTime? to)
    {
        var user = await GetCurrentUserAsync();
        if (user == null) return Unauthorized();

        var query = _context.Workouts
            .Include(w => w.Exercises)
            .Where(w => w.UserId == user.Id);

        if (from.HasValue)
        {
            query = query.Where(w => w.Date >= from.Value);
        }

        if (to.HasValue)
        {
            query = query.Where(w => w.Date <= to.Value);
        }

        var workouts = await query.OrderByDescending(w => w.Date).ToListAsync();
        return Ok(workouts);
    }

    [HttpGet("{id}")]
    public async Task<ActionResult<Workout>> GetWorkout(Guid id)
    {
        var user = await GetCurrentUserAsync();
        if (user == null) return Unauthorized();

        var workout = await _context.Workouts
            .Include(w => w.Exercises)
            .FirstOrDefaultAsync(w => w.Id == id && w.UserId == user.Id);

        if (workout == null)
        {
            return NotFound();
        }

        return Ok(workout);
    }

    [HttpPost]
    public async Task<ActionResult<Workout>> CreateWorkout([FromBody] Workout workout)
    {
        var user = await GetCurrentUserAsync();
        if (user == null) return Unauthorized();

        workout.Id = Guid.NewGuid();
        workout.UserId = user.Id;
        workout.CreatedAt = DateTime.UtcNow;
        workout.UpdatedAt = DateTime.UtcNow;

        _context.Workouts.Add(workout);
        await _context.SaveChangesAsync();

        return CreatedAtAction(nameof(GetWorkout), new { id = workout.Id }, workout);
    }

    [HttpPut("{id}")]
    public async Task<IActionResult> UpdateWorkout(Guid id, [FromBody] Workout workout)
    {
        var user = await GetCurrentUserAsync();
        if (user == null) return Unauthorized();

        var existingWorkout = await _context.Workouts.FirstOrDefaultAsync(w => w.Id == id && w.UserId == user.Id);

        if (existingWorkout == null)
        {
            return NotFound();
        }

        existingWorkout.Title = workout.Title;
        existingWorkout.Type = workout.Type;
        existingWorkout.Duration = workout.Duration;
        existingWorkout.Intensity = workout.Intensity;
        existingWorkout.Notes = workout.Notes;
        existingWorkout.Date = workout.Date;
        existingWorkout.UpdatedAt = DateTime.UtcNow;

        await _context.SaveChangesAsync();

        return NoContent();
    }

    [HttpDelete("{id}")]
    public async Task<IActionResult> DeleteWorkout(Guid id)
    {
        var user = await GetCurrentUserAsync();
        if (user == null) return Unauthorized();

        var workout = await _context.Workouts.FirstOrDefaultAsync(w => w.Id == id && w.UserId == user.Id);

        if (workout == null)
        {
            return NotFound();
        }

        _context.Workouts.Remove(workout);
        await _context.SaveChangesAsync();

        return NoContent();
    }

    [HttpPost("sync")]
    public async Task<ActionResult> SyncWorkouts([FromBody] List<Workout> workouts)
    {
        var user = await GetCurrentUserAsync();
        if (user == null) return Unauthorized();

        foreach (var workout in workouts)
        {
            var existing = await _context.Workouts.FirstOrDefaultAsync(w => w.Id == workout.Id && w.UserId == user.Id);

            if (existing == null)
            {
                workout.UserId = user.Id;
                workout.CreatedAt = DateTime.UtcNow;
                workout.UpdatedAt = DateTime.UtcNow;
                _context.Workouts.Add(workout);
            }
            else
            {
                existing.Title = workout.Title;
                existing.Type = workout.Type;
                existing.Duration = workout.Duration;
                existing.Intensity = workout.Intensity;
                existing.Notes = workout.Notes;
                existing.Date = workout.Date;
                existing.UpdatedAt = DateTime.UtcNow;
            }
        }

        await _context.SaveChangesAsync();

        return Ok(new { success = true, message = "Workouts synced successfully" });
    }
}
