using System;

namespace Acme.TaskManagement.AppTasks
{
    public class UpdateTaskDto
    {
        public string Title { get; set; } = string.Empty;
        public string? Description { get; set; }
        public TaskStatus TaskStatus { get; set; }
        public Guid? AssignedUserId { get; set; }
    }
}
