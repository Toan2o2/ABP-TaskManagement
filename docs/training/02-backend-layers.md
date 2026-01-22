# Bài 2: Cấu Trúc Dự Án - Backend Layers

## Mục Tiêu

Sau bài này, bạn sẽ:
- ✅ Hiểu rõ từng layer trong ABP backend architecture
- ✅ Biết mục đích và trách nhiệm của từng layer
- ✅ Biết nên đặt code ở đâu khi làm feature mới
- ✅ Trace được flow của data qua các layers

## Tổng Quan

ABP Framework sử dụng **Layered Architecture** (Kiến trúc phân lớp). Mỗi layer có một trách nhiệm cụ thể và chỉ phụ thuộc vào các layer bên dưới nó.

```
┌─────────────────────────────────┐
│   HttpApi.Host (Startup)        │  ← Entry point, configuration
├─────────────────────────────────┤
│   HttpApi (Controllers)         │  ← API endpoints
├─────────────────────────────────┤
│   Application (Services)        │  ← Business logic
│   Application.Contracts (DTOs)  │  ← Interfaces & DTOs
├─────────────────────────────────┤
│   EntityFrameworkCore           │  ← Database access
├─────────────────────────────────┤
│   Domain (Entities)             │  ← Business entities
├─────────────────────────────────┤
│   Domain.Shared (Enums, etc.)   │  ← Shared constants
└─────────────────────────────────┘
```

---

## Layer 1: Domain.Shared

### Mục Đích
Layer này chứa các **shared code** có thể được sử dụng bởi tất cả các layers khác.

### Nội Dung
- **Enums:** Các enum được dùng chung
- **Constants:** Hằng số
- **Basic DTOs:** DTOs đơn giản (nếu cần)
- **Localization Resources:** File dịch thuật

### Ví Dụ Trong Dự Án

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

**File: `Domain.Shared/Localization/TaskManagement/en.json`**
```json
{
  "culture": "en",
  "texts": {
    "Task:Title": "Title",
    "Task:Description": "Description",
    "Task:New": "New",
    "Task:InProgress": "In Progress",
    "Task:Completed": "Completed"
  }
}
```

### Khi Nào Dùng?
- Khi cần định nghĩa enum hoặc constant được dùng ở nhiều nơi
- Khi cần localization resources

---

## Layer 2: Domain

### Mục Đích
Layer này chứa **business entities** và **domain logic** - đây là core của ứng dụng.

### Nội Dung
- **Entities:** Các class đại diện cho business objects
- **Aggregate Roots:** Entities quản lý lifecycle của các entities khác
- **Domain Services:** Business logic phức tạp
- **Value Objects:** Immutable objects

### Ví Dụ Trong Dự Án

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

### Giải Thích

1. **`AuditedAggregateRoot<Guid>`:**
   - `AggregateRoot`: Entity này là root của một aggregate (có thể quản lý các entities khác)
   - `Audited`: Tự động track `CreationTime`, `CreatorId`, `LastModificationTime`, `LastModifierId`
   - `Guid`: Primary key type

2. **Properties:**
   - `Title`, `Description`: Business data
   - `TaskStatus`: Enum từ Domain.Shared
   - `AssignedUserId`: Foreign key đến Identity User

### Khi Nào Dùng?
- Khi cần tạo Entity mới
- Khi cần domain logic (business rules)

---

## Layer 3: Application.Contracts

### Mục Đích
Layer này định nghĩa **contracts** (giao ước) giữa Application layer và các layers khác.

### Nội Dung
- **Application Service Interfaces:** Interface của các services
- **DTOs (Data Transfer Objects):** Objects để transfer data
- **Input DTOs:** DTOs cho input (Create, Update, GetList)
- **Permissions:** Định nghĩa permissions

### Ví Dụ Trong Dự Án

**File: `Application.Contracts/AppTasks/IAppTaskAppService.cs`**
```csharp
using System;
using System.Threading.Tasks;
using Volo.Abp.Application.Services;

namespace Acme.TaskManagement.AppTasks
{
    public interface IAppTaskAppService : 
        ICrudAppService<AppTaskDto, Guid, GetTaskListDto, CreateTaskDto, UpdateTaskDto>
    {
    }
}
```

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
        public string? AssignedUserName { get; set; } // Computed property
    }
}
```

**File: `Application.Contracts/AppTasks/CreateTaskDto.cs`**
```csharp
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

### Giải Thích

1. **Interface `IAppTaskAppService`:**
   - Kế thừa `ICrudAppService` → có sẵn CRUD methods
   - Generic parameters: `AppTaskDto`, `Guid` (key), `GetTaskListDto`, `CreateTaskDto`, `UpdateTaskDto`

2. **DTO vs Entity:**
   - **Entity (`AppTask`):** Có thể có navigation properties, complex logic
   - **DTO (`AppTaskDto`):** Chỉ có data cần thiết, dễ serialize
   - **Lý do tách:** Security (không expose internal fields), Performance (chỉ transfer cần thiết)

3. **FullAuditedEntityDto:**
   - Tự động có: `Id`, `CreationTime`, `CreatorId`, `LastModificationTime`, `LastModifierId`, `IsDeleted`, `DeletionTime`, `DeleterId`

### Khi Nào Dùng?
- Khi cần định nghĩa API contract
- Khi cần tạo DTOs cho data transfer

---

## Layer 4: Application

### Mục Đích
Layer này chứa **business logic** và **application services** - đây là nơi xử lý các use cases.

### Nội Dung
- **Application Services:** Implement các interfaces từ Contracts
- **Business Logic:** Xử lý business rules
- **Object Mapping:** Map giữa Entity và DTO (AutoMapper)
- **Authorization:** Check permissions

### Ví Dụ Trong Dự Án

**File: `Application/AppTasks/AppTaskService.cs`** (đã xem ở trên)

### Key Points

1. **Base Class:**
   ```csharp
   public class AppTaskService : TaskManagementAppService, IAppTaskAppService
   ```
   - `TaskManagementAppService` cung cấp: `ObjectMapper`, `AsyncExecuter`, `CurrentUser`, etc.

2. **Repository Injection:**
   ```csharp
   private readonly IRepository<AppTask, Guid> _taskRepository;
   ```
   - Repository pattern để access database

3. **Authorization:**
   ```csharp
   [Authorize(TaskManagementPermissions.Create)]
   public virtual async Task<AppTaskDto> CreateAsync(CreateTaskDto input)
   ```
   - Check permission trước khi execute

4. **Object Mapping:**
   ```csharp
   var entity = ObjectMapper.Map<CreateTaskDto, AppTask>(input);
   var dto = ObjectMapper.Map<AppTask, AppTaskDto>(entity);
   ```
   - AutoMapper tự động map properties

### Khi Nào Dùng?
- Khi cần implement business logic
- Khi cần xử lý use cases

---

## Layer 5: EntityFrameworkCore

### Mục Đích
Layer này chứa **database access code** và **EF Core configuration**.

### Nội Dung
- **DbContext:** Database context
- **Entity Configurations:** Configure entities (indexes, constraints, etc.)
- **Migrations:** Database migrations

### Ví Dụ Trong Dự Án

**File: `EntityFrameworkCore/EntityFrameworkCore/TaskManagementDbContext.cs`** (đã xem ở trên)

### Key Points

1. **DbContext:**
   ```csharp
   public class TaskManagementDbContext : AbpDbContext<TaskManagementDbContext>
   ```
   - Kế thừa `AbpDbContext` để có ABP features

2. **DbSet:**
   ```csharp
   public DbSet<AppTask> AppTasks { get; set; }
   ```
   - Represent table trong database

3. **Entity Configuration:**
   ```csharp
   builder.Entity<AppTask>(b =>
   {
       b.ToTable("AppTask");
       b.ConfigureByConvention(); // Auto configure base properties
       b.Property(x => x.Title).IsRequired().HasMaxLength(255);
       b.HasIndex(x => x.TaskStatus);
   });
   ```
   - Configure table name, constraints, indexes

### Khi Nào Dùng?
- Khi cần configure database schema
- Khi cần tạo migrations

---

## Layer 6: HttpApi

### Mục Đích
Layer này chứa **API Controllers** - expose endpoints cho clients.

### Nội Dung
- **Controllers:** API controllers
- **API Models:** Request/Response models (nếu cần)

### Ví Dụ Trong Dự Án

**File: `HttpApi/Controllers/AppTaskController.cs`**
```csharp
using Acme.TaskManagement.AppTasks;
using Microsoft.AspNetCore.Mvc;
using Volo.Abp.AspNetCore.Mvc;

namespace Acme.TaskManagement.Controllers
{
    [Route("api/app/app-task")]
    public class AppTaskController : AbpControllerBase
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
```

### Giải Thích

- **ABP Auto API Controllers:**
  - ABP tự động tạo controllers từ Application Service interfaces
  - Không cần viết controller code nếu dùng standard CRUD

### Khi Nào Dùng?
- Khi cần custom API endpoints
- Khi cần override default behavior

---

## Layer 7: HttpApi.Host

### Mục Đích
Layer này là **host application** - entry point của ứng dụng.

### Nội Dung
- **Startup Configuration:** Configure services, middleware
- **Dependency Injection:** Register services
- **Module Configuration:** Configure ABP modules

### Ví Dụ Trong Dự Án

**File: `HttpApi.Host/Program.cs`**
```csharp
var builder = WebApplication.CreateBuilder(args);

await builder.AddApplicationAsync<TaskManagementHttpApiHostModule>();

var app = builder.Build();
await app.InitializeApplicationAsync();
await app.RunAsync();
```

### Key Points

- **Module System:**
  - ABP sử dụng module system để organize code
  - Mỗi layer có một module class

### Khi Nào Dùng?
- Khi cần configure application startup
- Khi cần register services

---

## Data Flow Example: Create Task

Hãy trace một request từ Frontend đến Database:

1. **Frontend (Angular):**
   ```typescript
   this.taskService.create(taskDto).subscribe(...)
   ```

2. **Proxy Service (Generated):**
   ```typescript
   create = (input: CreateTaskDto) =>
     this.restService.request({
       method: 'POST',
       url: '/api/app/app-task',
       body: input,
     })
   ```

3. **API Controller (HttpApi):**
   - ABP tự động route đến `IAppTaskAppService.CreateAsync`

4. **Application Service (Application):**
   ```csharp
   public async Task<AppTaskDto> CreateAsync(CreateTaskDto input)
   {
       var entity = ObjectMapper.Map<CreateTaskDto, AppTask>(input);
       entity = await _taskRepository.InsertAsync(entity, autoSave: true);
       var dto = ObjectMapper.Map<AppTask, AppTaskDto>(entity);
       return dto;
   }
   ```

5. **Repository (EntityFrameworkCore):**
   - `InsertAsync` → EF Core → SQL Server

6. **Database:**
   ```sql
   INSERT INTO AppTask (Id, Title, Description, TaskStatus, ...)
   VALUES (...)
   ```

7. **Response Flow:** Ngược lại từ Database → Entity → DTO → JSON → Frontend

---

## Bài Tập Thực Hành

### Exercise 1: Trace Data Flow
1. Mở `task.component.ts` trong Angular
2. Tìm method `save()`
3. Trace flow từ `taskService.create()` đến database
4. Vẽ diagram thể hiện flow này

### Exercise 2: Hiểu Layers
1. Chọn một Entity khác (nếu có) hoặc tạo Entity mới `Product`
2. Xác định bạn cần tạo/modify files ở những layers nào?
3. Liệt kê các files cần tạo theo thứ tự

### Exercise 3: So Sánh Entity vs DTO
1. So sánh `AppTask.cs` (Entity) và `AppTaskDto.cs` (DTO)
2. Tại sao có sự khác biệt?
3. Khi nào nên dùng Entity, khi nào dùng DTO?

---

## Tóm Tắt

| Layer | Mục Đích | Key Files | Khi Nào Dùng |
|-------|----------|-----------|--------------|
| **Domain.Shared** | Shared code | Enums, Constants, Localization | Khi cần shared constants |
| **Domain** | Business entities | `AppTask.cs` | Khi tạo Entity mới |
| **Application.Contracts** | Interfaces & DTOs | `IAppTaskAppService`, `AppTaskDto` | Khi định nghĩa API contract |
| **Application** | Business logic | `AppTaskService.cs` | Khi implement use cases |
| **EntityFrameworkCore** | Database access | `TaskManagementDbContext.cs` | Khi configure database |
| **HttpApi** | API Controllers | `AppTaskController.cs` | Khi cần custom endpoints |
| **HttpApi.Host** | Startup | `Program.cs` | Khi configure application |

---

## Next Steps

Sau khi hiểu rõ các layers, bạn sẽ học về:
- **Bài 3:** Dependency Injection và Module System
- **Bài 4:** Database và Entity Framework Core

---

## Questions?

Nếu có câu hỏi, hãy hỏi mentor hoặc tham khảo:
- [ABP Documentation - Architecture](https://docs.abp.io/en/abp/latest/Architecture)
- [Domain Driven Design](https://docs.abp.io/en/abp/latest/Domain-Driven-Design)
