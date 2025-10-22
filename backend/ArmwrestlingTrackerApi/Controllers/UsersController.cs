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
public class UsersController : ControllerBase
{
    private readonly AppDbContext _context;

    public UsersController(AppDbContext context)
    {
        _context = context;
    }

    private string GetUserId() => User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? string.Empty;

    [HttpGet("profile")]
    public async Task<ActionResult<User>> GetProfile()
    {
        var supabaseId = GetUserId();
        var user = await _context.Users.FirstOrDefaultAsync(u => u.SupabaseId == supabaseId);

        if (user == null)
        {
            return NotFound(new { message = "User not found" });
        }

        return Ok(user);
    }

    [HttpPost("profile")]
    public async Task<ActionResult<User>> CreateOrUpdateProfile([FromBody] User userDto)
    {
        var supabaseId = GetUserId();
        var existingUser = await _context.Users.FirstOrDefaultAsync(u => u.SupabaseId == supabaseId);

        if (existingUser == null)
        {
            var newUser = new User
            {
                Id = Guid.NewGuid(),
                SupabaseId = supabaseId,
                Email = userDto.Email,
                IsPremium = false,
                ProfilePhoto = userDto.ProfilePhoto,
                WeightUnit = userDto.WeightUnit ?? "kg",
                CreatedAt = DateTime.UtcNow,
                UpdatedAt = DateTime.UtcNow
            };

            _context.Users.Add(newUser);
            await _context.SaveChangesAsync();
            return CreatedAtAction(nameof(GetProfile), new { id = newUser.Id }, newUser);
        }

        existingUser.ProfilePhoto = userDto.ProfilePhoto ?? existingUser.ProfilePhoto;
        existingUser.WeightUnit = userDto.WeightUnit ?? existingUser.WeightUnit;
        existingUser.UpdatedAt = DateTime.UtcNow;

        await _context.SaveChangesAsync();
        return Ok(existingUser);
    }

    [HttpGet("{id}")]
    public async Task<ActionResult<User>> GetUser(Guid id)
    {
        var user = await _context.Users.FindAsync(id);

        if (user == null)
        {
            return NotFound();
        }

        return Ok(user);
    }
}
