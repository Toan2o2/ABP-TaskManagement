---
phase: planning
title: Chi Tiết Kế Hoạch Training - ABP Framework & Angular
description: Kế hoạch training chi tiết từ cơ bản đến nâng cao cho thực tập sinh
---

# Chi Tiết Kế Hoạch Training - ABP Framework & Angular

## Tổng Quan

**Mục tiêu:** Giúp thực tập sinh hiểu rõ cấu trúc dự án Acme.TaskManagement và có khả năng tự tạo một dự án mới tương tự.

**Thời gian:** 2-3 tuần (part-time) hoặc 1 tuần (full-time)

**Phương pháp:** 
- Lý thuyết kết hợp thực hành
- Mỗi bài có ví dụ code từ dự án thực tế
- Bài tập thực hành sau mỗi module
- Project cuối khóa: Tạo một feature mới hoàn chỉnh

---

## Milestones

- [ ] **Milestone 1: Foundation (Tuần 1)** - Hiểu kiến trúc và cấu trúc dự án
- [ ] **Milestone 2: Backend Mastery (Tuần 2)** - Thành thạo ABP Backend
- [ ] **Milestone 3: Frontend Mastery (Tuần 2-3)** - Thành thạo Angular + ABP
- [ ] **Milestone 4: Integration & Practice (Tuần 3)** - Tạo feature mới hoàn chỉnh

---

## Task Breakdown

### PHASE 1: FOUNDATION - Hiểu Kiến Trúc ABP (Tuần 1)

#### Bài 1: Giới Thiệu ABP Framework
**Mục tiêu:** Hiểu ABP là gì, tại sao dùng ABP, và kiến trúc tổng quan

**Nội dung:**
- ABP Framework là gì? Lợi ích và use cases
- Kiến trúc Layered Architecture của ABP
- So sánh với các framework khác (ASP.NET Core thuần, .NET MVC)
- Tổng quan về các ABP modules (Identity, Permission, Multi-tenancy, etc.)

**Thực hành:**
- [ ] Khám phá cấu trúc thư mục của dự án
- [ ] Đọc ABP official documentation về architecture
- [ ] Vẽ sơ đồ kiến trúc của dự án hiện tại

**Tài liệu tham khảo:**
- `docs/ai/design/architecture-overview.md` (sẽ tạo)
- ABP Documentation: https://docs.abp.io/

**Thời gian:** 2-3 giờ

---

#### Bài 2: Cấu Trúc Dự Án - Backend Layers
**Mục tiêu:** Hiểu rõ từng layer trong backend và mục đích của chúng

**Nội dung:**
1. **Domain Layer** (`Acme.TaskManagement.Domain`)
   - Entities và Domain Models
   - Domain Services
   - Value Objects
   - Domain Events
   - Ví dụ: `AppTask.cs` - Entity là gì? AuditedAggregateRoot là gì?

2. **Domain.Shared Layer** (`Acme.TaskManagement.Domain.Shared`)
   - Enums, Constants
   - DTOs cơ bản
   - Localization resources
   - Ví dụ: `TaskStatus` enum, localization files

3. **Application.Contracts Layer** (`Acme.TaskManagement.Application.Contracts`)
   - Application Service Interfaces
   - DTOs (Data Transfer Objects)
   - Input/Output DTOs
   - Permissions
   - Ví dụ: `IAppTaskAppService`, `AppTaskDto`, `CreateTaskDto`

4. **Application Layer** (`Acme.TaskManagement.Application`)
   - Application Services (implementation)
   - Business Logic
   - Object Mapping (AutoMapper)
   - Ví dụ: `AppTaskService.cs` - CRUD operations

5. **EntityFrameworkCore Layer** (`Acme.TaskManagement.EntityFrameworkCore`)
   - DbContext
   - Entity Configurations
   - Migrations
   - Ví dụ: `TaskManagementDbContext.cs`

6. **HttpApi Layer** (`Acme.TaskManagement.HttpApi`)
   - Controllers
   - API endpoints
   - Ví dụ: `AppTaskController.cs`

7. **HttpApi.Host Layer** (`Acme.TaskManagement.HttpApi.Host`)
   - Startup configuration
   - Dependency Injection setup
   - Middleware configuration

**Thực hành:**
- [ ] Trace một Entity từ Domain → Application → API
- [ ] Vẽ diagram thể hiện flow của data qua các layers
- [ ] Giải thích tại sao cần tách riêng Application.Contracts

**Code Examples:**
- Đọc và giải thích `AppTask.cs` (Domain)
- Đọc và giải thích `AppTaskDto.cs` (Contracts)
- Đọc và giải thích `AppTaskService.cs` (Application)
- Đọc và giải thích `TaskManagementDbContext.cs` (EF Core)

**Thời gian:** 4-5 giờ

---

#### Bài 3: Dependency Injection và Module System
**Mục tiêu:** Hiểu cách ABP quản lý dependencies và modules

**Nội dung:**
- ABP Module System
- Dependency Injection trong ABP
- Module dependencies và loading order
- Service registration patterns
- Ví dụ: `TaskManagementApplicationModule.cs`

**Thực hành:**
- [ ] Tìm hiểu cách một service được register
- [ ] Trace dependency injection từ Controller → Service → Repository
- [ ] Thử inject một service mới vào component

**Thời gian:** 2-3 giờ

---

#### Bài 4: Database và Entity Framework Core
**Mục tiêu:** Hiểu cách ABP làm việc với database

**Nội dung:**
- Repository Pattern trong ABP
- Unit of Work pattern
- DbContext configuration
- Entity configurations
- Migrations
- Ví dụ: `TaskManagementDbContext.cs`, migrations

**Thực hành:**
- [ ] Tạo một migration mới
- [ ] Apply migration và xem database schema
- [ ] Sử dụng Repository để query data

**Thời gian:** 3-4 giờ

---

### PHASE 2: BACKEND MASTERY - Thành Thạo ABP Backend (Tuần 2)

#### Bài 5: Tạo Entity và Domain Model
**Mục tiêu:** Biết cách tạo một Entity mới từ đầu

**Nội dung:**
- Entity types trong ABP (Entity, AggregateRoot, AuditedEntity, etc.)
- Khi nào dùng loại nào?
- Best practices cho Entity design
- Ví dụ: Tạo Entity `Product` mới

**Thực hành:**
- [ ] Tạo Entity `Product` với các properties: Name, Price, Description
- [ ] Kế thừa đúng base class (AuditedAggregateRoot)
- [ ] Thêm validation attributes

**Code Template:**
```csharp
// Domain/Products/Product.cs
public class Product : AuditedAggregateRoot<Guid>
{
    public string Name { get; set; }
    public decimal Price { get; set; }
    public string Description { get; set; }
}
```

**Thời gian:** 2-3 giờ

---

#### Bài 6: DTOs và Application Contracts
**Mục tiêu:** Hiểu cách design DTOs và Application Service interfaces

**Nội dung:**
- DTOs là gì? Tại sao cần DTOs?
- Các loại DTOs: EntityDto, FullAuditedEntityDto, CreationAuditedEntityDto
- Input DTOs: CreateDto, UpdateDto, GetListInputDto
- Application Service Interface design
- Ví dụ: `AppTaskDto`, `CreateTaskDto`, `UpdateTaskDto`, `GetTaskListDto`

**Thực hành:**
- [ ] Tạo DTOs cho Product: `ProductDto`, `CreateProductDto`, `UpdateProductDto`, `GetProductListDto`
- [ ] Tạo interface `IProductAppService`
- [ ] Implement pagination, filtering, sorting trong GetListDto

**Thời gian:** 3-4 giờ

---

#### Bài 7: Application Services - Business Logic
**Mục tiêu:** Implement Application Services với CRUD operations

**Nội dung:**
- Application Service base classes
- CRUD operations pattern
- Object Mapping (AutoMapper)
- Authorization với `[Authorize]` attribute
- Repository usage
- Error handling
- Ví dụ: `AppTaskService.cs` - phân tích từng method

**Thực hành:**
- [ ] Implement `ProductAppService` với đầy đủ CRUD
- [ ] Implement filtering và sorting
- [ ] Add authorization checks
- [ ] Test với Swagger UI

**Code Template:**
```csharp
[Authorize(ProductManagementPermissions.Default)]
public class ProductAppService : TaskManagementAppService, IProductAppService
{
    private readonly IRepository<Product, Guid> _productRepository;
    
    // Implement GetAsync, GetListAsync, CreateAsync, UpdateAsync, DeleteAsync
}
```

**Thời gian:** 4-5 giờ

---

#### Bài 8: Permissions và Authorization
**Mục tiêu:** Hiểu cách ABP xử lý permissions và authorization

**Nội dung:**
- Permission system trong ABP
- Define permissions
- Check permissions trong Application Services
- Permission providers
- Ví dụ: `TaskManagementPermissions.cs`

**Thực hành:**
- [ ] Tạo permissions cho Product Management
- [ ] Add permission checks vào ProductAppService
- [ ] Test với different user roles

**Thời gian:** 2-3 giờ

---

#### Bài 9: Entity Framework Configuration và Migrations
**Mục tiêu:** Configure Entity trong DbContext và tạo migrations

**Nội dung:**
- Entity configuration trong `OnModelCreating`
- Fluent API configuration
- Indexes, constraints
- Relationships
- Tạo và apply migrations
- Ví dụ: Configuration của `AppTask` trong `TaskManagementDbContext.cs`

**Thực hành:**
- [ ] Configure Product entity trong DbContext
- [ ] Add indexes, constraints
- [ ] Tạo migration
- [ ] Apply migration và verify

**Thời gian:** 2-3 giờ

---

#### Bài 10: API Controllers
**Mục tiêu:** Tạo API endpoints (thường auto-generated nhưng cần hiểu)

**Nội dung:**
- ABP auto API controllers
- Custom controllers nếu cần
- Routing
- API versioning (nếu có)
- Ví dụ: `AppTaskController.cs`

**Thực hành:**
- [ ] Verify API endpoints được tạo tự động
- [ ] Test API với Swagger
- [ ] Tạo custom endpoint nếu cần

**Thời gian:** 1-2 giờ

---

### PHASE 3: FRONTEND MASTERY - Angular + ABP (Tuần 2-3)

#### Bài 11: Angular với ABP - Tổng Quan
**Mục tiêu:** Hiểu cách Angular tích hợp với ABP

**Nội dung:**
- ABP ng packages (@abp/ng.core, @abp/ng.theme.shared, etc.)
- Standalone Components trong Angular
- ABP Services: ListService, RestService, ConfirmationService
- Routing với ABP
- Localization trong Angular
- Ví dụ: Cấu trúc Angular project

**Thực hành:**
- [ ] Khám phá cấu trúc Angular project
- [ ] Tìm hiểu các ABP services được sử dụng
- [ ] Đọc `app.routes.ts` và hiểu routing

**Thời gian:** 2-3 giờ

---

#### Bài 12: Proxy Generation
**Mục tiêu:** Hiểu cách generate và sử dụng proxy services

**Nội dung:**
- Proxy là gì? Tại sao cần proxy?
- Cách generate proxy từ backend API
- Proxy structure: Services, Models, DTOs
- Khi nào cần regenerate proxy?
- Ví dụ: `app-tasks/app-task.service.ts`, `models.ts`

**Thực hành:**
- [ ] Generate proxy cho Product API
- [ ] Sử dụng generated service trong component
- [ ] Hiểu structure của generated code

**Thời gian:** 2-3 giờ

---

#### Bài 13: Angular Components - List và CRUD
**Mục tiêu:** Tạo component với list, create, update, delete

**Nội dung:**
- Component structure
- ListService usage cho pagination, sorting, filtering
- Reactive Forms
- Modal dialogs
- Confirmation dialogs
- Ví dụ: `task.component.ts` và `task.component.html` - phân tích từng phần

**Thực hành:**
- [ ] Tạo `ProductComponent` với:
  - [ ] List products với pagination
  - [ ] Create product form
  - [ ] Edit product form
  - [ ] Delete confirmation
  - [ ] Filtering và sorting

**Code Template:**
```typescript
export class ProductComponent implements OnInit {
  products = { items: [], totalCount: 0 } as PagedResultDto<ProductDto>;
  form: FormGroup;
  isModalOpen = false;
  
  constructor(
    public readonly list: ListService,
    private productService: ProductService,
    private fb: FormBuilder
  ) {}
  
  // Implement CRUD methods
}
```

**Thời gian:** 5-6 giờ

---

#### Bài 14: Routing và Navigation
**Mục tiêu:** Hiểu routing trong Angular với ABP

**Nội dung:**
- Route configuration
- Lazy loading modules
- Route guards (nếu có)
- Navigation với ABP
- Ví dụ: `app.routes.ts`, `tasks.routes.ts`

**Thực hành:**
- [ ] Tạo routes cho Product management
- [ ] Implement lazy loading
- [ ] Add navigation menu item

**Thời gian:** 2 giờ

---

#### Bài 15: Localization trong Angular
**Mục tiêu:** Hiểu cách implement localization

**Nội dung:**
- Localization resources
- Sử dụng LocalizationService
- Translation keys format
- Multi-language support
- Ví dụ: `en.json`, `vi.json`, usage trong components

**Thực hành:**
- [ ] Add translation keys cho Product management
- [ ] Sử dụng trong component
- [ ] Test với different languages

**Thời gian:** 2 giờ

---

### PHASE 4: INTEGRATION & PRACTICE - Tạo Feature Mới (Tuần 3)

#### Bài 16: End-to-End Feature Development
**Mục tiêu:** Tạo một feature mới hoàn chỉnh từ đầu đến cuối

**Nội dung:**
- Chọn một feature mới (ví dụ: Product Management, Order Management, etc.)
- Follow đúng flow: Domain → Application → API → Frontend
- Best practices và common pitfalls

**Thực hành - Project:**
Tạo **Product Management** feature hoàn chỉnh:

**Backend:**
- [ ] Tạo `Product` Entity trong Domain
- [ ] Tạo DTOs trong Application.Contracts
- [ ] Implement `ProductAppService`
- [ ] Configure Entity trong DbContext
- [ ] Tạo và apply migration
- [ ] Define permissions
- [ ] Test API với Swagger

**Frontend:**
- [ ] Generate proxy
- [ ] Tạo `ProductComponent` với CRUD
- [ ] Add routing
- [ ] Add localization
- [ ] Add to navigation menu
- [ ] Test end-to-end

**Code Review:**
- [ ] Review code với mentor
- [ ] Fix issues và improve
- [ ] Document code

**Thời gian:** 8-10 giờ (có thể spread qua nhiều ngày)

---

#### Bài 17: Testing (Optional nhưng Recommended)
**Mục tiêu:** Hiểu cách test trong ABP

**Nội dung:**
- Unit testing Application Services
- Integration testing
- Testing Angular components
- Test patterns trong ABP

**Thực hành:**
- [ ] Viết unit tests cho ProductAppService
- [ ] Viết tests cho ProductComponent

**Thời gian:** 3-4 giờ

---

#### Bài 18: Deployment và Best Practices
**Mục tiêu:** Hiểu cách deploy và best practices

**Nội dung:**
- Build và publish
- Database migrations trong production
- Environment configuration
- Common mistakes và how to avoid
- Performance tips

**Thời gian:** 2-3 giờ

---

## Dependencies

### Task Dependencies
- Bài 1 → Bài 2 → Bài 3 (Foundation phải học trước)
- Bài 5 → Bài 6 → Bài 7 → Bài 8 → Bài 9 (Backend flow)
- Bài 11 → Bài 12 → Bài 13 → Bài 14 → Bài 15 (Frontend flow)
- Tất cả → Bài 16 (End-to-end project)

### External Dependencies
- ABP CLI tools installed
- .NET SDK và Angular CLI
- SQL Server hoặc database khác
- IDE (Visual Studio hoặc VS Code)

---

## Timeline & Estimates

### Option 1: Part-time (2-3 tuần)
- **Tuần 1:** Phase 1 (Foundation) - 15-20 giờ
- **Tuần 2:** Phase 2 (Backend) + Phase 3 bắt đầu - 20-25 giờ
- **Tuần 3:** Phase 3 (Frontend) + Phase 4 (Project) - 20-25 giờ

**Tổng:** 55-70 giờ

### Option 2: Full-time (1 tuần)
- **Ngày 1-2:** Phase 1 (Foundation)
- **Ngày 3-4:** Phase 2 (Backend)
- **Ngày 5:** Phase 3 (Frontend)
- **Ngày 6-7:** Phase 4 (Project)

**Tổng:** 40-50 giờ

---

## Risks & Mitigation

### Technical Risks
| Risk | Impact | Mitigation |
|------|--------|------------|
| Thực tập sinh không có background về .NET | High | Cung cấp tài liệu bổ sung về C# và .NET basics |
| ABP documentation quá phức tạp | Medium | Tạo simplified version với ví dụ cụ thể từ dự án |
| Environment setup issues | Medium | Cung cấp step-by-step setup guide và troubleshooting |

### Learning Risks
| Risk | Impact | Mitigation |
|------|--------|------------|
| Quá tải thông tin | High | Chia nhỏ bài học, có break time, review định kỳ |
| Không hiểu được flow | High | Nhiều ví dụ thực tế, trace code cùng nhau |
| Quên kiến thức cũ | Medium | Có review sessions và summary documents |

---

## Resources Needed

### Team Members
- **Mentor/Trainer:** 1 người có kinh nghiệm với ABP
- **Thực tập sinh:** 1-3 người

### Tools and Services
- ABP Framework documentation
- Visual Studio / VS Code
- SQL Server Management Studio
- Postman hoặc Swagger UI
- Git repository

### Documentation
- ABP official docs
- Angular official docs
- Project-specific documentation (sẽ tạo)

---

## Assessment & Evaluation

### Quizzes (Optional)
- Quiz sau mỗi phase để đảm bảo hiểu bài
- Format: Multiple choice + Short answer

### Practical Assessments
- Bài tập thực hành sau mỗi bài
- Project cuối khóa (Product Management)
- Code review và feedback

### Success Metrics
- Hoàn thành tất cả bài tập
- Tạo được feature mới độc lập
- Code quality đạt standard
- Có thể giải thích được code của mình

---

## Next Steps

1. **Tạo tài liệu chi tiết cho từng bài:**
   - Tạo folder `docs/training/` với các bài học
   - Mỗi bài có: theory, code examples, exercises, solutions

2. **Tạo code examples và templates:**
   - Code snippets cho từng pattern
   - Starter templates cho exercises

3. **Setup training environment:**
   - Tạo branch mới cho training
   - Setup database cho practice

4. **Schedule training sessions:**
   - Lên lịch với thực tập sinh
   - Book meeting rooms nếu cần
