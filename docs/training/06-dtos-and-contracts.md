# Bài 6: DTOs và Application Contracts

## Mục Tiêu

Sau bài này, bạn sẽ:
- ✅ Hiểu DTO là gì và tại sao cần
- ✅ Biết các loại DTOs trong ABP
- ✅ Biết cách tạo DTOs cho CRUD operations
- ✅ Hiểu Application Service Interface
- ✅ Hiểu Object Mapping (AutoMapper)
- ✅ Biết cách design DTOs đúng cách

## DTO là gì?

### Định Nghĩa

**DTO (Data Transfer Object)** là một object dùng để **transfer data** giữa các layers, đặc biệt là giữa Application layer và Presentation layer.

### Tại Sao Cần DTO?

#### ❌ Không Dùng DTO (Expose Entity Trực Tiếp)

```csharp
// Bad: Return Entity directly
public async Task<AppTask> GetAsync(Guid id)
{
    return await _taskRepository.GetAsync(id);
}
```

**Vấn đề:**
- **Security:** Expose internal fields (navigation properties, etc.)
- **Performance:** Transfer data không cần thiết
- **Coupling:** Client phụ thuộc vào Entity structure
- **Flexibility:** Khó thay đổi Entity mà không ảnh hưởng API

#### ✅ Dùng DTO

```csharp
// Good: Return DTO
public async Task<AppTaskDto> GetAsync(Guid id)
{
    var entity = await _taskRepository.GetAsync(id);
    return ObjectMapper.Map<AppTask, AppTaskDto>(entity);
}
```

**Lợi ích:**
- **Security:** Chỉ expose data cần thiết
- **Performance:** Chỉ transfer data cần thiết
- **Decoupling:** Client không phụ thuộc Entity
- **Flexibility:** Có thể thay đổi Entity mà không ảnh hưởng API

---

## Các Loại DTOs trong ABP

### 1. EntityDto<TKey>

**Cơ bản nhất - chỉ có Primary Key:**

```csharp
public class ProductDto : EntityDto<Guid>
{
    public string Name { get; set; }
}
```

**Properties:**
- `Id` (TKey)

### 2. CreationAuditedEntityDto<TKey>

**Có Creation Audit:**

```csharp
public class ProductDto : CreationAuditedEntityDto<Guid>
{
    public string Name { get; set; }
}
```

**Properties:**
- `Id` (TKey)
- `CreationTime` (DateTime)
- `CreatorId` (Guid?)

### 3. AuditedEntityDto<TKey>

**Có Creation và Modification Audit:**

```csharp
public class ProductDto : AuditedEntityDto<Guid>
{
    public string Name { get; set; }
}
```

**Properties:**
- `Id` (TKey)
- `CreationTime` (DateTime)
- `CreatorId` (Guid?)
- `LastModificationTime` (DateTime?)
- `LastModifierId` (Guid?)

### 4. FullAuditedEntityDto<TKey>

**Có đầy đủ Audit + Soft Delete:**

```csharp
public class AppTaskDto : FullAuditedEntityDto<Guid>
{
    public string Title { get; set; }
}
```

**Properties:**
- `Id` (TKey)
- `CreationTime` (DateTime)
- `CreatorId` (Guid?)
- `LastModificationTime` (DateTime?)
- `LastModifierId` (Guid?)
- `IsDeleted` (bool)
- `DeletionTime` (DateTime?)
- `DeleterId` (Guid?)

**Đây là loại phổ biến nhất!**

---

## Ví Dụ: AppTask DTOs

### 1. AppTaskDto (Output DTO)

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
        public string? AssignedUserName { get; set; }  // Computed property
    }
}
```

**Giải thích:**
- `FullAuditedEntityDto<Guid>`: Có đầy đủ audit properties
- `AssignedUserName`: Computed property (không có trong Entity, được fill trong Application Service)

### 2. CreateTaskDto (Input DTO)

**File: `Application.Contracts/AppTasks/CreateTaskDto.cs`**

```csharp
using System;

namespace Acme.TaskManagement.AppTasks
{
    public class CreateTaskDto
    {
        public string Title { get; set; } = string.Empty;
        public string? Description { get; set; }
        public TaskStatus TaskStatus { get; set; } = TaskStatus.New;
        public Guid? AssignedUserId { get; set; }
    }
}
```

**Giải thích:**
- Không kế thừa base class (chỉ có input data)
- Default value: `TaskStatus = TaskStatus.New`
- Không có `Id` (sẽ được tạo tự động)

### 3. UpdateTaskDto (Input DTO)

**File: `Application.Contracts/AppTasks/UpdateTaskDto.cs`**

```csharp
using System;

namespace Acme.TaskManagement.AppTasks
{
    public class UpdateTaskDto
    {
        public string Title { get; set; } = string.Empty;
        public string? Description { get; set; }
        public TaskStatus TaskStatus { get; set; }
        public Guid? AssignedUserId { get; set; }
    }
}
```

**Giải thích:**
- Tương tự `CreateTaskDto` nhưng không có default values
- Không có `Id` (truyền qua parameter)

### 4. GetTaskListDto (Input DTO cho GetList)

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

**Giải thích:**
- `PagedAndSortedResultRequestDto`: Có sẵn pagination và sorting properties
  - `SkipCount` (int)
  - `MaxResultCount` (int)
  - `Sorting` (string)
- Filtering properties: `TaskStatus`, `AssignedUserId`, `Filter`

---

## Application Service Interface

### IAppTaskAppService

**File: `Application.Contracts/AppTasks/IAppTaskAppService.cs`**

```csharp
using System;
using Volo.Abp.Application.Services;

namespace Acme.TaskManagement.AppTasks
{
    public interface IAppTaskAppService : ICrudAppService<
        AppTaskDto,           // Output DTO
        Guid,                 // Primary key type
        GetTaskListDto,       // Input DTO for GetList
        CreateTaskDto,        // Input DTO for Create
        UpdateTaskDto>        // Input DTO for Update
    {
        // Có thể thêm custom methods nếu cần
    }
}
```

### ICrudAppService Interface

`ICrudAppService` cung cấp sẵn các methods:

```csharp
public interface ICrudAppService<
    TGetOutputDto,
    TKey,
    TGetListInput,
    TCreateInput,
    TUpdateInput>
{
    Task<TGetOutputDto> GetAsync(TKey id);
    Task<PagedResultDto<TGetOutputDto>> GetListAsync(TGetListInput input);
    Task<TGetOutputDto> CreateAsync(TCreateInput input);
    Task<TGetOutputDto> UpdateAsync(TKey id, TUpdateInput input);
    Task DeleteAsync(TKey id);
}
```

**Lợi ích:**
- Không cần implement lại CRUD methods
- Standard interface
- ABP tự động tạo API controllers

---

## Object Mapping (AutoMapper)

### AutoMapper là gì?

**AutoMapper** là một library tự động map properties giữa objects có cùng tên.

### Configuration

**File: `Application/TaskManagementApplicationAutoMapperProfile.cs`**

```csharp
using Acme.TaskManagement.AppTasks;
using AutoMapper;

namespace Acme.TaskManagement;

public class TaskManagementApplicationAutoMapperProfile : Profile
{
    public TaskManagementApplicationAutoMapperProfile()
    {
        // Map Entity → DTO
        CreateMap<AppTask, AppTaskDto>();
        
        // Map CreateDto → Entity
        CreateMap<CreateTaskDto, AppTask>();
        
        // Map UpdateDto → Entity
        CreateMap<UpdateTaskDto, AppTask>();
    }
}
```

### Sử Dụng trong Application Service

```csharp
public class AppTaskService : TaskManagementAppService
{
    // Map Entity → DTO
    public async Task<AppTaskDto> GetAsync(Guid id)
    {
        var entity = await _taskRepository.GetAsync(id);
        var dto = ObjectMapper.Map<AppTask, AppTaskDto>(entity);
        return dto;
    }
    
    // Map DTO → Entity
    public async Task<AppTaskDto> CreateAsync(CreateTaskDto input)
    {
        var entity = ObjectMapper.Map<CreateTaskDto, AppTask>(input);
        entity = await _taskRepository.InsertAsync(entity);
        var dto = ObjectMapper.Map<AppTask, AppTaskDto>(entity);
        return dto;
    }
    
    // Map UpdateDto → Existing Entity
    public async Task<AppTaskDto> UpdateAsync(Guid id, UpdateTaskDto input)
    {
        var entity = await _taskRepository.GetAsync(id);
        ObjectMapper.Map(input, entity);  // Map to existing entity
        entity = await _taskRepository.UpdateAsync(entity);
        var dto = ObjectMapper.Map<AppTask, AppTaskDto>(entity);
        return dto;
    }
}
```

### Custom Mapping

Nếu cần custom mapping:

```csharp
CreateMap<AppTask, AppTaskDto>()
    .ForMember(dest => dest.AssignedUserName, opt => opt.Ignore());  // Ignore property

CreateMap<CreateTaskDto, AppTask>()
    .ForMember(dest => dest.Id, opt => opt.Ignore());  // Ignore Id (auto-generated)
```

---

## Design DTOs Đúng Cách

### 1. Output DTO (AppTaskDto)

**Nguyên tắc:**
- Kế thừa base class phù hợp (`FullAuditedEntityDto`)
- Chỉ include properties cần expose
- Có thể có computed properties (không có trong Entity)

```csharp
public class AppTaskDto : FullAuditedEntityDto<Guid>
{
    // Business properties
    public string Title { get; set; } = string.Empty;
    public string? Description { get; set; }
    public TaskStatus TaskStatus { get; set; }
    
    // Foreign key
    public Guid? AssignedUserId { get; set; }
    
    // Computed property (filled in Application Service)
    public string? AssignedUserName { get; set; }
}
```

### 2. Create DTO

**Nguyên tắc:**
- Không kế thừa base class
- Không có `Id` (auto-generated)
- Có default values nếu cần
- Validation attributes

```csharp
public class CreateTaskDto
{
    [Required]
    [StringLength(256)]
    public string Title { get; set; } = string.Empty;
    
    [StringLength(1000)]
    public string? Description { get; set; }
    
    public TaskStatus TaskStatus { get; set; } = TaskStatus.New;
    
    public Guid? AssignedUserId { get; set; }
}
```

### 3. Update DTO

**Nguyên tắc:**
- Tương tự Create DTO
- Không có default values
- Không có `Id` (truyền qua parameter)

```csharp
public class UpdateTaskDto
{
    [Required]
    [StringLength(256)]
    public string Title { get; set; } = string.Empty;
    
    [StringLength(1000)]
    public string? Description { get; set; }
    
    public TaskStatus TaskStatus { get; set; }
    
    public Guid? AssignedUserId { get; set; }
}
```

### 4. GetList DTO

**Nguyên tắc:**
- Kế thừa `PagedAndSortedResultRequestDto`
- Filtering properties (nullable)
- Sorting properties (nếu cần custom)

```csharp
public class GetTaskListDto : PagedAndSortedResultRequestDto
{
    // Filtering
    public TaskStatus? TaskStatus { get; set; }
    public Guid? AssignedUserId { get; set; }
    public string? Filter { get; set; }
    
    // Pagination và Sorting từ base class:
    // - SkipCount
    // - MaxResultCount
    // - Sorting
}
```

---

## Validation Attributes

### Data Annotations

```csharp
using System.ComponentModel.DataAnnotations;

public class CreateTaskDto
{
    [Required(ErrorMessage = "Title is required")]
    [StringLength(256, ErrorMessage = "Title cannot exceed 256 characters")]
    public string Title { get; set; } = string.Empty;
    
    [StringLength(1000)]
    public string? Description { get; set; }
    
    [Range(0, 2, ErrorMessage = "Invalid task status")]
    public TaskStatus TaskStatus { get; set; } = TaskStatus.New;
    
    [EmailAddress]
    public string? Email { get; set; }
    
    [Range(0, double.MaxValue, ErrorMessage = "Price must be positive")]
    public decimal Price { get; set; }
}
```

**Common Attributes:**
- `[Required]` - Required field
- `[StringLength(max)]` - Max length
- `[Range(min, max)]` - Value range
- `[EmailAddress]` - Email format
- `[Url]` - URL format
- `[RegularExpression]` - Custom pattern

---

## Best Practices

### 1. Luôn Dùng DTOs, Không Expose Entities

✅ **Good:**
```csharp
public async Task<AppTaskDto> GetAsync(Guid id)
{
    var entity = await _taskRepository.GetAsync(id);
    return ObjectMapper.Map<AppTask, AppTaskDto>(entity);
}
```

❌ **Bad:**
```csharp
public async Task<AppTask> GetAsync(Guid id)
{
    return await _taskRepository.GetAsync(id);  // Expose Entity
}
```

### 2. Tách Riêng Create và Update DTOs

✅ **Good:**
```csharp
public class CreateTaskDto { ... }
public class UpdateTaskDto { ... }
```

❌ **Bad:**
```csharp
public class TaskDto  // Dùng chung cho cả Create và Update
{
    public Guid? Id { get; set; }  // Nullable để phân biệt
}
```

**Lý do:**
- Create và Update có requirements khác nhau
- Dễ maintain và validate

### 3. Sử Dụng Base Classes Phù Hợp

✅ **Good:**
```csharp
public class AppTaskDto : FullAuditedEntityDto<Guid>
{
    // Có đầy đủ audit properties
}
```

❌ **Bad:**
```csharp
public class AppTaskDto : EntityDto<Guid>
{
    // Thiếu audit properties
    public DateTime CreationTime { get; set; }  // Manual
}
```

### 4. Validation Attributes

✅ **Good:**
```csharp
[Required]
[StringLength(256)]
public string Title { get; set; } = string.Empty;
```

❌ **Bad:**
```csharp
public string Title { get; set; }  // No validation
```

### 5. Computed Properties

✅ **Good:**
```csharp
public class AppTaskDto : FullAuditedEntityDto<Guid>
{
    public Guid? AssignedUserId { get; set; }
    public string? AssignedUserName { get; set; }  // Computed, filled in service
}
```

**Lưu ý:** Computed properties không được map tự động, phải fill manually trong Application Service.

---

## Bài Tập Thực Hành

### Exercise 1: Phân Tích DTOs

1. Mở các DTO files:
   - `AppTaskDto.cs`
   - `CreateTaskDto.cs`
   - `UpdateTaskDto.cs`
   - `GetTaskListDto.cs`

2. Trả lời:
   - Tại sao `AppTaskDto` kế thừa `FullAuditedEntityDto`?
   - Tại sao `CreateTaskDto` và `UpdateTaskDto` không kế thừa base class?
   - `GetTaskListDto` kế thừa gì? Tại sao?
   - `AssignedUserName` có trong Entity không? Tại sao có trong DTO?

### Exercise 2: Tạo Product DTOs

Tạo DTOs cho `Product` entity (từ Bài 5):

**Requirements:**
1. `ProductDto` (Output)
   - Kế thừa `FullAuditedEntityDto<Guid>`
   - Properties: Name, Description, Price, Stock, Status, CategoryId, CategoryName (computed)

2. `CreateProductDto` (Input)
   - Properties: Name (required, max 256), Description (optional, max 1000), Price (required, > 0), Stock (required, >= 0), Status, CategoryId (optional)
   - Validation attributes

3. `UpdateProductDto` (Input)
   - Tương tự CreateProductDto nhưng không có default values

4. `GetProductListDto` (Input for GetList)
   - Kế thừa `PagedAndSortedResultRequestDto`
   - Filtering: Status, CategoryId, MinPrice, MaxPrice, Filter (search name/description)

**Solution Template:**
```csharp
// ProductDto.cs
public class ProductDto : FullAuditedEntityDto<Guid>
{
    public string Name { get; set; } = string.Empty;
    public string? Description { get; set; }
    public decimal Price { get; set; }
    public int Stock { get; set; }
    public ProductStatus Status { get; set; }
    public Guid? CategoryId { get; set; }
    public string? CategoryName { get; set; }  // Computed
}

// CreateProductDto.cs
public class CreateProductDto
{
    [Required]
    [StringLength(256)]
    public string Name { get; set; } = string.Empty;
    
    [StringLength(1000)]
    public string? Description { get; set; }
    
    [Required]
    [Range(0.01, double.MaxValue)]
    public decimal Price { get; set; }
    
    [Required]
    [Range(0, int.MaxValue)]
    public int Stock { get; set; }
    
    public ProductStatus Status { get; set; } = ProductStatus.Draft;
    
    public Guid? CategoryId { get; set; }
}

// UpdateProductDto.cs - Similar to CreateProductDto but no defaults

// GetProductListDto.cs
public class GetProductListDto : PagedAndSortedResultRequestDto
{
    public ProductStatus? Status { get; set; }
    public Guid? CategoryId { get; set; }
    public decimal? MinPrice { get; set; }
    public decimal? MaxPrice { get; set; }
    public string? Filter { get; set; }
}
```

### Exercise 3: Tạo Application Service Interface

Tạo `IProductAppService`:

```csharp
public interface IProductAppService : ICrudAppService<
    ProductDto,
    Guid,
    GetProductListDto,
    CreateProductDto,
    UpdateProductDto>
{
    // Có thể thêm custom methods nếu cần
}
```

### Exercise 4: Configure AutoMapper

Thêm mappings vào `TaskManagementApplicationAutoMapperProfile`:

```csharp
public class TaskManagementApplicationAutoMapperProfile : Profile
{
    public TaskManagementApplicationAutoMapperProfile()
    {
        // Existing mappings
        CreateMap<AppTask, AppTaskDto>();
        CreateMap<CreateTaskDto, AppTask>();
        CreateMap<UpdateTaskDto, AppTask>();
        
        // Product mappings
        CreateMap<Product, ProductDto>();
        CreateMap<CreateProductDto, Product>();
        CreateMap<UpdateProductDto, Product>();
    }
}
```

---

## Tóm Tắt

### Key Concepts

1. **DTO (Data Transfer Object):**
   - Transfer data giữa layers
   - Security, Performance, Decoupling

2. **DTO Types:**
   - `EntityDto<TKey>` - Basic
   - `CreationAuditedEntityDto<TKey>` - Creation audit
   - `AuditedEntityDto<TKey>` - Creation + Modification audit
   - `FullAuditedEntityDto<TKey>` - Full audit + Soft delete (recommended)

3. **Input DTOs:**
   - `CreateDto` - For creation
   - `UpdateDto` - For update
   - `GetListDto` - For list (kế thừa `PagedAndSortedResultRequestDto`)

4. **Application Service Interface:**
   - `ICrudAppService` - Standard CRUD interface
   - Generic parameters: OutputDto, Key, GetListInput, CreateInput, UpdateInput

5. **Object Mapping:**
   - AutoMapper tự động map properties cùng tên
   - Configure trong `*AutoMapperProfile`

### Common Patterns

- **Output DTO:** Kế thừa `FullAuditedEntityDto<TKey>`
- **Create DTO:** Không kế thừa, có default values
- **Update DTO:** Không kế thừa, không có default values
- **GetList DTO:** Kế thừa `PagedAndSortedResultRequestDto`
- **Validation:** Data Annotations

---

## Next Steps

Sau khi tạo DTOs và Contracts, bạn sẽ học về:
- **Bài 7:** Application Services - Business Logic (implement CRUD operations)

---

## Questions?

Nếu có câu hỏi, hãy hỏi mentor hoặc tham khảo:
- [ABP DTOs](https://docs.abp.io/en/abp/latest/Data-Transfer-Objects)
- [ABP Application Services](https://docs.abp.io/en/abp/latest/Application-Services)
- [AutoMapper Documentation](https://docs.automapper.org/)
