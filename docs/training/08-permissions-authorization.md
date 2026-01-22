# Bài 8: Permissions và Authorization

## Mục Tiêu

Sau bài này, bạn sẽ:
- ✅ Hiểu Permission System trong ABP
- ✅ Biết cách định nghĩa Permissions
- ✅ Biết cách sử dụng Permissions trong Application Services
- ✅ Hiểu Permission Hierarchy (Parent-Child)
- ✅ Biết cách assign Permissions cho Roles/Users
- ✅ Hiểu Authorization Attributes

## Permission System trong ABP

### Permission là gì?

**Permission** là quyền truy cập vào một tính năng hoặc resource cụ thể trong ứng dụng.

**Ví dụ:**
- `TaskManagement.Create` - Quyền tạo task
- `TaskManagement.Edit` - Quyền sửa task
- `TaskManagement.Delete` - Quyền xóa task

### Tại Sao Cần Permission System?

#### ❌ Không Có Permission System

```csharp
public async Task<AppTaskDto> CreateAsync(CreateTaskDto input)
{
    // Mọi user đều có thể tạo task
    var entity = ObjectMapper.Map<CreateTaskDto, AppTask>(input);
    return await _taskRepository.InsertAsync(entity);
}
```

**Vấn đề:**
- Không kiểm soát được ai có thể làm gì
- Security risk
- Khó quản lý quyền truy cập

#### ✅ Có Permission System

```csharp
[Authorize(TaskManagementPermissions.Create)]
public async Task<AppTaskDto> CreateAsync(CreateTaskDto input)
{
    // Chỉ user có permission mới có thể tạo
    var entity = ObjectMapper.Map<CreateTaskDto, AppTask>(input);
    return await _taskRepository.InsertAsync(entity);
}
```

**Lợi ích:**
- Kiểm soát quyền truy cập
- Security tốt hơn
- Dễ quản lý và maintain

---

## Định Nghĩa Permissions

### 1. Permission Constants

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

**Giải thích:**
- `GroupName`: Tên nhóm permissions
- `Default`: Permission cơ bản (xem danh sách)
- `Create`, `Edit`, `Delete`: Các permissions cụ thể
- Naming convention: `GroupName.Action`

### 2. Permission Definition Provider

**File: `Application.Contracts/Permissions/TaskManagementPermissionDefinitionProvider.cs`**

```csharp
using Acme.TaskManagement.Localization;
using Volo.Abp.Authorization.Permissions;
using Volo.Abp.Localization;

namespace Acme.TaskManagement.Permissions;

public class TaskManagementPermissionDefinitionProvider : PermissionDefinitionProvider
{
    public override void Define(IPermissionDefinitionContext context)
    {
        // 1. Tạo permission group
        var myGroup = context.AddGroup(
            TaskManagementPermissions.GroupName, 
            L("Permission:TaskManagement")
        );

        // 2. Tạo parent permission
        var taskManagement = myGroup.AddPermission(
            TaskManagementPermissions.Default, 
            L("Permission:TaskManagement")
        );

        // 3. Tạo child permissions
        taskManagement.AddChild(
            TaskManagementPermissions.Create, 
            L("Permission:TaskManagement.Create")
        );
        taskManagement.AddChild(
            TaskManagementPermissions.Edit, 
            L("Permission:TaskManagement.Edit")
        );
        taskManagement.AddChild(
            TaskManagementPermissions.Delete, 
            L("Permission:TaskManagement.Delete")
        );
    }

    private static LocalizableString L(string name)
    {
        return LocalizableString.Create<TaskManagementResource>(name);
    }
}
```

**Giải thích:**
- `PermissionDefinitionProvider`: Class định nghĩa permissions
- `Define()`: Method định nghĩa permissions
- `AddGroup()`: Tạo permission group
- `AddPermission()`: Tạo permission
- `AddChild()`: Tạo child permission (hierarchy)
- `L()`: Localization helper

### 3. Permission Hierarchy

```
TaskManagement (Parent)
├── TaskManagement.Create (Child)
├── TaskManagement.Edit (Child)
└── TaskManagement.Delete (Child)
```

**Quy tắc:**
- Nếu user có parent permission → tự động có tất cả child permissions
- Nếu user chỉ có child permission → chỉ có quyền đó

**Ví dụ:**
- User có `TaskManagement` → có tất cả quyền (Create, Edit, Delete)
- User chỉ có `TaskManagement.Create` → chỉ có quyền Create

---

## Sử Dụng Permissions trong Application Services

### 1. Class Level Authorization

**Áp dụng cho tất cả methods trong class:**

```csharp
[Authorize(TaskManagementPermissions.Default)]
public class AppTaskService : TaskManagementAppService, IAppTaskAppService
{
    // Tất cả methods cần TaskManagement permission
}
```

### 2. Method Level Authorization

**Áp dụng cho method cụ thể:**

```csharp
public class AppTaskService : TaskManagementAppService, IAppTaskAppService
{
    // Method này không cần permission (nếu class không có [Authorize])
    [Authorize(TaskManagementPermissions.Default)]
    public virtual async Task<AppTaskDto> GetAsync(Guid id)
    {
        // ...
    }

    // Method này cần Create permission
    [Authorize(TaskManagementPermissions.Create)]
    public virtual async Task<AppTaskDto> CreateAsync(CreateTaskDto input)
    {
        // ...
    }

    // Method này cần Edit permission
    [Authorize(TaskManagementPermissions.Edit)]
    public virtual async Task<AppTaskDto> UpdateAsync(Guid id, UpdateTaskDto input)
    {
        // ...
    }

    // Method này cần Delete permission
    [Authorize(TaskManagementPermissions.Delete)]
    public virtual async Task DeleteAsync(Guid id)
    {
        // ...
    }
}
```

### 3. Combine Class và Method Level

**Class level làm default, method level override:**

```csharp
[Authorize(TaskManagementPermissions.Default)]  // Default cho tất cả methods
public class AppTaskService : TaskManagementAppService, IAppTaskAppService
{
    // Sử dụng Default permission (từ class)
    public virtual async Task<AppTaskDto> GetAsync(Guid id) { ... }
    
    // Override với Create permission
    [Authorize(TaskManagementPermissions.Create)]
    public virtual async Task<AppTaskDto> CreateAsync(CreateTaskDto input) { ... }
    
    // Override với Edit permission
    [Authorize(TaskManagementPermissions.Edit)]
    public virtual async Task<AppTaskDto> UpdateAsync(Guid id, UpdateTaskDto input) { ... }
    
    // Override với Delete permission
    [Authorize(TaskManagementPermissions.Delete)]
    public virtual async Task DeleteAsync(Guid id) { ... }
}
```

### 4. Multiple Permissions (OR)

**User cần có ít nhất một trong các permissions:**

```csharp
[Authorize(TaskManagementPermissions.Create, TaskManagementPermissions.Edit)]
public virtual async Task<AppTaskDto> CreateOrUpdateAsync(CreateOrUpdateTaskDto input)
{
    // User cần có Create HOẶC Edit permission
}
```

### 5. Programmatic Permission Check

**Check permission trong code (nếu cần logic phức tạp):**

```csharp
public class AppTaskService : TaskManagementAppService, IAppTaskAppService
{
    public virtual async Task<AppTaskDto> GetAsync(Guid id)
    {
        var entity = await _taskRepository.GetAsync(id);
        
        // Check permission programmatically
        if (entity.CreatorId != CurrentUser.Id)
        {
            // User không phải creator, cần Edit permission để xem
            await AuthorizationService.CheckAsync(TaskManagementPermissions.Edit);
        }
        
        return ObjectMapper.Map<AppTask, AppTaskDto>(entity);
    }
}
```

---

## Authorization Behavior

### Khi User Không Có Permission

**ABP sẽ throw `AbpAuthorizationException`:**

```csharp
// User không có TaskManagement.Create permission
await taskService.CreateAsync(input);
// → Throws AbpAuthorizationException
```

**HTTP Response:**
- Status Code: `403 Forbidden`
- Message: "Authorization failed! Given policy has not granted."

### Khi User Chưa Đăng Nhập

**ABP sẽ throw `AbpAuthorizationException`:**

```csharp
// User chưa đăng nhập
await taskService.CreateAsync(input);
// → Throws AbpAuthorizationException
```

**HTTP Response:**
- Status Code: `401 Unauthorized`
- Message: "Authorization failed! No policy granted."

---

## Assign Permissions

### 1. Qua ABP UI (Permission Management)

1. Đăng nhập vào application
2. Vào **Administration → Permission Management**
3. Chọn Role hoặc User
4. Check/uncheck permissions
5. Save

### 2. Qua Code (Seed Data)

```csharp
public class TaskManagementDataSeedContributor : IDataSeedContributor, ITransientDependency
{
    private readonly IPermissionManager _permissionManager;
    private readonly IIdentityRoleRepository _roleRepository;

    public TaskManagementDataSeedContributor(
        IPermissionManager permissionManager,
        IIdentityRoleRepository roleRepository)
    {
        _permissionManager = permissionManager;
        _roleRepository = roleRepository;
    }

    public async Task SeedAsync(DataSeedContext context)
    {
        // Get or create role
        var adminRole = await _roleRepository.FindByNormalizedNameAsync("ADMIN");
        
        if (adminRole != null)
        {
            // Grant all TaskManagement permissions to admin role
            await _permissionManager.SetForRoleAsync(
                adminRole.Name,
                TaskManagementPermissions.Default,
                true
            );
        }
    }
}
```

---

## Best Practices

### 1. Đặt Tên Permission Rõ Ràng

✅ **Good:**
```csharp
public const string Create = GroupName + ".Create";
public const string Edit = GroupName + ".Edit";
public const string Delete = GroupName + ".Delete";
```

❌ **Bad:**
```csharp
public const string P1 = GroupName + ".P1";
public const string P2 = GroupName + ".P2";
```

### 2. Sử Dụng Permission Hierarchy

✅ **Good:**
```csharp
// Parent permission
var taskManagement = myGroup.AddPermission(TaskManagementPermissions.Default, ...);

// Child permissions
taskManagement.AddChild(TaskManagementPermissions.Create, ...);
taskManagement.AddChild(TaskManagementPermissions.Edit, ...);
```

❌ **Bad:**
```csharp
// Tất cả permissions ở cùng level (không có hierarchy)
myGroup.AddPermission(TaskManagementPermissions.Default, ...);
myGroup.AddPermission(TaskManagementPermissions.Create, ...);
```

### 3. Class Level vs Method Level

✅ **Good:**
```csharp
[Authorize(TaskManagementPermissions.Default)]  // Default
public class AppTaskService
{
    [Authorize(TaskManagementPermissions.Create)]  // Override cho Create
    public async Task<AppTaskDto> CreateAsync(...) { ... }
}
```

❌ **Bad:**
```csharp
// Lặp lại [Authorize] ở mọi method
public class AppTaskService
{
    [Authorize(TaskManagementPermissions.Default)]
    public async Task<AppTaskDto> GetAsync(...) { ... }
    
    [Authorize(TaskManagementPermissions.Default)]
    public async Task<AppTaskDto> GetListAsync(...) { ... }
}
```

### 4. Granular Permissions

✅ **Good:**
```csharp
// Permissions chi tiết
TaskManagement.Create
TaskManagement.Edit
TaskManagement.Delete
TaskManagement.Assign  // Permission riêng cho assign
```

❌ **Bad:**
```csharp
// Permission quá chung
TaskManagement.Manage  // Quá rộng, không linh hoạt
```

---

## Bài Tập Thực Hành

### Exercise 1: Phân Tích Permissions

1. Mở `TaskManagementPermissions.cs`
2. Mở `TaskManagementPermissionDefinitionProvider.cs`
3. Trả lời:
   - Có bao nhiêu permissions?
   - Permission nào là parent? Child?
   - Tại sao cần hierarchy?

### Exercise 2: Tạo Permissions Cho Product

Tạo permissions cho Product Management:

**Requirements:**
1. Permission constants:
   - `ProductManagement` (group)
   - `ProductManagement.Default`
   - `ProductManagement.Create`
   - `ProductManagement.Edit`
   - `ProductManagement.Delete`
   - `ProductManagement.View` (chỉ xem, không edit)

2. Permission definition provider:
   - Tạo group và permissions
   - Setup hierarchy

**Solution Template:**
```csharp
// Permissions/ProductManagementPermissions.cs
namespace Acme.TaskManagement.Permissions;

public static class ProductManagementPermissions
{
    public const string GroupName = "ProductManagement";
    public const string Default = GroupName;
    public const string Create = GroupName + ".Create";
    public const string Edit = GroupName + ".Edit";
    public const string Delete = GroupName + ".Delete";
    public const string View = GroupName + ".View";
}

// PermissionDefinitionProvider - thêm vào Define method
var productGroup = context.AddGroup(
    ProductManagementPermissions.GroupName,
    L("Permission:ProductManagement")
);

var productManagement = productGroup.AddPermission(
    ProductManagementPermissions.Default,
    L("Permission:ProductManagement")
);

productManagement.AddChild(ProductManagementPermissions.View, L("Permission:ProductManagement.View"));
productManagement.AddChild(ProductManagementPermissions.Create, L("Permission:ProductManagement.Create"));
productManagement.AddChild(ProductManagementPermissions.Edit, L("Permission:ProductManagement.Edit"));
productManagement.AddChild(ProductManagementPermissions.Delete, L("Permission:ProductManagement.Delete"));
```

### Exercise 3: Apply Permissions Vào ProductAppService

Thêm authorization vào `ProductAppService`:

```csharp
[Authorize(ProductManagementPermissions.Default)]
public class ProductAppService : TaskManagementAppService, IProductAppService
{
    [Authorize(ProductManagementPermissions.View)]
    public async Task<ProductDto> GetAsync(Guid id) { ... }
    
    [Authorize(ProductManagementPermissions.View)]
    public async Task<PagedResultDto<ProductDto>> GetListAsync(...) { ... }
    
    [Authorize(ProductManagementPermissions.Create)]
    public async Task<ProductDto> CreateAsync(...) { ... }
    
    [Authorize(ProductManagementPermissions.Edit)]
    public async Task<ProductDto> UpdateAsync(...) { ... }
    
    [Authorize(ProductManagementPermissions.Delete)]
    public async Task DeleteAsync(...) { ... }
}
```

### Exercise 4: Test Permissions

1. Tạo một user mới
2. Tạo một role mới (ví dụ: "ProductViewer")
3. Assign chỉ `ProductManagement.View` permission cho role
4. Assign role cho user
5. Đăng nhập với user đó
6. Test:
   - Có thể Get/GetList? ✅
   - Có thể Create? ❌ (should fail)
   - Có thể Update? ❌ (should fail)
   - Có thể Delete? ❌ (should fail)

---

## Tóm Tắt

### Key Concepts

1. **Permission System:**
   - Kiểm soát quyền truy cập
   - Security và access control

2. **Permission Definition:**
   - Constants class
   - PermissionDefinitionProvider
   - Hierarchy (Parent-Child)

3. **Authorization:**
   - `[Authorize]` attribute
   - Class level và Method level
   - Multiple permissions (OR)

4. **Permission Assignment:**
   - Qua UI (Permission Management)
   - Qua code (Seed data)

### Common Patterns

- **Permission Naming:** `GroupName.Action`
- **Hierarchy:** Parent permission → Child permissions
- **Class Level:** Default permission cho tất cả methods
- **Method Level:** Override với permission cụ thể

---

## Next Steps

Sau khi hiểu Permissions và Authorization, bạn sẽ học về:
- **Bài 9:** Entity Framework Configuration
- **Bài 10:** API Controllers

---

## Questions?

Nếu có câu hỏi, hãy hỏi mentor hoặc tham khảo:
- [ABP Permissions](https://docs.abp.io/en/abp/latest/Authorization)
- [ABP Permission Management](https://docs.abp.io/en/abp/latest/Modules/Permission-Management)
