namespace ArmwrestlingTrackerApi.Models;

public class Record
{
    public Guid Id { get; set; }
    public Guid UserId { get; set; }
    public string ExerciseName { get; set; } = string.Empty;
    public double Weight { get; set; }
    public int? Reps { get; set; }
    public DateTime Date { get; set; }
    public string? Notes { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }

    // Navigation properties
    public User User { get; set; } = null!;
}
