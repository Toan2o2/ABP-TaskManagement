# Bài 7: Application Services - Business Logic

## Mục Tiêu

Sau bài này, bạn sẽ:
- ✅ Hiểu Application Service là gì và vai trò của nó
- ✅ Biết cách implement CRUD operations
- ✅ Hiểu Object Mapping (AutoMapper)
- ✅ Biết cách sử dụng Repository
- ✅ Biết cách implement filtering, sorting, pagination
- ✅ Hiểu Authorization trong Application Services

## Tổng Quan

**Application Service** là nơi chứa **business logic** của ứng dụng. Nó:
- Nhận DTOs từ clients
- Xử lý business logic
- Sử dụng Repository để access database
- Trả về DTOs cho clients

```
Client (Frontend/API)
    ↓ (DTOs)
Application Service
    ↓ (Entities)
Repository
    ↓
Database
```

---

## Application Service Base Class

### TaskManagementAppService

Tất cả Application Services trong dự án kế thừa từ `TaskManagementAppService`:

**File: `Application/TaskManagementAppService.cs`**
```csharp
using Volo.Abp.Application.Services;

namespace Acme.TaskManagement
{
    public abstract class TaskManagementAppService : ApplicationService
    {
        // Inherits from ApplicationService which provides:
        // - ObjectMapper: Map between Entity and DTO
        // - AsyncExecuter: Execute async queries
        // - CurrentUser: Current logged-in user
        // - L: Localization service
        // - Logger: Logging service
    }
}
```

### Các Properties/Methods Có Sẵn

1. **ObjectMapper:**
   ```csharp
   var dto = ObjectMapper.Map<AppTask, AppTaskDto>(entity);
   var entity = ObjectMapper.Map<CreateTaskDto, AppTask>(input);
   ```

2. **AsyncExecuter:**
   ```csharp
   var count = await AsyncExecuter.CountAsync(query);
   var items = await AsyncExecuter.ToListAsync(query);
   ```

3. **CurrentUser:**
   ```csharp
   var userId = CurrentUser.Id;
   var userName = CurrentUser.UserName;
   ```

4. **L (Localization):**
   ```csharp
   var message = L["Task:Title"];
   ```

---

## Ví Dụ: AppTaskService

Hãy phân tích `AppTaskService.cs` từng phần:

### 1. Class Declaration

```csharp
[Authorize(TaskManagementPermissions.Default)]
public class AppTaskService : TaskManagementAppService, IAppTaskAppService
{
    // ...
}
```

**Giải thích:**
- `[Authorize]`: Yêu cầu user phải có permission `TaskManagementPermissions.Default`
- `TaskManagementAppService`: Base class cung cấp utilities
- `IAppTaskAppService`: Interface định nghĩa contract

### 2. Constructor và Dependency Injection

```csharp
private readonly IRepository<AppTask, Guid> _taskRepository;
private readonly IIdentityUserRepository _identityUserRepository;

public AppTaskService(
    IRepository<AppTask, Guid> taskRepository,
    IIdentityUserRepository identityUserRepository)
{
    _taskRepository = taskRepository;
    _identityUserRepository = identityUserRepository;
}
```

**Giải thích:**
- **Repository Pattern:** `IRepository<TEntity, TKey>` là abstraction cho data access
- **Dependency Injection:** ABP tự động inject dependencies qua constructor

### 3. GetAsync - Lấy Một Entity

```csharp
[Authorize(TaskManagementPermissions.Default)]
public virtual async Task<AppTaskDto> GetAsync(Guid id)
{
    var entity = await _taskRepository.GetAsync(id);
    var dto = ObjectMapper.Map<AppTask, AppTaskDto>(entity);
    await FillAssignedUserNamesAsync(new[] { dto });
    return dto;
}
```

**Flow:**
1. Get entity từ repository
2. Map entity → DTO
3. Fill thêm thông tin (AssignedUserName)
4. Return DTO

**Key Points:**
- `GetAsync(id)`: Repository method, throw exception nếu không tìm thấy
- `ObjectMapper.Map`: AutoMapper tự động map properties có cùng tên
- `FillAssignedUserNamesAsync`: Custom logic để fill thêm data

### 4. GetListAsync - Lấy Danh Sách với Pagination

```csharp
[Authorize(TaskManagementPermissions.Default)]
public virtual async Task<PagedResultDto<AppTaskDto>> GetListAsync(GetTaskListDto input)
{
    // 1. Get queryable
    var queryable = await _taskRepository.GetQueryableAsync();
    
    // 2. Apply filtering
    var query = ApplyFiltering(queryable, input);
    
    // 3. Get total count (before pagination)
    var totalCount = await AsyncExecuter.CountAsync(query);
    
    // 4. Apply sorting
    if (string.IsNullOrWhiteSpace(input.Sorting))
    {
        query = query.OrderByDescending(x => x.CreationTime);
    }
    else
    {
        query = ApplySorting(query, input.Sorting);
    }
    
    // 5. Apply pagination
    var items = await AsyncExecuter.ToListAsync(
        query.Skip(input.SkipCount).Take(input.MaxResultCount)
    );
    
    // 6. Map to DTOs
    var dtos = ObjectMapper.Map<List<AppTask>, List<AppTaskDto>>(items);
    await FillAssignedUserNamesAsync(dtos);
    
    // 7. Return paged result
    return new PagedResultDto<AppTaskDto>(totalCount, dtos);
}
```

**Flow:**
1. **Get Queryable:** Lấy IQueryable từ repository
2. **Apply Filtering:** Filter theo điều kiện
3. **Count:** Đếm total (trước khi pagination)
4. **Sorting:** Sắp xếp
5. **Pagination:** Skip và Take
6. **Execute Query:** ToListAsync thực thi query
7. **Map to DTOs:** Convert entities → DTOs
8. **Fill Additional Data:** Fill thêm thông tin
9. **Return:** PagedResultDto với totalCount và items

**Key Points:**
- **IQueryable:** Deferred execution - query chỉ chạy khi gọi ToListAsync
- **Count trước pagination:** Để biết total records
- **Skip/Take:** Pagination pattern

### 5. ApplyFiltering - Filter Logic

```csharp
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
```

**Giải thích:**
- **Conditional Filtering:** Chỉ apply filter nếu có giá trị
- **Multiple Filters:** Có thể combine nhiều filters
- **String Search:** Contains để search trong Title và Description

### 6. ApplySorting - Sort Logic

```csharp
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
        _ => query.OrderByDescending(x => x.CreationTime) // fallback
    };
}
```

**Giải thích:**
- **Parse Sorting String:** Format: "Title", "Title ASC", "Title DESC"
- **Whitelist Fields:** Chỉ cho phép sort theo fields được định nghĩa (security)
- **Fallback:** Default sort nếu field không hợp lệ

### 7. CreateAsync - Tạo Mới

```csharp
[Authorize(TaskManagementPermissions.Create)]
public virtual async Task<AppTaskDto> CreateAsync(CreateTaskDto input)
{
    // 1. Map DTO to Entity
    var entity = ObjectMapper.Map<CreateTaskDto, AppTask>(input);

    // 2. Set default values
    if (entity.TaskStatus == default)
    {
        entity.TaskStatus = TaskStatus.New;
    }

    // 3. Insert to database
    entity = await _taskRepository.InsertAsync(entity, autoSave: true);

    // 4. Map Entity to DTO
    var dto = ObjectMapper.Map<AppTask, AppTaskDto>(entity);
    await FillAssignedUserNamesAsync(new[] { dto });
    
    return dto;
}
```

**Flow:**
1. Map input DTO → Entity
2. Set default values (business logic)
3. Insert vào database (autoSave: true = save ngay)
4. Map Entity → DTO (entity đã có ID sau khi insert)
5. Fill additional data
6. Return DTO

**Key Points:**
- **autoSave: true:** Tự động save changes (Unit of Work)
- **Entity có ID:** Sau khi insert, entity được fill ID từ database

### 8. UpdateAsync - Cập Nhật

```csharp
[Authorize(TaskManagementPermissions.Edit)]
public virtual async Task<AppTaskDto> UpdateAsync(Guid id, UpdateTaskDto input)
{
    // 1. Get existing entity
    var entity = await _taskRepository.GetAsync(id);

    // 2. Map input to entity (update properties)
    ObjectMapper.Map(input, entity);

    // 3. Update in database
    entity = await _taskRepository.UpdateAsync(entity, autoSave: true);

    // 4. Map to DTO
    var dto = ObjectMapper.Map<AppTask, AppTaskDto>(entity);
    await FillAssignedUserNamesAsync(new[] { dto });
    
    return dto;
}
```

**Flow:**
1. Get existing entity từ database
2. Map input DTO → Entity (update properties)
3. Update trong database
4. Map Entity → DTO
5. Return DTO

**Key Points:**
- **GetAsync trước:** Phải get entity trước khi update
- **Map(input, entity):** Update properties của entity với values từ input

### 9. DeleteAsync - Xóa

```csharp
[Authorize(TaskManagementPermissions.Delete)]
public virtual async Task DeleteAsync(Guid id)
{
    await _taskRepository.DeleteAsync(id, autoSave: true);
}
```

**Giải thích:**
- **Soft Delete:** ABP mặc định dùng soft delete (IsDeleted = true)
- **Hard Delete:** Nếu muốn hard delete, dùng `HardDeleteAsync`

### 10. FillAssignedUserNamesAsync - Fill Additional Data

```csharp
private async Task FillAssignedUserNamesAsync(IEnumerable<AppTaskDto> dtos)
{
    var list = dtos as IList<AppTaskDto> ?? dtos.ToList();
    
    // 1. Get all unique user IDs
    var userIds = list
        .Where(x => x.AssignedUserId.HasValue)
        .Select(x => x.AssignedUserId!.Value)
        .Distinct()
        .ToList();

    if (userIds.Count == 0)
    {
        return;
    }

    // 2. Get users in batch (avoid N+1 query)
    var users = await _identityUserRepository.GetListByIdsAsync(userIds);
    var lookup = users.ToDictionary(u => u.Id, u => u.UserName);

    // 3. Fill AssignedUserName for each DTO
    foreach (var dto in list)
    {
        if (dto.AssignedUserId.HasValue && 
            lookup.TryGetValue(dto.AssignedUserId.Value, out var userName))
        {
            dto.AssignedUserName = userName;
        }
    }
}
```

**Giải thích:**
- **Batch Query:** Thay vì query từng user (N+1 problem), query tất cả cùng lúc
- **Lookup Dictionary:** Tạo dictionary để lookup nhanh
- **Fill Property:** Fill `AssignedUserName` vào DTO

**Tại sao cần?**
- Entity chỉ có `AssignedUserId` (Guid)
- DTO cần `AssignedUserName` (string) để hiển thị
- Không thể join trực tiếp vì ở Application layer (không có direct database access)

---

## Authorization

### Permission Attributes

```csharp
[Authorize(TaskManagementPermissions.Default)]  // Basic access
[Authorize(TaskManagementPermissions.Create)]   // Create permission
[Authorize(TaskManagementPermissions.Edit)]    // Update permission
[Authorize(TaskManagementPermissions.Delete)]   // Delete permission
```

**Giải thích:**
- **Method Level:** Mỗi method có thể có permission riêng
- **Class Level:** Permission ở class level áp dụng cho tất cả methods
- **ABP tự động check:** Nếu không có permission → throw `AbpAuthorizationException`

---

## Best Practices

### 1. Always Use DTOs
❌ **Bad:**
```csharp
public async Task<AppTask> GetAsync(Guid id)  // Return Entity
```

✅ **Good:**
```csharp
public async Task<AppTaskDto> GetAsync(Guid id)  // Return DTO
```

### 2. Use Repository, Not DbContext Directly
❌ **Bad:**
```csharp
private readonly TaskManagementDbContext _dbContext;
var task = await _dbContext.AppTasks.FindAsync(id);
```

✅ **Good:**
```csharp
private readonly IRepository<AppTask, Guid> _taskRepository;
var task = await _taskRepository.GetAsync(id);
```

### 3. Handle Business Logic in Application Service
❌ **Bad:** Business logic trong Entity
```csharp
public class AppTask
{
    public void Complete() { ... }  // Business logic trong Entity
}
```

✅ **Good:** Business logic trong Application Service
```csharp
public async Task CompleteAsync(Guid id)
{
    var task = await _taskRepository.GetAsync(id);
    task.TaskStatus = TaskStatus.Completed;
    await _taskRepository.UpdateAsync(task);
}
```

### 4. Use Async/Await
✅ **Always use async:**
```csharp
public virtual async Task<AppTaskDto> GetAsync(Guid id)
{
    var entity = await _taskRepository.GetAsync(id);
    // ...
}
```

### 5. Validate Input
✅ **Use Data Annotations:**
```csharp
public class CreateTaskDto
{
    [Required]
    [StringLength(256)]
    public string Title { get; set; }
}
```

---

## Bài Tập Thực Hành

### Exercise 1: Implement ProductAppService

Tạo `ProductAppService` với đầy đủ CRUD operations:

**Requirements:**
1. Entity `Product` đã có (từ Bài 5)
2. DTOs đã có (từ Bài 6)
3. Implement:
   - `GetAsync(Guid id)`
   - `GetListAsync(GetProductListDto input)` với filtering, sorting, pagination
   - `CreateAsync(CreateProductDto input)`
   - `UpdateAsync(Guid id, UpdateProductDto input)`
   - `DeleteAsync(Guid id)`

**Filtering:**
- Filter by Price range (MinPrice, MaxPrice)
- Filter by Name (contains)

**Sorting:**
- Sort by Name, Price, CreationTime

### Exercise 2: Add Business Logic

Thêm business logic vào `ProductAppService`:

1. **Validate Price:**
   - Price phải > 0
   - Nếu không hợp lệ → throw `UserFriendlyException`

2. **Auto-generate SKU:**
   - Khi create Product, tự động generate SKU: "PRD-{Guid}"
   - SKU phải unique

3. **Update Stock:**
   - Thêm method `UpdateStockAsync(Guid id, int quantity)`
   - Validate quantity >= 0

### Exercise 3: Optimize Query

Tối ưu `GetListAsync`:

1. **Eager Loading:**
   - Nếu Product có Category, load Category cùng lúc
   - Tránh N+1 query problem

2. **Select Only Needed Fields:**
   - Chỉ select fields cần thiết (nếu có nhiều fields)

---

## Tóm Tắt

### Key Concepts
- **Application Service:** Chứa business logic
- **Repository Pattern:** Abstraction cho data access
- **DTO Pattern:** Transfer data giữa layers
- **Object Mapping:** AutoMapper map Entity ↔ DTO
- **Authorization:** Permission-based access control

### Common Patterns
- **CRUD Operations:** Get, GetList, Create, Update, Delete
- **Pagination:** Skip, Take, Count
- **Filtering:** Where clauses
- **Sorting:** OrderBy, OrderByDescending
- **Batch Operations:** Tránh N+1 queries

### Best Practices
- Always return DTOs, not Entities
- Use Repository, not DbContext
- Handle business logic in Application Service
- Use async/await
- Validate input
- Use Authorization attributes

---

## Next Steps

Sau khi hiểu Application Services, bạn sẽ học về:
- **Bài 8:** Permissions và Authorization (chi tiết)
- **Bài 9:** Entity Framework Configuration

---

## Questions?

Nếu có câu hỏi, hãy hỏi mentor hoặc tham khảo:
- [ABP Application Services](https://docs.abp.io/en/abp/latest/Application-Services)
- [Repository Pattern](https://docs.abp.io/en/abp/latest/Repositories)
