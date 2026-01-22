# Lộ Trình Phát Triển Dự Án ABP - Từ Đầu Đến Hoàn Thành

## Tổng Quan

Lộ trình này hướng dẫn từng bước để tạo một dự án ABP hoàn chỉnh từ con số 0, dựa trên dự án **Acme.TaskManagement** làm reference.

**Thời gian ước tính:** 2-3 tuần (part-time) hoặc 1 tuần (full-time)

---

## Phase 0: Setup Project (Ngày 1)

### Bước 1: Tạo ABP Project

```bash
# Install ABP CLI (nếu chưa có)
dotnet tool install -g Volo.Abp.Cli

# Tạo project mới
abp new Acme.TaskManagement -t app -u angular -d ef -csf

# Parameters:
# -t app: Application template
# -u angular: Angular UI
# -d ef: Entity Framework Core
# -csf: Separate identity server
```

**Kết quả:**
- Solution với các projects
- Angular frontend project
- Database configuration

### Bước 2: Setup Database

```bash
# Update connection string trong appsettings.json
{
  "ConnectionStrings": {
    "Default": "Server=localhost;Database=TaskManagement;Trusted_Connection=True;TrustServerCertificate=True"
  }
}

# Run DbMigrator để tạo database và seed data
cd aspnet-core/src/Acme.TaskManagement.DbMigrator
dotnet run
```

**Verify:**
- [ ] Database được tạo
- [ ] Admin user được tạo (username: admin, password: 1q2w3E*)
- [ ] Tables được tạo

### Bước 3: Start Backend

```bash
# Start HttpApi.Host
cd aspnet-core/src/Acme.TaskManagement.HttpApi.Host
dotnet run
```

**Verify:**
- [ ] Backend chạy tại `https://localhost:44315`
- [ ] Swagger UI accessible: `https://localhost:44315/swagger`
- [ ] Có thể login với admin account

### Bước 4: Start Frontend

```bash
# Install dependencies
cd angular
npm install

# Start Angular app
npm start
```

**Verify:**
- [ ] Frontend chạy tại `http://localhost:4200`
- [ ] Có thể login
- [ ] UI hiển thị đúng

---

## Phase 1: Tạo Feature Đầu Tiên - Task Management

### Bước 5: Tạo Entity

**File: `Domain/AppTasks/AppTask.cs`**

```csharp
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
```

**File: `Domain.Shared/AppTasks/TaskStatus.cs`**

```csharp
namespace Acme.TaskManagement.AppTasks
{
    public enum TaskStatus
    {
        New = 0,
        InProgress = 1,
        Completed = 2
    }
}
```

**Checklist:**
- [ ] Entity được tạo
- [ ] Enum được tạo trong Domain.Shared
- [ ] Code compiles

---

### Bước 6: Tạo DTOs

**File: `Application.Contracts/AppTasks/AppTaskDto.cs`**

```csharp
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
```

**File: `Application.Contracts/AppTasks/CreateTaskDto.cs`**

```csharp
using System;
using System.ComponentModel.DataAnnotations;

namespace Acme.TaskManagement.AppTasks
{
    public class CreateTaskDto
    {
        [Required]
        [StringLength(256)]
        public string Title { get; set; } = string.Empty;
        
        public string? Description { get; set; }
        
        public TaskStatus TaskStatus { get; set; } = TaskStatus.New;
        
        public Guid? AssignedUserId { get; set; }
    }
}
```

**File: `Application.Contracts/AppTasks/UpdateTaskDto.cs`**

```csharp
using System;
using System.ComponentModel.DataAnnotations;

namespace Acme.TaskManagement.AppTasks
{
    public class UpdateTaskDto
    {
        [Required]
        [StringLength(256)]
        public string Title { get; set; } = string.Empty;
        
        public string? Description { get; set; }
        
        public TaskStatus TaskStatus { get; set; }
        
        public Guid? AssignedUserId { get; set; }
    }
}
```

**File: `Application.Contracts/AppTasks/GetTaskListDto.cs`**

```csharp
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
```

**Checklist:**
- [ ] Tất cả DTOs được tạo
- [ ] Validation attributes được thêm
- [ ] Code compiles

---

### Bước 7: Tạo Application Service Interface

**File: `Application.Contracts/AppTasks/IAppTaskAppService.cs`**

```csharp
using System;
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
    }
}
```

**Checklist:**
- [ ] Interface được tạo
- [ ] Kế thừa đúng `ICrudAppService`

---

### Bước 8: Implement Application Service

**File: `Application/AppTasks/AppTaskService.cs`**

```csharp
using Acme.TaskManagement.Permissions;
using Microsoft.AspNetCore.Authorization;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using Volo.Abp.Domain.Repositories;
using Volo.Abp.Identity;

namespace Acme.TaskManagement.AppTasks
{
    [Authorize(TaskManagementPermissions.Default)]
    public class AppTaskService : TaskManagementAppService, IAppTaskAppService
    {
        private readonly IRepository<AppTask, Guid> _taskRepository;
        private readonly IIdentityUserRepository _identityUserRepository;

        public AppTaskService(
            IRepository<AppTask, Guid> taskRepository,
            IIdentityUserRepository identityUserRepository)
        {
            _taskRepository = taskRepository;
            _identityUserRepository = identityUserRepository;
        }

        [Authorize(TaskManagementPermissions.Default)]
        public virtual async Task<AppTaskDto> GetAsync(Guid id)
        {
            var entity = await _taskRepository.GetAsync(id);
            var dto = ObjectMapper.Map<AppTask, AppTaskDto>(entity);
            await FillAssignedUserNamesAsync(new[] { dto });
            return dto;
        }

        [Authorize(TaskManagementPermissions.Default)]
        public virtual async Task<PagedResultDto<AppTaskDto>> GetListAsync(GetTaskListDto input)
        {
            var queryable = await _taskRepository.GetQueryableAsync();
            var query = ApplyFiltering(queryable, input);

            var totalCount = await AsyncExecuter.CountAsync(query);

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

            return new PagedResultDto<AppTaskDto>(totalCount, dtos);
        }

        [Authorize(TaskManagementPermissions.Create)]
        public virtual async Task<AppTaskDto> CreateAsync(CreateTaskDto input)
        {
            var entity = ObjectMapper.Map<CreateTaskDto, AppTask>(input);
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
            var parts = sorting.Trim().Split(' ', StringSplitOptions.RemoveEmptyEntries);
            var field = parts.Length > 0 ? parts[0] : string.Empty;
            var desc = parts.Length > 1 && parts[1].Equals("DESC", StringComparison.OrdinalIgnoreCase);

            return field.ToLowerInvariant() switch
            {
                "title" => desc ? query.OrderByDescending(x => x.Title) : query.OrderBy(x => x.Title),
                "status" => desc ? query.OrderByDescending(x => x.TaskStatus) : query.OrderBy(x => x.TaskStatus),
                "creationtime" => desc ? query.OrderByDescending(x => x.CreationTime) : query.OrderBy(x => x.CreationTime),
                _ => query.OrderByDescending(x => x.CreationTime)
            };
        }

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
```

**Checklist:**
- [ ] Application Service được implement
- [ ] Tất cả CRUD methods có
- [ ] Filtering và sorting logic
- [ ] FillAssignedUserNamesAsync method
- [ ] Code compiles

---

### Bước 9: Configure AutoMapper

**File: `Application/TaskManagementApplicationAutoMapperProfile.cs`**

```csharp
// Thêm vào constructor
CreateMap<AppTask, AppTaskDto>();
CreateMap<CreateTaskDto, AppTask>();
CreateMap<UpdateTaskDto, AppTask>();
```

**Checklist:**
- [ ] AutoMapper mappings được thêm
- [ ] Code compiles

---

### Bước 10: Configure Entity trong DbContext

**File: `EntityFrameworkCore/EntityFrameworkCore/TaskManagementDbContext.cs`**

```csharp
// Thêm DbSet
public DbSet<AppTask> AppTasks { get; set; }

// Trong OnModelCreating
builder.Entity<AppTask>(b =>
{
    b.ToTable("AppTask");
    b.ConfigureByConvention();
    b.Property(x => x.Title).IsRequired().HasMaxLength(255);
    b.Property(x => x.Description).HasMaxLength(1000);
    b.HasIndex(x => x.TaskStatus);
});
```

**Checklist:**
- [ ] DbSet được thêm
- [ ] Entity configuration được thêm
- [ ] Code compiles

---

### Bước 11: Tạo Permissions

**File: `Application.Contracts/Permissions/TaskManagementPermissions.cs`**

```csharp
namespace Acme.TaskManagement.Permissions;

public static class TaskManagementPermissions
{
    public const string GroupName = "TaskManagement";
    public const string Default = GroupName;
    public const string Create = GroupName + ".Create";
    public const string Edit = GroupName + ".Edit";
    public const string Delete = GroupName + ".Delete";
}
```

**File: `Application.Contracts/Permissions/TaskManagementPermissionDefinitionProvider.cs`**

```csharp
// Thêm vào Define method
var taskManagement = myGroup.AddPermission(TaskManagementPermissions.Default, L("Permission:TaskManagement"));
taskManagement.AddChild(TaskManagementPermissions.Create, L("Permission:TaskManagement.Create"));
taskManagement.AddChild(TaskManagementPermissions.Edit, L("Permission:TaskManagement.Edit"));
taskManagement.AddChild(TaskManagementPermissions.Delete, L("Permission:TaskManagement.Delete"));
```

**Checklist:**
- [ ] Permissions được định nghĩa
- [ ] Permission provider được update
- [ ] Code compiles

---

### Bước 12: Tạo Migration

```bash
# Tạo migration
cd aspnet-core/src/Acme.TaskManagement.EntityFrameworkCore
dotnet ef migrations add Added_AppTask --project . --startup-project ../HttpApi.Host

# Apply migration
dotnet ef database update --project . --startup-project ../HttpApi.Host
```

**Checklist:**
- [ ] Migration được tạo
- [ ] Migration được apply
- [ ] Table `AppTask` được tạo trong database
- [ ] Verify table structure

---

### Bước 13: Test Backend API

1. **Start backend:**
```bash
cd aspnet-core/src/Acme.TaskManagement.HttpApi.Host
dotnet run
```

2. **Mở Swagger:** `https://localhost:44315/swagger`

3. **Test endpoints:**
   - [ ] GET `/api/app/app-task` - Get list
   - [ ] GET `/api/app/app-task/{id}` - Get single
   - [ ] POST `/api/app/app-task` - Create
   - [ ] PUT `/api/app/app-task/{id}` - Update
   - [ ] DELETE `/api/app/app-task/{id}` - Delete

**Checklist:**
- [ ] Tất cả endpoints hoạt động
- [ ] Có thể create task
- [ ] Có thể get list với pagination
- [ ] Có thể filter và sort

---

## Phase 2: Frontend Development

### Bước 14: Generate Proxy

```bash
# Trong Angular project
cd angular
abp generate-proxy -t ng -u https://localhost:44315
```

**Checklist:**
- [ ] Proxy được generate
- [ ] Files trong `proxy/app-tasks/`
- [ ] `app-task.service.ts` được tạo
- [ ] `models.ts` được tạo

---

### Bước 15: Tạo Component

**File: `angular/src/app/tasks/task.component.ts`**

```typescript
import { ListService, PagedResultDto, LocalizationService } from '@abp/ng.core';
import { Component, OnInit, inject } from '@angular/core';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { ConfirmationService, Confirmation } from '@abp/ng.theme.shared';
import { AppTaskService } from '../proxy/app-tasks/app-task.service';
import { AppTaskDto, CreateTaskDto, UpdateTaskDto } from '../proxy/app-tasks/models';
import { IdentityUserService } from '@abp/ng.identity/proxy';
import { IdentityUserDto } from '@abp/ng.identity/proxy';
import { SharedModule } from '../shared/shared.module';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-task',
  standalone: true,
  imports: [CommonModule, SharedModule, ReactiveFormsModule],
  templateUrl: './task.component.html',
  providers: [ListService],
})
export class TaskComponent implements OnInit {
  task = { items: [], totalCount: 0 } as PagedResultDto<AppTaskDto>;
  form: FormGroup;
  selectedTask = {} as AppTaskDto;
  isModalOpen = false;
  users: IdentityUserDto[] = [];
  private localizationService = inject(LocalizationService);
  
  statusOptions = [
    { value: 0, labelKey: '::Task:New' },
    { value: 1, labelKey: '::Task:InProgress' },
    { value: 2, labelKey: '::Task:Completed' },
  ];
  
  constructor(
    public readonly list: ListService,
    private taskService: AppTaskService,
    private fb: FormBuilder,
    private confirmation: ConfirmationService,
    private identityUserService: IdentityUserService
  ) {}
  
  ngOnInit() {
    const taskStreamCreator = (query) => this.taskService.getList(query);
    this.list.hookToQuery(taskStreamCreator).subscribe((response) => {
      this.task = response;
    });
    this.loadUsers();
  }
  
  createTask() {
    this.selectedTask = {} as AppTaskDto;
    this.buildForm();
    this.isModalOpen = true;
  }
  
  editTask(id: string) {
    this.taskService.get(id).subscribe((task) => {
      this.selectedTask = task;
      this.buildForm();
      this.isModalOpen = true;
    });
  }
  
  buildForm() {
    this.form = this.fb.group({
      title: [this.selectedTask.title || '', [Validators.required, Validators.maxLength(256)]],
      description: [this.selectedTask.description || ''],
      taskStatus: [this.selectedTask.taskStatus !== undefined ? this.selectedTask.taskStatus : 0, Validators.required],
      assignedUserId: [this.selectedTask.assignedUserId || null],
    });
  }
  
  save() {
    if (this.form.invalid) {
      return;
    }
    const request = this.selectedTask.id
      ? this.taskService.update(this.selectedTask.id, this.form.value as UpdateTaskDto)
      : this.taskService.create(this.form.value as CreateTaskDto);
    request.subscribe(() => {
      this.isModalOpen = false;
      this.form.reset();
      this.list.get();
    });
  }
  
  delete(id: string) {
    this.confirmation.warn('::AreYouSureToDelete', '::AreYouSure').subscribe((status) => {
      if (status === Confirmation.Status.confirm) {
        this.taskService.delete(id).subscribe(() => this.list.get());
      }
    });
  }
  
  getStatusLabelKey(status: number): string {
    const found = this.statusOptions.find((s) => s.value === status);
    return found ? found.labelKey : '::Unknown';
  }
  
  getStatusBadgeClass(status: number): string {
    const classMap = {
      0: 'badge bg-primary',
      1: 'badge bg-warning',
      2: 'badge bg-success',
    };
    return classMap[status] || 'badge bg-secondary';
  }
  
  loadUsers() {
    this.identityUserService
      .getList({ maxResultCount: 100 })
      .subscribe((response) => {
        this.users = response.items;
      });
  }
}
```

**Checklist:**
- [ ] Component được tạo
- [ ] Imports đúng
- [ ] Code compiles

---

### Bước 16: Tạo Template

**File: `angular/src/app/tasks/task.component.html`**

```html
<div class="card">
  <div class="card-header">
    <div class="row">
      <div class="col col-md-6">
        <h5 class="card-title">{{ '::Menu:Tasks' | abpLocalization }}</h5>
      </div>
      <div class="col col-md-6 text-end">
        <button *abpPermission="'TaskManagement.Create'" class="btn btn-primary" type="button" (click)="createTask()">
          <i class="fa fa-plus me-1"></i>
          <span>{{ '::NewTask' | abpLocalization }}</span>
        </button>
      </div>
    </div>
  </div>
  <div class="card-body">
    <ngx-datatable [rows]="task.items" [count]="task.totalCount" [list]="list" default>
      <ngx-datatable-column [name]="'::Title' | abpLocalization" prop="title"></ngx-datatable-column>
      <ngx-datatable-column [name]="'::Description' | abpLocalization" prop="description">
        <ng-template let-row="row" ngx-datatable-cell-template>
          {{ row.description || '-' }}
        </ng-template>
      </ngx-datatable-column>
      <ngx-datatable-column [name]="'::Status' | abpLocalization" prop="taskStatus">
        <ng-template let-row="row" ngx-datatable-cell-template>
          <span [ngClass]="getStatusBadgeClass(row.taskStatus)">
            {{ getStatusLabelKey(row.taskStatus) | abpLocalization }}
          </span>
        </ng-template>
      </ngx-datatable-column>
      <ngx-datatable-column [name]="'::AssignedUser' | abpLocalization" prop="assignedUserName">
        <ng-template let-row="row" ngx-datatable-cell-template>
          {{ row.assignedUserName || ('::Unassigned' | abpLocalization) }}
        </ng-template>
      </ngx-datatable-column>
      <ngx-datatable-column [name]="'::CreatedDate' | abpLocalization" prop="creationTime">
        <ng-template let-row="row" ngx-datatable-cell-template>
          {{ row.creationTime | date:'short' }}
        </ng-template>
      </ngx-datatable-column>
      <ngx-datatable-column [name]="'::Actions' | abpLocalization" [maxWidth]="150" [sortable]="false">
        <ng-template let-row="row" ngx-datatable-cell-template>
          <div ngbDropdown container="body" class="d-inline-block">
            <button class="btn btn-primary btn-sm dropdown-toggle" ngbDropdownToggle>
              <i class="fa fa-cog me-1"></i>{{ '::Actions' | abpLocalization }}
            </button>
            <div ngbDropdownMenu>
              <button *abpPermission="'TaskManagement.Edit'" ngbDropdownItem (click)="editTask(row.id)">
                {{ '::Edit' | abpLocalization }}
              </button>
              <button *abpPermission="'TaskManagement.Delete'" ngbDropdownItem (click)="delete(row.id)">
                {{ '::Delete' | abpLocalization }}
              </button>
            </div>
          </div>
        </ng-template>
      </ngx-datatable-column>
    </ngx-datatable>
  </div>
</div>

<abp-modal [(visible)]="isModalOpen">
  <ng-template #abpHeader>
    <h3>{{ (selectedTask.id ? '::EditTask' : '::NewTask') | abpLocalization }}</h3>
  </ng-template>
  <ng-template #abpBody>
    <form [formGroup]="form" (ngSubmit)="save()">
      <div class="mb-3">
        <label for="task-title" class="form-label">{{ '::Title' | abpLocalization }} *</label>
        <input type="text" id="task-title" class="form-control" formControlName="title" autofocus />
      </div>
      <div class="mb-3">
        <label for="task-description" class="form-label">{{ '::Description' | abpLocalization }}</label>
        <textarea id="task-description" class="form-control" formControlName="description" rows="4"></textarea>
      </div>
      <div class="mb-3">
        <label for="task-status" class="form-label">{{ '::Status' | abpLocalization }} *</label>
        <select id="task-status" class="form-select" formControlName="taskStatus">
          <option *ngFor="let option of statusOptions" [value]="option.value">
            {{ option.labelKey | abpLocalization }}
          </option>
        </select>
      </div>
      <div class="mb-3">
        <label for="task-assigned-user" class="form-label">{{ '::AssignedUser' | abpLocalization }}</label>
        <select id="task-assigned-user" class="form-select" formControlName="assignedUserId">
          <option [value]="null">-- {{ '::Unassigned' | abpLocalization }} --</option>
          <option *ngFor="let user of users" [value]="user.id">
            {{ user.userName }}
          </option>
        </select>
      </div>
    </form>
  </ng-template>
  <ng-template #abpFooter>
    <button type="button" class="btn btn-secondary" abpClose>
      {{ '::Cancel' | abpLocalization }}
    </button>
    <button class="btn btn-primary" (click)="save()" [disabled]="form.invalid">
      <i class="fa fa-check me-1"></i>
      {{ '::Save' | abpLocalization }}
    </button>
  </ng-template>
</abp-modal>
```

**Checklist:**
- [ ] Template được tạo
- [ ] Form fields đầy đủ
- [ ] Table hiển thị đúng
- [ ] Modal hoạt động

---

### Bước 17: Tạo Routes

**File: `angular/src/app/tasks/tasks.routes.ts`**

```typescript
import { Routes } from '@angular/router';

export const tasksRoutes: Routes = [
  {
    path: '',
    loadComponent: () => import('./task.component').then(m => m.TaskComponent),
  },
];
```

**File: `angular/src/app/app.routes.ts`**

```typescript
// Thêm route
{
  path: 'tasks',
  loadChildren: () => import('./tasks/tasks.routes').then((m) => m.tasksRoutes),
}
```

**Checklist:**
- [ ] Routes được tạo
- [ ] Route được thêm vào app.routes
- [ ] Có thể navigate đến `/tasks`

---

### Bước 18: Thêm Localization

**File: `angular/src/assets/i18n/en.json`**

```json
{
  "Menu:Tasks": "Tasks",
  "NewTask": "New Task",
  "EditTask": "Edit Task",
  "Title": "Title",
  "Description": "Description",
  "Status": "Status",
  "AssignedUser": "Assigned User",
  "CreatedDate": "Created Date",
  "Actions": "Actions",
  "Edit": "Edit",
  "Delete": "Delete",
  "Save": "Save",
  "Cancel": "Cancel",
  "AreYouSure": "Are you sure?",
  "AreYouSureToDelete": "Are you sure you want to delete this item?",
  "Task:New": "New",
  "Task:InProgress": "In Progress",
  "Task:Completed": "Completed",
  "Unassigned": "Unassigned",
  "Unknown": "Unknown"
}
```

**File: `angular/src/assets/i18n/vi.json`**

```json
{
  "Menu:Tasks": "Danh sách Công việc",
  "NewTask": "Tạo công việc mới",
  "EditTask": "Chỉnh sửa công việc",
  "Title": "Tiêu đề",
  "Description": "Mô tả",
  "Status": "Trạng thái",
  "AssignedUser": "Người được giao",
  "CreatedDate": "Ngày tạo",
  "Actions": "Thao tác",
  "Edit": "Sửa",
  "Delete": "Xóa",
  "Save": "Lưu",
  "Cancel": "Hủy",
  "AreYouSure": "Bạn có chắc chắn?",
  "AreYouSureToDelete": "Bạn có chắc chắn muốn xóa mục này?",
  "Task:New": "Mới",
  "Task:InProgress": "Đang thực hiện",
  "Task:Completed": "Hoàn thành",
  "Unassigned": "Chưa được giao",
  "Unknown": "Không xác định"
}
```

**Checklist:**
- [ ] Translation keys được thêm
- [ ] Cả en.json và vi.json
- [ ] Keys được sử dụng trong template

---

### Bước 19: Thêm Menu Item

**Option 1: Qua Backend (Recommended)**

Tạo `TaskManagementMenuContributor.cs` hoặc update existing menu contributor.

**Option 2: Qua Frontend**

**File: `angular/src/app/route.provider.ts`**

```typescript
import { eLayoutType, RoutesService } from '@abp/ng.core';

export function configureRoutes(routesService: RoutesService) {
  routesService.add([
    {
      path: '/tasks',
      name: '::Menu:Tasks',
      iconClass: 'fa fa-tasks',
      order: 1,
      layout: eLayoutType.application,
    },
  ]);
}
```

**Checklist:**
- [ ] Menu item được thêm
- [ ] Menu hiển thị trong sidebar
- [ ] Click menu → navigate đến `/tasks`

---

### Bước 20: Test Frontend

1. **Start frontend:**
```bash
cd angular
npm start
```

2. **Test features:**
   - [ ] Navigate đến `/tasks`
   - [ ] List hiển thị tasks
   - [ ] Click "New Task" → Modal mở
   - [ ] Create task → Success
   - [ ] Edit task → Success
   - [ ] Delete task → Success với confirmation
   - [ ] Pagination hoạt động
   - [ ] Filtering hoạt động
   - [ ] Sorting hoạt động
   - [ ] Permissions check đúng (hide/show buttons)

**Checklist:**
- [ ] Tất cả features hoạt động
- [ ] UI hiển thị đúng
- [ ] Localization hoạt động
- [ ] Permissions hoạt động

---

## Phase 3: Testing & Polish

### Bước 21: Test End-to-End

1. **Create task từ UI:**
   - [ ] Tạo task mới
   - [ ] Verify trong database
   - [ ] Verify trong list

2. **Edit task từ UI:**
   - [ ] Edit task
   - [ ] Verify update trong database
   - [ ] Verify trong list

3. **Delete task từ UI:**
   - [ ] Delete task
   - [ ] Verify deletion trong database
   - [ ] Verify không còn trong list

4. **Filter và Sort:**
   - [ ] Filter by status
   - [ ] Filter by assigned user
   - [ ] Sort by title
   - [ ] Sort by creation time

**Checklist:**
- [ ] Tất cả flows hoạt động
- [ ] Data consistency giữa UI và database

---

### Bước 22: Code Review

- [ ] Review code với mentor
- [ ] Fix issues
- [ ] Improve code quality
- [ ] Add comments nếu cần

---

### Bước 23: Documentation

- [ ] Document code
- [ ] Update README nếu cần
- [ ] Document API endpoints

---

## Phase 4: Deploy (Optional)

### Bước 24: Build và Publish

**Backend:**
```bash
dotnet publish -c Release -o ./publish
```

**Frontend:**
```bash
ng build --configuration production
```

### Bước 25: Deploy

- [ ] Deploy backend
- [ ] Deploy frontend
- [ ] Run migrations trên production
- [ ] Verify deployment

---

## Checklist Tổng Hợp

### Backend
- [ ] Entity được tạo
- [ ] DTOs được tạo
- [ ] Application Service được implement
- [ ] Permissions được định nghĩa
- [ ] Entity được configure trong DbContext
- [ ] Migration được tạo và apply
- [ ] API endpoints hoạt động trong Swagger

### Frontend
- [ ] Proxy được generate
- [ ] Component được tạo
- [ ] Template được tạo
- [ ] Routes được configure
- [ ] Localization được thêm
- [ ] Menu item được thêm
- [ ] Tất cả features hoạt động

### Testing
- [ ] Backend API tested
- [ ] Frontend features tested
- [ ] End-to-end tested
- [ ] Code reviewed

---

## Timeline Ước Tính

| Phase | Tasks | Thời Gian |
|-------|-------|-----------|
| **Phase 0** | Setup Project | 2-3 giờ |
| **Phase 1** | Backend Development | 8-10 giờ |
| **Phase 2** | Frontend Development | 6-8 giờ |
| **Phase 3** | Testing & Polish | 2-3 giờ |
| **Phase 4** | Deploy (Optional) | 2-3 giờ |
| **Tổng** | | **20-27 giờ** |

---

## Tips

1. **Commit thường xuyên:** Commit sau mỗi bước hoàn thành
2. **Test incrementally:** Test sau mỗi feature
3. **Follow checklist:** Đánh dấu từng bước
4. **Ask questions:** Hỏi mentor khi gặp vấn đề
5. **Reference code:** Xem code trong dự án base khi cần

---

## Next Steps Sau Khi Hoàn Thành

1. **Tạo feature thứ 2:** Product Management (theo Bài 16)
2. **Thêm business logic phức tạp:** Domain Services (nếu cần)
3. **Thêm tests:** Unit tests và Integration tests
4. **Optimize:** Performance optimization
5. **Deploy:** Deploy lên production

---

**Good luck với dự án của bạn! 🚀**
