using System;

namespace Acme.TaskManagement.AppTasks
{
    public class CreateTaskDto
    {
        public string Title { get; set; } = string.Empty;
        public string? Description { get; set; }
        public TaskStatus TaskStatus { get; set; } = TaskStatus.New;
        public Guid? AssignedUserId { get; set; }
    }
}
