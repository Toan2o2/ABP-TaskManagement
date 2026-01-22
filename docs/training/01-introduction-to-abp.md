# Bài 1: Giới Thiệu ABP Framework

## Mục Tiêu

Sau bài này, bạn sẽ:
- ✅ Hiểu ABP Framework là gì và tại sao sử dụng nó
- ✅ Biết các tính năng chính của ABP
- ✅ Hiểu kiến trúc Layered Architecture
- ✅ So sánh được ABP với các framework khác
- ✅ Biết các ABP modules phổ biến

## ABP Framework là gì?

**ABP Framework** (Application Boilerplate Framework) là một **open-source application framework** được xây dựng trên **ASP.NET Core** và **.NET**.

### Định Nghĩa Đơn Giản

ABP Framework cung cấp một **bộ khung (boilerplate)** sẵn có để xây dựng enterprise applications, giúp bạn:
- **Tiết kiệm thời gian:** Không cần viết lại code cơ bản
- **Best practices:** Áp dụng các pattern và practices tốt nhất
- **Tính nhất quán:** Code structure nhất quán trong toàn bộ dự án

### Tại Sao Sử Dụng ABP?

#### 1. **Tích Hợp Sẵn Nhiều Tính Năng**

Thay vì tự implement, ABP đã có sẵn:

| Tính Năng | Mô Tả | Lợi Ích |
|-----------|-------|---------|
| **Identity & User Management** | Quản lý users, roles, permissions | Không cần tự code authentication |
| **Multi-tenancy** | Hỗ trợ multi-tenant applications | Dễ dàng xây dựng SaaS apps |
| **Permission System** | Hệ thống phân quyền mạnh mẽ | Security tốt hơn |
| **Audit Logging** | Tự động log các thay đổi | Compliance và debugging |
| **Localization** | Đa ngôn ngữ | Dễ dàng mở rộng thị trường |
| **Background Jobs** | Xử lý jobs nền | Performance tốt hơn |

#### 2. **Layered Architecture**

ABP sử dụng **Layered Architecture** (Kiến trúc phân lớp):

```
┌─────────────────────────────────┐
│   Presentation Layer            │  ← UI (Angular, MVC, Blazor)
├─────────────────────────────────┤
│   Application Layer             │  ← Business Logic
├─────────────────────────────────┤
│   Domain Layer                  │  ← Business Entities
├─────────────────────────────────┤
│   Infrastructure Layer          │  ← Database, External Services
└─────────────────────────────────┘
```

**Lợi ích:**
- **Separation of Concerns:** Mỗi layer có trách nhiệm riêng
- **Testability:** Dễ test từng layer độc lập
- **Maintainability:** Dễ maintain và mở rộng
- **Reusability:** Có thể reuse code giữa các projects

#### 3. **Best Practices Built-in**

ABP áp dụng các best practices:
- **Repository Pattern:** Abstraction cho data access
- **Unit of Work:** Quản lý transactions
- **DTO Pattern:** Transfer data giữa layers
- **Dependency Injection:** Loose coupling
- **Domain Driven Design (DDD):** Tổ chức code theo domain

#### 4. **Developer Experience**

- **Code Generation:** ABP CLI giúp generate code
- **Hot Reload:** Development experience tốt
- **Documentation:** Tài liệu đầy đủ
- **Community:** Cộng đồng lớn và active

---

## So Sánh với Các Framework Khác

### ABP vs ASP.NET Core Thuần

| Aspect | ASP.NET Core Thuần | ABP Framework |
|--------|-------------------|--------------|
| **Setup Time** | Phải tự setup mọi thứ | Có sẵn boilerplate |
| **Identity** | Phải tự implement | Có sẵn Identity module |
| **Permissions** | Phải tự code | Có sẵn permission system |
| **Multi-tenancy** | Phải tự implement | Có sẵn multi-tenancy |
| **Learning Curve** | Dễ hơn (ít concepts) | Khó hơn (nhiều concepts) |
| **Flexibility** | Rất linh hoạt | Có structure rõ ràng |
| **Use Case** | Small apps, custom needs | Enterprise apps, standard features |

**Khi nào dùng ABP?**
- ✅ Xây dựng enterprise applications
- ✅ Cần nhiều tính năng standard (Identity, Permissions, etc.)
- ✅ Team lớn, cần structure nhất quán
- ✅ Muốn tiết kiệm thời gian

**Khi nào dùng ASP.NET Core thuần?**
- ✅ Small applications
- ✅ Cần custom hoàn toàn
- ✅ Learning purposes
- ✅ Microservices với specific needs

### ABP vs .NET MVC

| Aspect | .NET MVC | ABP Framework |
|--------|----------|---------------|
| **Architecture** | MVC pattern | Layered Architecture |
| **API** | Phải tự setup | Auto API Controllers |
| **Identity** | Phải tự implement | Có sẵn |
| **Modern** | Legacy approach | Modern approach |

---

## Kiến Trúc ABP Framework

### High-Level Architecture

```mermaid
graph TB
    subgraph "Client Applications"
        A[Web App - Angular]
        B[Mobile App]
        C[Desktop App]
    end
    
    subgraph "ABP Framework Backend"
        D[HttpApi.Host]
        E[Application Services]
        F[Domain Services]
        G[Repositories]
        H[(Database)]
    end
    
    A --> D
    B --> D
    C --> D
    D --> E
    E --> F
    E --> G
    F --> G
    G --> H
```

### Layered Architecture Chi Tiết

```
┌─────────────────────────────────────────────┐
│   Presentation Layer                        │
│   - Angular UI                              │
│   - MVC Controllers (optional)              │
│   - API Controllers                         │
├─────────────────────────────────────────────┤
│   Application Layer                         │
│   - Application Services                    │
│   - Business Logic                         │
│   - DTOs (Data Transfer Objects)           │
├─────────────────────────────────────────────┤
│   Domain Layer                              │
│   - Entities                                │
│   - Domain Services                         │
│   - Value Objects                           │
│   - Domain Events                           │
├─────────────────────────────────────────────┤
│   Infrastructure Layer                      │
│   - Entity Framework Core                   │
│   - Repositories                            │
│   - External Services                       │
└─────────────────────────────────────────────┘
```

---

## Các ABP Modules Phổ Biến

### 1. Identity Module

**Mục đích:** Quản lý users, roles, và authentication

**Tính năng:**
- User management (CRUD)
- Role management
- Password management
- Two-factor authentication
- External login providers (Google, Facebook, etc.)

**Trong dự án:**
- Sử dụng để quản lý users
- `AssignedUserId` trong `AppTask` reference đến Identity User

### 2. Permission Management Module

**Mục đích:** Hệ thống phân quyền

**Tính năng:**
- Define permissions
- Assign permissions to roles/users
- Check permissions trong code

**Trong dự án:**
- `TaskManagementPermissions` định nghĩa permissions cho Task Management
- `[Authorize(TaskManagementPermissions.Create)]` check permission

### 3. Multi-tenancy Module

**Mục đích:** Hỗ trợ multi-tenant applications

**Tính năng:**
- Tenant isolation
- Tenant-specific data
- Tenant management

**Trong dự án:**
- Có thể enable/disable multi-tenancy
- `MultiTenancyConsts.IsEnabled` trong `TaskManagementDomainModule`

### 4. Feature Management Module

**Mục đích:** Quản lý features (enable/disable)

**Tính năng:**
- Define features
- Enable/disable features per tenant
- Feature checks trong code

### 5. Setting Management Module

**Mục đích:** Quản lý application settings

**Tính năng:**
- Define settings
- Store settings (database, configuration)
- Settings per tenant/user

### 6. Audit Logging Module

**Mục đích:** Tự động log các thay đổi

**Tính năng:**
- Track entity changes
- Track user actions
- Audit trail

**Trong dự án:**
- `AppTask` kế thừa `AuditedAggregateRoot` → tự động track changes

### 7. Background Jobs Module

**Mục đích:** Xử lý background jobs

**Tính năng:**
- Queue jobs
- Retry failed jobs
- Scheduled jobs

---

## ABP trong Dự Án Acme.TaskManagement

### Các Modules Đang Sử Dụng

Trong dự án, chúng ta sử dụng:

1. **Identity Module:** Quản lý users
2. **Permission Management:** Phân quyền cho Task Management
3. **Multi-tenancy:** Có thể enable (hiện tại có thể đang tắt)
4. **Feature Management:** Quản lý features
5. **Setting Management:** Application settings
6. **Audit Logging:** Track changes
7. **OpenIddict:** Authentication/Authorization

### Cấu Trúc Dự Án

```
Acme.TaskManagement/
├── Domain.Shared/          # Shared constants, enums
├── Domain/                  # Business entities
├── Application.Contracts/    # Interfaces, DTOs
├── Application/            # Business logic
├── EntityFrameworkCore/    # Database access
├── HttpApi/                # API Controllers
└── HttpApi.Host/           # Host application
```

---

## Key Concepts trong ABP

### 1. Module System

ABP sử dụng **Module System** để organize code:

```csharp
[DependsOn(typeof(AbpIdentityModule))]
public class TaskManagementDomainModule : AbpModule
{
    // Module configuration
}
```

**Lợi ích:**
- Modular architecture
- Dependency management
- Reusability

### 2. Dependency Injection

ABP sử dụng DI container (Autofac):

```csharp
public class AppTaskService : TaskManagementAppService
{
    private readonly IRepository<AppTask, Guid> _taskRepository;
    
    public AppTaskService(IRepository<AppTask, Guid> taskRepository)
    {
        _taskRepository = taskRepository;  // Injected automatically
    }
}
```

### 3. Repository Pattern

ABP cung cấp generic repository:

```csharp
var task = await _taskRepository.GetAsync(id);
var tasks = await _taskRepository.GetListAsync();
await _taskRepository.InsertAsync(task);
```

### 4. Unit of Work

ABP tự động quản lý transactions:

```csharp
await _taskRepository.InsertAsync(task, autoSave: true);  // Auto save
```

### 5. Object Mapping

ABP sử dụng AutoMapper:

```csharp
var dto = ObjectMapper.Map<AppTask, AppTaskDto>(entity);
```

---

## ABP CLI

ABP cung cấp CLI tool để:

### Generate Code

```bash
abp generate-proxy -t ng -u https://localhost:44315
```

### Create New Module

```bash
abp new Acme.TaskManagement
```

### Add Package

```bash
abp add-package Volo.Abp.Identity
```

---

## Bài Tập Thực Hành

### Exercise 1: Khám Phá Dự Án

1. Mở solution `Acme.TaskManagement.sln`
2. Khám phá cấu trúc các projects:
   - Domain.Shared
   - Domain
   - Application.Contracts
   - Application
   - EntityFrameworkCore
   - HttpApi
   - HttpApi.Host

3. Trả lời:
   - Mỗi project có mục đích gì?
   - Project nào phụ thuộc vào project nào?

### Exercise 2: Tìm Hiểu Modules

1. Mở `TaskManagementDomainModule.cs`
2. Tìm các modules mà nó depends on
3. Tìm hiểu mỗi module làm gì:
   - `AbpIdentityDomainModule`
   - `AbpPermissionManagementDomainModule`
   - `AbpTenantManagementDomainModule`

### Exercise 3: So Sánh với ASP.NET Core Thuần

1. Tạo một ASP.NET Core Web API project mới (không dùng ABP)
2. So sánh:
   - Cấu trúc project
   - Code để implement Identity
   - Code để implement Permissions
   - Số lượng code cần viết

### Exercise 4: Đọc ABP Documentation

1. Truy cập: https://docs.abp.io/
2. Đọc:
   - [Getting Started](https://docs.abp.io/en/abp/latest/Getting-Started)
   - [Architecture](https://docs.abp.io/en/abp/latest/Architecture)
   - [Module System](https://docs.abp.io/en/abp/latest/Module-Development-Basics)

---

## Tóm Tắt

### Key Takeaways

1. **ABP Framework** là một application framework trên ASP.NET Core
2. **Lợi ích chính:**
   - Tiết kiệm thời gian (có sẵn boilerplate)
   - Best practices built-in
   - Layered Architecture
   - Nhiều modules tích hợp sẵn

3. **Kiến trúc:**
   - Layered Architecture
   - Module System
   - Dependency Injection
   - Repository Pattern

4. **Khi nào dùng ABP:**
   - Enterprise applications
   - Cần nhiều tính năng standard
   - Team lớn, cần structure nhất quán

### Common Questions

**Q: ABP có phải là một ORM không?**  
A: Không, ABP sử dụng Entity Framework Core làm ORM.

**Q: Có thể dùng ABP với database khác không?**  
A: Có, ABP hỗ trợ nhiều databases qua EF Core.

**Q: ABP có free không?**  
A: Có, ABP Framework là open-source và free. Có thêm ABP Commercial với nhiều tính năng hơn.

**Q: Có thể customize ABP không?**  
A: Có, ABP rất linh hoạt và có thể customize nhiều thứ.

---

## Next Steps

Sau khi hiểu tổng quan về ABP, bạn sẽ học về:
- **Bài 2:** Cấu Trúc Dự Án - Backend Layers (chi tiết từng layer)
- **Bài 3:** Dependency Injection và Module System
- **Bài 4:** Database và Entity Framework Core

---

## Questions?

Nếu có câu hỏi, hãy hỏi mentor hoặc tham khảo:
- [ABP Framework Documentation](https://docs.abp.io/)
- [ABP Getting Started](https://docs.abp.io/en/abp/latest/Getting-Started)
- [ABP Architecture](https://docs.abp.io/en/abp/latest/Architecture)
