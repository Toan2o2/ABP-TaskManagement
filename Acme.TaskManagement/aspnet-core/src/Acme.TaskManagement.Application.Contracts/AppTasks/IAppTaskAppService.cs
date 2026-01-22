using System;
using System.Threading.Tasks;
using Volo.Abp.Application.Dtos;
using Volo.Abp.Application.Services;

namespace Acme.TaskManagement.AppTasks
{
    public interface IAppTaskAppService : ICrudAppService<
    AppTaskDto,
    Guid,
    GetTaskListDto,
    CreateTaskDto,
    UpdateTaskDto>
    {
        /// <summary>
        /// Get user lookup list for dropdown selection.
        /// This method does not require AbpIdentity.Users permission.
        /// Only requires TaskManagement.Default permission (or authenticated user).
        /// </summary>
        Task<ListResultDto<UserLookupDto>> GetUserLookupAsync();
    }
}
