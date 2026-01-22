using Acme.TaskManagement.AppTasks;
using AutoMapper;

namespace Acme.TaskManagement;

public class TaskManagementApplicationAutoMapperProfile : Profile
{
    public TaskManagementApplicationAutoMapperProfile()
    {
        /* You can configure your AutoMapper mapping configuration here.
         * Alternatively, you can split your mapping configurations
         * into multiple profile classes for a better organization. */
        CreateMap<AppTask, AppTaskDto>();
        CreateMap<CreateTaskDto, AppTask>();
        CreateMap<UpdateTaskDto, AppTask>();
    }
}
