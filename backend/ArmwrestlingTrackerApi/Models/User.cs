namespace ArmwrestlingTrackerApi.Models;

public class User
{
    public Guid Id { get; set; }
    public string SupabaseId { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public bool IsPremium { get; set; }
    public string? ProfilePhoto { get; set; }
    public string WeightUnit { get; set; } = "kg";
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }

    // Navigation properties
    public ICollection<Workout> Workouts { get; set; } = new List<Workout>();
    public ICollection<Cycle> Cycles { get; set; } = new List<Cycle>();
    public ICollection<Goal> Goals { get; set; } = new List<Goal>();
    public ICollection<StrengthTest> StrengthTests { get; set; } = new List<StrengthTest>();
    public ICollection<Measurement> Measurements { get; set; } = new List<Measurement>();
    public ICollection<Record> Records { get; set; } = new List<Record>();
}
