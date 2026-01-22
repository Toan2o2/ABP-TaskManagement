# Bài 10: API Controllers

## Mục Tiêu

Sau bài này, bạn sẽ:
- ✅ Hiểu ABP Auto API Controllers
- ✅ Biết cách ABP tự động tạo controllers
- ✅ Hiểu Conventional Controllers
- ✅ Biết cách tạo custom controllers nếu cần
- ✅ Hiểu routing và API endpoints
- ✅ Biết cách test API với Swagger

## ABP Auto API Controllers

### Tự Động Tạo Controllers

ABP Framework có tính năng **Auto API Controllers** - tự động tạo REST API controllers từ Application Service interfaces.

**Lợi ích:**
- Không cần viết controller code
- Standard REST API endpoints
- Consistent API structure
- Less boilerplate code

### Cách Hoạt Động

```
Application Service Interface
    ↓
ABP Auto API Controller Generator
    ↓
REST API Endpoints
```

**Ví dụ:**
```csharp
// Application Service Interface
public interface IAppTaskAppService : ICrudAppService<...>
{
    Task<AppTaskDto> GetAsync(Guid id);
    Task<PagedResultDto<AppTaskDto>> GetListAsync(GetTaskListDto input);
    Task<AppTaskDto> CreateAsync(CreateTaskDto input);
    Task<AppTaskDto> UpdateAsync(Guid id, UpdateTaskDto input);
    Task DeleteAsync(Guid id);
}

// ABP tự động tạo:
// GET    /api/app/app-task/{id}
// GET    /api/app/app-task
// POST   /api/app/app-task
// PUT    /api/app/app-task/{id}
// DELETE /api/app/app-task/{id}
```

---

## Conventional Controllers Configuration

### Configuration trong HttpApi.Host Module

**File: `HttpApi.Host/TaskManagementHttpApiHostModule.cs`**

```csharp
private void ConfigureConventionalControllers()
{
    Configure<AbpAspNetCoreMvcOptions>(options =>
    {
        options.ConventionalControllers.Create(
            typeof(TaskManagementApplicationModule).Assembly
        );
    });
}
```

**Giải thích:**
- `ConventionalControllers.Create()`: Tạo controllers từ Application Services
- `typeof(TaskManagementApplicationModule).Assembly`: Scan assembly này
- Tự động tìm tất cả Application Service interfaces

### Routing Convention

**Naming Convention:**
- Interface: `IAppTaskAppService`
- Controller: `AppTaskController` (bỏ "I" và "AppService")
- Route: `/api/app/app-task` (kebab-case)

**Pattern:**
```
I{Name}AppService → {Name}Controller → /api/app/{name-kebab-case}
```

**Ví dụ:**
- `IAppTaskAppService` → `AppTaskController` → `/api/app/app-task`
- `IProductAppService` → `ProductController` → `/api/app/product`
- `IOrderManagementAppService` → `OrderManagementController` → `/api/app/order-management`

---

## API Endpoints Mapping

### CRUD Operations Mapping

| Application Service Method | HTTP Method | Route | Description |
|----------------------------|-------------|-------|-------------|
| `GetAsync(Guid id)` | GET | `/api/app/app-task/{id}` | Get single entity |
| `GetListAsync(GetTaskListDto input)` | GET | `/api/app/app-task` | Get list (with query params) |
| `CreateAsync(CreateTaskDto input)` | POST | `/api/app/app-task` | Create new entity |
| `UpdateAsync(Guid id, UpdateTaskDto input)` | PUT | `/api/app/app-task/{id}` | Update entity |
| `DeleteAsync(Guid id)` | DELETE | `/api/app/app-task/{id}` | Delete entity |

### Query Parameters

**GetListAsync với GetTaskListDto:**

```csharp
// Application Service
Task<PagedResultDto<AppTaskDto>> GetListAsync(GetTaskListDto input);

// GetTaskListDto
public class GetTaskListDto : PagedAndSortedResultRequestDto
{
    public TaskStatus? TaskStatus { get; set; }
    public Guid? AssignedUserId { get; set; }
    public string? Filter { get; set; }
    // Plus: SkipCount, MaxResultCount, Sorting from base class
}

// API Call
GET /api/app/app-task?taskStatus=0&assignedUserId=xxx&skipCount=0&maxResultCount=10&sorting=Title
```

---

## Custom Controllers

### Khi Nào Cần Custom Controller?

**Các trường hợp cần custom controller:**
1. **Custom endpoints:** Endpoints không phải CRUD
2. **File upload/download:** Handle files
3. **Custom response format:** Response không phải JSON
4. **Custom routing:** Routing khác với convention
5. **Multiple routes:** Một service có nhiều routes

### Tạo Custom Controller

**File: `HttpApi/Controllers/AppTaskController.cs`**

```csharp
using Acme.TaskManagement.AppTasks;
using Microsoft.AspNetCore.Mvc;
using Volo.Abp.AspNetCore.Mvc;

namespace Acme.TaskManagement.Controllers
{
    [Route("api/app/app-task")]
    public class AppTaskController : TaskManagementController
    {
        private readonly IAppTaskAppService _appTaskAppService;

        public AppTaskController(IAppTaskAppService appTaskAppService)
        {
            _appTaskAppService = appTaskAppService;
        }

        // Custom endpoint: Complete task
        [HttpPost("{id}/complete")]
        public async Task<AppTaskDto> CompleteAsync(Guid id)
        {
            // Custom logic
            var task = await _appTaskAppService.GetAsync(id);
            // ... complete task logic
            return task;
        }

        // Custom endpoint: Assign task
        [HttpPost("{id}/assign")]
        public async Task<AppTaskDto> AssignAsync(Guid id, [FromBody] AssignTaskDto input)
        {
            // Custom logic
            return await _appTaskAppService.UpdateAsync(id, input);
        }
    }
}
```

**Lưu ý:**
- Nếu tạo custom controller, ABP sẽ **không** tạo auto controller cho service đó
- Phải implement tất cả endpoints manually

### Base Controller

**File: `HttpApi/Controllers/TaskManagementController.cs`**

```csharp
using Volo.Abp.AspNetCore.Mvc;

namespace Acme.TaskManagement.Controllers
{
    public abstract class TaskManagementController : AbpControllerBase
    {
        // Base controller cho tất cả controllers
        // Có thể thêm common methods/properties ở đây
    }
}
```

**Lợi ích:**
- Common functionality
- Consistent base class
- Có thể inject common services

---

## API Response Format

### Success Response

**GetAsync:**
```json
{
  "id": "3fa85f64-5717-4562-b3fc-2c963f66afa6",
  "title": "Task Title",
  "description": "Task Description",
  "taskStatus": 0,
  "assignedUserId": "3fa85f64-5717-4562-b3fc-2c963f66afa6",
  "assignedUserName": "admin",
  "creationTime": "2024-01-01T00:00:00Z",
  "creatorId": "3fa85f64-5717-4562-b3fc-2c963f66afa6"
}
```

**GetListAsync:**
```json
{
  "items": [
    {
      "id": "...",
      "title": "...",
      ...
    }
  ],
  "totalCount": 100
}
```

### Error Response

**Authorization Error (403):**
```json
{
  "error": {
    "code": "Volo.Abp.Authorization:010001",
    "message": "Authorization failed! Given policy has not granted.",
    "details": "...",
    "data": {}
  }
}
```

**Validation Error (400):**
```json
{
  "error": {
    "code": "Volo.Abp.Validation:010001",
    "message": "One or more validation errors occurred.",
    "details": "...",
    "validationErrors": [
      {
        "message": "The Title field is required.",
        "members": ["title"]
      }
    ]
  }
}
```

---

## Testing API với Swagger

### Swagger UI

ABP tự động tạo Swagger UI:

**URL:** `https://localhost:44315/swagger`

### Sử Dụng Swagger

1. **Mở Swagger UI:**
   - Navigate to `/swagger`
   - Xem tất cả endpoints

2. **Test Endpoint:**
   - Click vào endpoint
   - Click "Try it out"
   - Fill parameters
   - Click "Execute"
   - Xem response

3. **Authentication:**
   - Click "Authorize" button
   - Enter token (nếu cần)
   - Test protected endpoints

### Swagger Configuration

**File: `HttpApi.Host/TaskManagementHttpApiHostModule.cs`**

```csharp
private static void ConfigureSwaggerServices(ServiceConfigurationContext context, IConfiguration configuration)
{
    context.Services.AddAbpSwaggerGenWithOAuth(
        configuration["AuthServer:Authority"]!,
        new Dictionary<string, string>
        {
            {"TaskManagement", "TaskManagement API"}
        },
        options =>
        {
            options.SwaggerDoc("v1", new OpenApiInfo 
            { 
                Title = "TaskManagement API", 
                Version = "v1" 
            });
            options.DocInclusionPredicate((docName, description) => true);
            options.CustomSchemaIds(type => type.FullName);
        });
}
```

---

## API Versioning (Optional)

### Configure API Versioning

```csharp
// In HttpApi.Host Module
Configure<AbpAspNetCoreMvcOptions>(options =>
{
    options.ConventionalControllers.Create(
        typeof(TaskManagementApplicationModule).Assembly,
        opts =>
        {
            opts.RootPath = "api";
            opts.RemoteServiceName = "Default";
            opts.TypePredicate = type => type.Name.EndsWith("AppService");
        }
    );
});
```

### Versioned Routes

```
/api/v1/app/app-task
/api/v2/app/app-task
```

---

## Best Practices

### 1. Sử Dụng Auto Controllers Khi Có Thể

✅ **Good:**
```csharp
// Chỉ cần Application Service Interface
public interface IAppTaskAppService : ICrudAppService<...>
{
    // ABP tự động tạo controller
}
```

❌ **Bad:**
```csharp
// Tạo controller manually khi không cần
[Route("api/app/app-task")]
public class AppTaskController : TaskManagementController
{
    // Manual implementation - không cần thiết
}
```

### 2. Custom Controller Chỉ Khi Cần

✅ **Good:**
```csharp
// Custom controller cho custom endpoints
[HttpPost("{id}/complete")]
public async Task<AppTaskDto> CompleteAsync(Guid id) { ... }
```

❌ **Bad:**
```csharp
// Custom controller chỉ để wrap Application Service
// → Không cần, dùng auto controller
```

### 3. Consistent Naming

✅ **Good:**
```csharp
IAppTaskAppService → AppTaskController → /api/app/app-task
IProductAppService → ProductController → /api/app/product
```

❌ **Bad:**
```csharp
ITaskService → TaskController → /api/tasks  // Inconsistent
```

### 4. Use DTOs, Not Entities

✅ **Good:**
```csharp
// Application Service returns DTO
Task<AppTaskDto> GetAsync(Guid id);
```

❌ **Bad:**
```csharp
// Controller returns Entity directly
Task<AppTask> GetAsync(Guid id);  // Expose Entity
```

---

## Bài Tập Thực Hành

### Exercise 1: Khám Phá Auto Controllers

1. Start application
2. Mở Swagger UI: `https://localhost:44315/swagger`
3. Tìm `AppTask` endpoints
4. Trả lời:
   - Có bao nhiêu endpoints?
   - Routes là gì?
   - HTTP methods là gì?

### Exercise 2: Test API Endpoints

1. **Get List:**
   ```
   GET /api/app/app-task?skipCount=0&maxResultCount=10
   ```

2. **Get Single:**
   ```
   GET /api/app/app-task/{id}
   ```

3. **Create:**
   ```
   POST /api/app/app-task
   Body: {
     "title": "Test Task",
     "description": "Test Description",
     "taskStatus": 0
   }
   ```

4. **Update:**
   ```
   PUT /api/app/app-task/{id}
   Body: {
     "title": "Updated Task",
     "taskStatus": 1
   }
   ```

5. **Delete:**
   ```
   DELETE /api/app/app-task/{id}
   ```

### Exercise 3: Tạo Custom Controller

Tạo custom controller cho Product với custom endpoint:

**Requirements:**
1. Custom endpoint: `POST /api/app/product/{id}/activate`
   - Activate product (set status to Active)

2. Custom endpoint: `POST /api/app/product/{id}/deactivate`
   - Deactivate product (set status to Inactive)

**Solution Template:**
```csharp
[Route("api/app/product")]
public class ProductController : TaskManagementController
{
    private readonly IProductAppService _productAppService;

    public ProductController(IProductAppService productAppService)
    {
        _productAppService = productAppService;
    }

    [HttpPost("{id}/activate")]
    public async Task<ProductDto> ActivateAsync(Guid id)
    {
        var product = await _productAppService.GetAsync(id);
        // Update status to Active
        var updateDto = new UpdateProductDto
        {
            Name = product.Name,
            Description = product.Description,
            Price = product.Price,
            Stock = product.Stock,
            Status = ProductStatus.Active,
            CategoryId = product.CategoryId
        };
        return await _productAppService.UpdateAsync(id, updateDto);
    }

    [HttpPost("{id}/deactivate")]
    public async Task<ProductDto> DeactivateAsync(Guid id)
    {
        // Similar to ActivateAsync but set Status to Inactive
    }
}
```

### Exercise 4: Verify API Response

1. Test các endpoints với Swagger
2. Verify response format:
   - Success response có đúng structure?
   - Error response có đúng format?
   - Validation errors có hiển thị đúng?

3. Test với different scenarios:
   - Valid request → Success
   - Invalid request → Validation error
   - Unauthorized request → 401/403
   - Not found → 404

---

## Tóm Tắt

### Key Concepts

1. **ABP Auto API Controllers:**
   - Tự động tạo controllers từ Application Services
   - Standard REST API endpoints
   - Less boilerplate code

2. **Conventional Controllers:**
   - Naming convention: `I{Name}AppService` → `{Name}Controller`
   - Routing convention: `/api/app/{name-kebab-case}`
   - Configure trong `AbpAspNetCoreMvcOptions`

3. **API Endpoints Mapping:**
   - `GetAsync(id)` → `GET /api/app/{name}/{id}`
   - `GetListAsync(input)` → `GET /api/app/{name}?params`
   - `CreateAsync(input)` → `POST /api/app/{name}`
   - `UpdateAsync(id, input)` → `PUT /api/app/{name}/{id}`
   - `DeleteAsync(id)` → `DELETE /api/app/{name}/{id}`

4. **Custom Controllers:**
   - Khi cần custom endpoints
   - Khi cần custom routing
   - Phải implement manually

5. **Swagger:**
   - Auto-generated API documentation
   - Interactive API testing
   - Authentication support

### Common Patterns

- **Use Auto Controllers:** Default choice
- **Custom Controllers:** Only when needed
- **Consistent Naming:** Follow conventions
- **DTOs, Not Entities:** Always return DTOs

---

## Next Steps

Sau khi hiểu API Controllers, bạn đã hoàn thành Phase 2: Backend Mastery! 🎉

Tiếp theo:
- **Phase 3:** Frontend Mastery (Angular + ABP)
- **Phase 4:** Integration & Practice

---

## Questions?

Nếu có câu hỏi, hãy hỏi mentor hoặc tham khảo:
- [ABP Auto API Controllers](https://docs.abp.io/en/abp/latest/API/Auto-API-Controllers)
- [ASP.NET Core Controllers](https://learn.microsoft.com/en-us/aspnet/core/mvc/controllers/)
