using System;

namespace Acme.TaskManagement.AppTasks
{
    /// <summary>
    /// DTO for user lookup (dropdown selection).
    /// Contains only essential information needed for task assignment.
    /// This endpoint does not require AbpIdentity.Users permission.
    /// </summary>
    public class UserLookupDto
    {
        public Guid Id { get; set; }
        public string UserName { get; set; } = string.Empty;
        public string? Name { get; set; }
        public string? Surname { get; set; }
        
        /// <summary>
        /// Display name: "Name Surname" or "UserName" if name is empty
        /// </summary>
        public string DisplayName => 
            !string.IsNullOrWhiteSpace(Name) || !string.IsNullOrWhiteSpace(Surname)
                ? $"{Name} {Surname}".Trim()
                : UserName;
    }
}
