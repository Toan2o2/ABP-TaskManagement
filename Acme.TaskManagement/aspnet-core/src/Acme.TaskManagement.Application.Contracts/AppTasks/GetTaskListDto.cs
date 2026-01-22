using System;
using Volo.Abp.Application.Dtos;

namespace Acme.TaskManagement.AppTasks
{
    public class GetTaskListDto : PagedAndSortedResultRequestDto
    {
        public TaskStatus? TaskStatus { get; set; }
        public Guid? AssignedUserId { get; set; }
        public string? Filter { get; set; }
    }
}
