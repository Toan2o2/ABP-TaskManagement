# Bài 3: Dependency Injection và Module System

## Mục Tiêu

Sau bài này, bạn sẽ:
- ✅ Hiểu Dependency Injection là gì và tại sao cần
- ✅ Hiểu cách ABP sử dụng DI
- ✅ Hiểu Module System trong ABP
- ✅ Biết cách register services trong modules
- ✅ Biết cách inject dependencies vào services

## Dependency Injection là gì?

### Định Nghĩa

**Dependency Injection (DI)** là một design pattern cho phép:
- **Loose Coupling:** Giảm sự phụ thuộc giữa các classes
- **Testability:** Dễ dàng test bằng cách inject mock objects
- **Maintainability:** Dễ maintain và thay đổi

### Ví Dụ Đơn Giản

#### ❌ Không Dùng DI (Tight Coupling)

```csharp
public class AppTaskService
{
    private readonly TaskRepository _repository;
    
    public AppTaskService()
    {
        _repository = new TaskRepository();  // Hard dependency
    }
}
```

**Vấn đề:**
- Khó test (không thể inject mock)
- Khó thay đổi implementation
- Tight coupling

#### ✅ Dùng DI (Loose Coupling)

```csharp
public class AppTaskService
{
    private readonly IRepository<AppTask, Guid> _repository;
    
    public AppTaskService(IRepository<AppTask, Guid> repository)
    {
        _repository = repository;  // Injected dependency
    }
}
```

**Lợi ích:**
- Dễ test (có thể inject mock)
- Dễ thay đổi implementation
- Loose coupling

---

## Dependency Injection trong ABP

### DI Container

ABP sử dụng **Autofac** làm DI container (thay vì built-in .NET DI).

**Tại sao Autofac?**
- Mạnh mẽ hơn built-in DI
- Hỗ trợ property injection
- Hỗ trợ interceptor
- Performance tốt hơn

### Cách ABP Register Services

ABP tự động register services theo **conventions**:

#### 1. Application Services

```csharp
public class AppTaskService : TaskManagementAppService, IAppTaskAppService
{
    // Tự động registered
}
```

**Convention:**
- Class implement interface → Auto-registered
- Lifetime: **Transient** (mới mỗi lần request)

#### 2. Repositories

```csharp
public class AppTaskService
{
    private readonly IRepository<AppTask, Guid> _taskRepository;
    
    public AppTaskService(IRepository<AppTask, Guid> taskRepository)
    {
        _taskRepository = taskRepository;  // Auto-registered by ABP
    }
}
```

**Convention:**
- `IRepository<TEntity, TKey>` → Auto-registered
- Lifetime: **Transient**

#### 3. Domain Services

```csharp
public class TaskDomainService : DomainService
{
    // Tự động registered
}
```

**Convention:**
- Class kế thừa `DomainService` → Auto-registered
- Lifetime: **Transient**

---

## Module System trong ABP

### Module là gì?

**Module** là một đơn vị tổ chức code trong ABP. Mỗi layer có một module:

```
Domain.Shared → TaskManagementDomainSharedModule
Domain → TaskManagementDomainModule
Application.Contracts → TaskManagementApplicationContractsModule
Application → TaskManagementApplicationModule
EntityFrameworkCore → TaskManagementEntityFrameworkCoreModule
HttpApi → TaskManagementHttpApiModule
HttpApi.Host → TaskManagementHttpApiHostModule
```

### Module Class Structure

Mỗi module kế thừa từ `AbpModule`:

```csharp
[DependsOn(typeof(AbpIdentityModule))]
public class TaskManagementDomainModule : AbpModule
{
    public override void ConfigureServices(ServiceConfigurationContext context)
    {
        // Register services here
    }
    
    public override void OnApplicationInitialization(ApplicationInitializationContext context)
    {
        // Application startup code
    }
}
```

### Module Dependencies

Modules có thể phụ thuộc vào nhau:

```csharp
[DependsOn(
    typeof(TaskManagementDomainSharedModule),
    typeof(AbpIdentityDomainModule),
    typeof(AbpPermissionManagementDomainModule)
)]
public class TaskManagementDomainModule : AbpModule
{
    // ...
}
```

**Giải thích:**
- `DependsOn` attribute định nghĩa dependencies
- ABP sẽ load modules theo thứ tự dependency

---

## Ví Dụ Trong Dự Án

### 1. Domain Module

**File: `Domain/TaskManagementDomainModule.cs`**

```csharp
[DependsOn(
    typeof(TaskManagementDomainSharedModule),
    typeof(AbpIdentityDomainModule),
    typeof(AbpPermissionManagementDomainModule),
    // ... other modules
)]
public class TaskManagementDomainModule : AbpModule
{
    public override void ConfigureServices(ServiceConfigurationContext context)
    {
        // Configure localization
        Configure<AbpLocalizationOptions>(options =>
        {
            options.Languages.Add(new LanguageInfo("en", "en", "English"));
            options.Languages.Add(new LanguageInfo("vi", "vi", "Tiếng Việt"));
        });
        
        // Configure multi-tenancy
        Configure<AbpMultiTenancyOptions>(options =>
        {
            options.IsEnabled = MultiTenancyConsts.IsEnabled;
        });
    }
}
```

**Giải thích:**
- `ConfigureServices`: Nơi register và configure services
- `Configure<T>`: Configure options cho ABP modules

### 2. Application Module

**File: `Application/TaskManagementApplicationModule.cs`**

```csharp
[DependsOn(
    typeof(TaskManagementDomainModule),
    typeof(TaskManagementApplicationContractsModule),
    typeof(AbpIdentityApplicationModule),
    // ... other modules
)]
public class TaskManagementApplicationModule : AbpModule
{
    public override void ConfigureServices(ServiceConfigurationContext context)
    {
        // Configure AutoMapper
        Configure<AbpAutoMapperOptions>(options =>
        {
            options.AddMaps<TaskManagementApplicationModule>();
        });
    }
}
```

**Giải thích:**
- `AddMaps<T>`: Tự động scan và register AutoMapper profiles

### 3. HttpApi.Host Module

**File: `HttpApi.Host/TaskManagementHttpApiHostModule.cs`**

```csharp
[DependsOn(
    typeof(TaskManagementHttpApiModule),
    typeof(TaskManagementApplicationModule),
    typeof(TaskManagementEntityFrameworkCoreModule),
    // ... other modules
)]
public class TaskManagementHttpApiHostModule : AbpModule
{
    public override void ConfigureServices(ServiceConfigurationContext context)
    {
        // Configure authentication
        ConfigureAuthentication(context);
        
        // Configure CORS
        ConfigureCors(context, configuration);
        
        // Configure Swagger
        ConfigureSwaggerServices(context, configuration);
    }
    
    public override void OnApplicationInitialization(ApplicationInitializationContext context)
    {
        var app = context.GetApplicationBuilder();
        
        // Configure middleware pipeline
        app.UseRouting();
        app.UseCors();
        app.UseAuthentication();
        app.UseAuthorization();
        app.UseSwagger();
        // ...
    }
}
```

**Giải thích:**
- `ConfigureServices`: Register services
- `OnApplicationInitialization`: Configure middleware pipeline

---

## Service Registration Patterns

### 1. Convention-Based Registration

ABP tự động register theo conventions:

```csharp
// Application Service - Auto-registered
public class AppTaskService : TaskManagementAppService, IAppTaskAppService
{
    // ...
}

// Domain Service - Auto-registered
public class TaskDomainService : DomainService
{
    // ...
}
```

### 2. Manual Registration

Nếu cần register manually:

```csharp
public override void ConfigureServices(ServiceConfigurationContext context)
{
    context.Services.AddTransient<IMyService, MyService>();
    context.Services.AddSingleton<IMySingletonService, MySingletonService>();
    context.Services.AddScoped<IMyScopedService, MyScopedService>();
}
```

### 3. Options Pattern

Configure options:

```csharp
public override void ConfigureServices(ServiceConfigurationContext context)
{
    Configure<AbpLocalizationOptions>(options =>
    {
        options.Languages.Add(new LanguageInfo("en", "en", "English"));
    });
}
```

---

## Service Lifetimes

### 1. Transient

**Tạo mới mỗi lần request:**

```csharp
// Application Services mặc định là Transient
public class AppTaskService : TaskManagementAppService
{
    // Mới mỗi lần inject
}
```

**Khi nào dùng:**
- Stateless services
- Application Services
- Repositories

### 2. Scoped

**Một instance per request:**

```csharp
context.Services.AddScoped<IMyService, MyService>();
```

**Khi nào dùng:**
- DbContext (mặc định)
- Services cần state trong một request

### 3. Singleton

**Một instance cho toàn bộ application:**

```csharp
context.Services.AddSingleton<IMyService, MyService>();
```

**Khi nào dùng:**
- Configuration services
- Cache services
- Services không có state

---

## Dependency Injection trong Practice

### Ví Dụ: AppTaskService

```csharp
[Authorize(TaskManagementPermissions.Default)]
public class AppTaskService : TaskManagementAppService, IAppTaskAppService
{
    // 1. Repository injection
    private readonly IRepository<AppTask, Guid> _taskRepository;
    
    // 2. Other service injection
    private readonly IIdentityUserRepository _identityUserRepository;
    
    // 3. Constructor injection
    public AppTaskService(
        IRepository<AppTask, Guid> taskRepository,
        IIdentityUserRepository identityUserRepository)
    {
        _taskRepository = taskRepository;
        _identityUserRepository = identityUserRepository;
    }
    
    // 4. Use injected services
    public async Task<AppTaskDto> GetAsync(Guid id)
    {
        var entity = await _taskRepository.GetAsync(id);
        // ...
    }
}
```

**Giải thích:**
1. **Declare dependencies:** Khai báo private readonly fields
2. **Constructor injection:** Inject qua constructor
3. **Use dependencies:** Sử dụng trong methods

### Ví Dụ: Angular Component

Trong Angular, cũng sử dụng DI:

```typescript
@Component({...})
export class TaskComponent {
  // Constructor injection
  constructor(
    public readonly list: ListService,
    private taskService: AppTaskService,
    private fb: FormBuilder,
    private confirmation: ConfirmationService
  ) {}
}
```

---

## Module Loading Order

ABP load modules theo thứ tự dependency:

```
1. TaskManagementDomainSharedModule (no dependencies)
   ↓
2. AbpIdentityDomainModule
   ↓
3. TaskManagementDomainModule (depends on above)
   ↓
4. TaskManagementApplicationContractsModule
   ↓
5. TaskManagementApplicationModule
   ↓
6. TaskManagementEntityFrameworkCoreModule
   ↓
7. TaskManagementHttpApiModule
   ↓
8. TaskManagementHttpApiHostModule (entry point)
```

**Quy tắc:**
- Dependencies được load trước
- Circular dependencies không được phép
- ABP tự động resolve dependencies

---

## Best Practices

### 1. Always Use Interfaces

✅ **Good:**
```csharp
public class AppTaskService
{
    private readonly IRepository<AppTask, Guid> _repository;
}
```

❌ **Bad:**
```csharp
public class AppTaskService
{
    private readonly TaskRepository _repository;  // Concrete class
}
```

### 2. Constructor Injection

✅ **Good:**
```csharp
public class AppTaskService
{
    private readonly IRepository<AppTask, Guid> _repository;
    
    public AppTaskService(IRepository<AppTask, Guid> repository)
    {
        _repository = repository;
    }
}
```

❌ **Bad:**
```csharp
public class AppTaskService
{
    private readonly IRepository<AppTask, Guid> _repository;
    
    public AppTaskService()
    {
        _repository = ServiceProvider.GetService<IRepository<AppTask, Guid>>();  // Service Locator anti-pattern
    }
}
```

### 3. Don't Store ServiceProvider

❌ **Bad:**
```csharp
public class AppTaskService
{
    private readonly IServiceProvider _serviceProvider;
    
    public AppTaskService(IServiceProvider serviceProvider)
    {
        _serviceProvider = serviceProvider;
    }
}
```

**Lý do:** Service Locator anti-pattern, khó test và maintain

### 4. Use Appropriate Lifetime

- **Transient:** Stateless services
- **Scoped:** Per-request services
- **Singleton:** Configuration, cache

---

## Bài Tập Thực Hành

### Exercise 1: Trace Dependency Injection

1. Mở `AppTaskService.cs`
2. Tìm tất cả dependencies được inject
3. Trace xem mỗi dependency được register ở đâu:
   - `IRepository<AppTask, Guid>` → ABP auto-register
   - `IIdentityUserRepository` → ABP Identity module

### Exercise 2: Hiểu Module Dependencies

1. Mở `TaskManagementHttpApiHostModule.cs`
2. Liệt kê tất cả modules mà nó depends on
3. Vẽ dependency graph (cây phụ thuộc)

### Exercise 3: Tạo Service Mới

Tạo một service mới và inject vào `AppTaskService`:

1. **Tạo interface:**
```csharp
public interface IEmailService
{
    Task SendEmailAsync(string to, string subject, string body);
}
```

2. **Implement:**
```csharp
public class EmailService : IEmailService, ITransientDependency
{
    public async Task SendEmailAsync(string to, string subject, string body)
    {
        // Implementation
    }
}
```

3. **Inject vào AppTaskService:**
```csharp
public class AppTaskService : TaskManagementAppService
{
    private readonly IEmailService _emailService;
    
    public AppTaskService(..., IEmailService emailService)
    {
        _emailService = emailService;
    }
}
```

4. **Test:** Verify service được inject đúng

### Exercise 4: Module Configuration

1. Mở `TaskManagementDomainModule.cs`
2. Tìm hiểu các configurations:
   - `AbpLocalizationOptions`
   - `AbpMultiTenancyOptions`
3. Thử thêm một language mới vào localization options

---

## Tóm Tắt

### Key Concepts

1. **Dependency Injection:**
   - Loose coupling
   - Testability
   - Maintainability

2. **Module System:**
   - Organize code
   - Manage dependencies
   - Configure services

3. **Service Registration:**
   - Convention-based (auto)
   - Manual registration
   - Options pattern

4. **Service Lifetimes:**
   - Transient: Mới mỗi lần
   - Scoped: Per request
   - Singleton: Application-wide

### Common Patterns

- **Constructor Injection:** Inject qua constructor
- **Interface-based:** Luôn dùng interfaces
- **Convention-based:** ABP auto-register theo conventions

---

## Next Steps

Sau khi hiểu DI và Module System, bạn sẽ học về:
- **Bài 4:** Database và Entity Framework Core
- **Bài 5:** Tạo Entity và Domain Model

---

## Questions?

Nếu có câu hỏi, hãy hỏi mentor hoặc tham khảo:
- [ABP Dependency Injection](https://docs.abp.io/en/abp/latest/Dependency-Injection)
- [ABP Module System](https://docs.abp.io/en/abp/latest/Module-Development-Basics)
- [.NET Dependency Injection](https://learn.microsoft.com/en-us/dotnet/core/extensions/dependency-injection)
