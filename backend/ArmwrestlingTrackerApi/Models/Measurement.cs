namespace ArmwrestlingTrackerApi.Models;

public class Measurement
{
    public Guid Id { get; set; }
    public Guid UserId { get; set; }
    public double Weight { get; set; }
    public double? BodyFat { get; set; }
    public double? Biceps { get; set; }
    public double? Forearms { get; set; }
    public double? Chest { get; set; }
    public double? Waist { get; set; }
    public string? Notes { get; set; }
    public string Unit { get; set; } = "kg";
    public DateTime MeasuredAt { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }

    // Navigation properties
    public User User { get; set; } = null!;
}
