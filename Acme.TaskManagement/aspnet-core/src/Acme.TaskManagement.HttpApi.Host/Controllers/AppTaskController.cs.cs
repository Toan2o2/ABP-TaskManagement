using Acme.TaskManagement.AppTasks;

namespace Acme.TaskManagement.Controllers
{
    public class AppTaskController
    {
        private readonly IAppTaskAppService _appTaskAppService;

        public AppTaskController(IAppTaskAppService appTaskAppService)
        {
            _appTaskAppService = appTaskAppService;
        }

        // ABP tự động generate các endpoints từ IAppTaskAppService
        // Nhưng có thể override nếu cần custom
    }
}
