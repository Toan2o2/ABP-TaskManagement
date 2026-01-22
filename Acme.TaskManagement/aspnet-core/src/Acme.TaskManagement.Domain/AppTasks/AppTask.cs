using System;
using Volo.Abp.Domain.Entities.Auditing;

namespace Acme.TaskManagement.AppTasks
{
    public class AppTask : AuditedAggregateRoot<Guid>
    {
        public string Title { get; set; } = string.Empty;
        public string Description { get; set; } = string.Empty;
        public TaskStatus TaskStatus { get; set; }
        public Guid? AssignedUserId { get; set; }

    }
}
