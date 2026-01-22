using System;
using Volo.Abp.Application.Dtos;

namespace Acme.TaskManagement.AppTasks
{
    public class AppTaskDto : FullAuditedEntityDto<Guid>
    {
        public string Title { get; set; } = string.Empty;
        public string? Description { get; set; }
        public TaskStatus TaskStatus { get; set; }
        public Guid? AssignedUserId { get; set; }
        public string? AssignedUserName { get; set; }

    }
}
