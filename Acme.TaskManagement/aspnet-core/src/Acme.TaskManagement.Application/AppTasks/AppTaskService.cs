using Acme.TaskManagement.Permissions;
using Microsoft.AspNetCore.Authorization;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using Volo.Abp.Application.Dtos;
using Volo.Abp.Domain.Repositories;
using Volo.Abp.Identity;

namespace Acme.TaskManagement.AppTasks
{
    [Authorize(TaskManagementPermissions.Default)]
    public class AppTaskService : TaskManagementAppService, IAppTaskAppService
    {
        private readonly IRepository<AppTask, Guid> _taskRepository;
        private readonly IIdentityUserRepository _identityUserRepository;
        private readonly IRepository<IdentityUser, Guid> _userRepository;

        public AppTaskService(
            IRepository<AppTask, Guid> taskRepository,
            IIdentityUserRepository identityUserRepository,
            IRepository<IdentityUser, Guid> userRepository)
        {
            _taskRepository = taskRepository;
            _identityUserRepository = identityUserRepository;
            _userRepository = userRepository;
        }

        // Vì không dùng CrudAppService<T...> base class (để custom mapping rõ ràng),
        // ta implement thủ công các method của ICrudAppService qua AppService base.

        [Authorize(TaskManagementPermissions.Default)]
        public virtual async Task<AppTaskDto> GetAsync(Guid id)
        {
            var entity = await _taskRepository.GetAsync(id);
            var dto = ObjectMapper.Map<AppTask, AppTaskDto>(entity);
            await FillAssignedUserNamesAsync(new[] { dto });
            return dto;
        }

        [Authorize(TaskManagementPermissions.Default)]
        public virtual async Task<Volo.Abp.Application.Dtos.PagedResultDto<AppTaskDto>> GetListAsync(GetTaskListDto input)
        {
            var queryable = await _taskRepository.GetQueryableAsync();
            var query = ApplyFiltering(queryable, input);

            var totalCount = await AsyncExecuter.CountAsync(query);

            // Sorting:
            // - Nếu client không gửi Sorting -> fallback CreationTime DESC (UX list)
            // - Nếu có Sorting -> whitelist các field cho phép để tránh lỗi/dynamic-linq dependency
            if (string.IsNullOrWhiteSpace(input.Sorting))
            {
                query = query.OrderByDescending(x => x.CreationTime);
            }
            else
            {
                query = ApplySorting(query, input.Sorting);
            }

            var items = await AsyncExecuter.ToListAsync(
                query.Skip(input.SkipCount).Take(input.MaxResultCount)
            );

            var dtos = ObjectMapper.Map<List<AppTask>, List<AppTaskDto>>(items);
            await FillAssignedUserNamesAsync(dtos);

            return new Volo.Abp.Application.Dtos.PagedResultDto<AppTaskDto>(totalCount, dtos);
        }

        [Authorize(TaskManagementPermissions.Create)]
        public virtual async Task<AppTaskDto> CreateAsync(CreateTaskDto input)
        {
            var entity = ObjectMapper.Map<CreateTaskDto, AppTask>(input);

            // đảm bảo default status nếu client không set
            if (entity.TaskStatus == default)
            {
                entity.TaskStatus = TaskStatus.New;
            }

            entity = await _taskRepository.InsertAsync(entity, autoSave: true);

            var dto = ObjectMapper.Map<AppTask, AppTaskDto>(entity);
            await FillAssignedUserNamesAsync(new[] { dto });
            return dto;
        }

        [Authorize(TaskManagementPermissions.Edit)]
        public virtual async Task<AppTaskDto> UpdateAsync(Guid id, UpdateTaskDto input)
        {
            var entity = await _taskRepository.GetAsync(id);

            ObjectMapper.Map(input, entity);

            entity = await _taskRepository.UpdateAsync(entity, autoSave: true);

            var dto = ObjectMapper.Map<AppTask, AppTaskDto>(entity);
            await FillAssignedUserNamesAsync(new[] { dto });
            return dto;
        }

        [Authorize(TaskManagementPermissions.Delete)]
        public virtual async Task DeleteAsync(Guid id)
        {
            await _taskRepository.DeleteAsync(id, autoSave: true);
        }

        /// <summary>
        /// Get user lookup list for dropdown selection.
        /// This method only requires TaskManagement.Default permission (inherited from class level).
        /// It does NOT require AbpIdentity.Users permission, making it accessible to users
        /// who can view tasks but don't have full user management permissions.
        /// </summary>
        [Authorize(TaskManagementPermissions.Default)]
        public virtual async Task<ListResultDto<UserLookupDto>> GetUserLookupAsync()
        {
            // Get all active users (limit to reasonable number for dropdown)
            // Using IRepository<IdentityUser> to get queryable
            var queryable = await _userRepository.GetQueryableAsync();

            // Filter out deleted users and order by username
            var query = queryable
                .Where(u => !u.IsDeleted)
                .OrderBy(u => u.UserName)
                .Take(1000); // Reasonable limit for dropdown

            var users = await AsyncExecuter.ToListAsync(query);

            var lookupDtos = users.Select(u => new UserLookupDto
            {
                Id = u.Id,
                UserName = u.UserName ?? string.Empty,
                Name = u.Name,
                Surname = u.Surname
            }).ToList();

            return new ListResultDto<UserLookupDto>(lookupDtos);
        }

        private static IQueryable<AppTask> ApplyFiltering(IQueryable<AppTask> query, GetTaskListDto input)
        {
            if (input.TaskStatus.HasValue)
            {
                query = query.Where(x => x.TaskStatus == input.TaskStatus.Value);
            }

            if (input.AssignedUserId.HasValue)
            {
                query = query.Where(x => x.AssignedUserId == input.AssignedUserId.Value);
            }

            if (!string.IsNullOrWhiteSpace(input.Filter))
            {
                query = query.Where(x =>
                    x.Title.Contains(input.Filter) ||
                    (x.Description != null && x.Description.Contains(input.Filter)));
            }

            return query;
        }

        private static IQueryable<AppTask> ApplySorting(IQueryable<AppTask> query, string sorting)
        {
            // Expected formats (ABP client hay dùng):
            // - "Title"
            // - "Title ASC"
            // - "Title DESC"
            var parts = sorting.Trim().Split(' ', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);
            var field = parts.Length > 0 ? parts[0] : string.Empty;
            var desc = parts.Length > 1 && parts[1].Equals("DESC", StringComparison.OrdinalIgnoreCase);

            return field.ToLowerInvariant() switch
            {
                "title" => desc ? query.OrderByDescending(x => x.Title) : query.OrderBy(x => x.Title),
                "status" => desc ? query.OrderByDescending(x => x.TaskStatus) : query.OrderBy(x => x.TaskStatus),
                "creationtime" => desc ? query.OrderByDescending(x => x.CreationTime) : query.OrderBy(x => x.CreationTime),
                _ => query.OrderByDescending(x => x.CreationTime) // fallback an toàn
            };
        }

        /// <summary>
        /// Fill AssignedUserName theo AssignedUserId cho DTOs.
        /// Làm theo batch để tránh N+1 query khi list.
        /// </summary>
        private async Task FillAssignedUserNamesAsync(IEnumerable<AppTaskDto> dtos)
        {
            var list = dtos as IList<AppTaskDto> ?? dtos.ToList();
            var userIds = list
                .Where(x => x.AssignedUserId.HasValue)
                .Select(x => x.AssignedUserId!.Value)
                .Distinct()
                .ToList();

            if (userIds.Count == 0)
            {
                return;
            }

            var users = await _identityUserRepository.GetListByIdsAsync(userIds);
            var lookup = users.ToDictionary(u => u.Id, u => u.UserName);

            foreach (var dto in list)
            {
                if (dto.AssignedUserId.HasValue && lookup.TryGetValue(dto.AssignedUserId.Value, out var userName))
                {
                    dto.AssignedUserName = userName;
                }
            }
        }

    }
}
