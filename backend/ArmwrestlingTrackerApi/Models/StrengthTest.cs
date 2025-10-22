namespace ArmwrestlingTrackerApi.Models;

public class StrengthTest
{
    public Guid Id { get; set; }
    public Guid UserId { get; set; }
    public string TestType { get; set; } = string.Empty;
    public double Score { get; set; }
    public string? Notes { get; set; }
    public DateTime TestDate { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }

    // Navigation properties
    public User User { get; set; } = null!;
}
