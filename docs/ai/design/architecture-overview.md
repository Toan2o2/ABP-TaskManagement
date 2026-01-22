---
phase: design
title: Architecture Overview - Acme.TaskManagement
description: Tổng quan kiến trúc của dự án ABP Framework
---

# Architecture Overview - Acme.TaskManagement

## High-Level Architecture

```mermaid
graph TB
    subgraph "Frontend - Angular"
        A[Angular App] --> B[ABP ng Packages]
        B --> C[Proxy Services]
        C --> D[Components]
    end
    
    subgraph "Backend - ABP Framework"
        E[HttpApi.Host] --> F[HttpApi Controllers]
        F --> G[Application Services]
        G --> H[Domain Services]
        G --> I[Repositories]
        I --> J[(Database)]
        K[EntityFrameworkCore] --> J
        L[Domain Entities] --> K
    end
    
    A -->|HTTP/REST| E
    G -->|AutoMapper| M[DTOs]
    M --> F
    L --> M
```

## Layered Architecture - Backend

### Layer Dependencies

```mermaid
graph TD
    A[HttpApi.Host] --> B[HttpApi]
    A --> C[EntityFrameworkCore]
    B --> D[Application]
    B --> E[Application.Contracts]
    D --> E
    D --> F[Domain]
    D --> C
    C --> F
    E --> G[Domain.Shared]
    F --> G
```

### Layer Responsibilities

| Layer | Responsibility | Key Files |
|-------|---------------|-----------|
| **Domain.Shared** | Enums, Constants, Basic DTOs, Localization | `TaskStatus`, `TaskManagementConsts` |
| **Domain** | Business Entities, Domain Logic | `AppTask.cs` |
| **Application.Contracts** | Service Interfaces, DTOs, Permissions | `IAppTaskAppService`, `AppTaskDto` |
| **Application** | Business Logic, Application Services | `AppTaskService.cs` |
| **EntityFrameworkCore** | Database Access, DbContext, Migrations | `TaskManagementDbContext.cs` |
| **HttpApi** | API Controllers, Endpoints | `AppTaskController.cs` |
| **HttpApi.Host** | Startup, Configuration, DI | `Program.cs`, `TaskManagementHttpApiHostModule.cs` |

## Data Flow - Complete Request Cycle

### Create Task Flow

```mermaid
sequenceDiagram
    participant U as User (Browser)
    participant C as Angular Component
    participant PS as Proxy Service
    participant API as API Controller
    participant AS as AppService
    participant R as Repository
    participant DB as Database
    
    U->>C: Fill form & Submit
    C->>PS: create(taskDto)
    PS->>API: POST /api/app/app-task
    API->>AS: CreateAsync(taskDto)
    AS->>AS: Map DTO to Entity
    AS->>R: InsertAsync(entity)
    R->>DB: INSERT INTO AppTask
    DB-->>R: Entity with ID
    R-->>AS: Entity
    AS->>AS: Map Entity to DTO
    AS-->>API: AppTaskDto
    API-->>PS: JSON Response
    PS-->>C: Observable<AppTaskDto>
    C->>C: Update UI
    C-->>U: Show success message
```

### Get List Flow

```mermaid
sequenceDiagram
    participant U as User
    participant C as Component
    participant LS as ListService
    participant PS as Proxy Service
    participant API as Controller
    participant AS as AppService
    participant R as Repository
    participant DB as Database
    
    U->>C: View page / Load
    C->>LS: hookToQuery()
    LS->>PS: getList(query)
    PS->>API: GET /api/app/app-task?skipCount=0&maxResultCount=10
    API->>AS: GetListAsync(input)
    AS->>R: GetQueryableAsync()
    R-->>AS: IQueryable<AppTask>
    AS->>AS: ApplyFiltering()
    AS->>AS: ApplySorting()
    AS->>R: CountAsync(query)
    R->>DB: SELECT COUNT(*)
    DB-->>R: totalCount
    AS->>R: ToListAsync(query.Skip().Take())
    R->>DB: SELECT * FROM AppTask
    DB-->>R: List<AppTask>
    R-->>AS: Entities
    AS->>AS: Map to DTOs
    AS-->>API: PagedResultDto<AppTaskDto>
    API-->>PS: JSON Response
    PS-->>LS: Observable
    LS-->>C: Update task.items
    C-->>U: Display list
```

## Key Patterns Used

### 1. Repository Pattern
- **Purpose:** Abstraction layer for data access
- **Implementation:** `IRepository<TEntity, TKey>`
- **Usage:** `_taskRepository.GetAsync(id)`

### 2. Unit of Work Pattern
- **Purpose:** Manage transactions and save changes
- **Implementation:** Automatic in ABP, `autoSave: true` in repository methods

### 3. DTO Pattern
- **Purpose:** Transfer data between layers without exposing entities
- **Types:**
  - `EntityDto<TKey>` - Basic entity DTO
  - `FullAuditedEntityDto<TKey>` - With audit fields
  - `CreateDto` - Input for creation
  - `UpdateDto` - Input for update

### 4. Application Service Pattern
- **Purpose:** Encapsulate business logic
- **Base Class:** `TaskManagementAppService`
- **Features:** AutoMapper, Authorization, Validation

### 5. Dependency Injection
- **Purpose:** Loose coupling, testability
- **Implementation:** ABP Module System
- **Usage:** Constructor injection

## Technology Stack

### Backend
- **Framework:** ABP Framework (latest)
- **Runtime:** .NET (latest)
- **ORM:** Entity Framework Core
- **Database:** SQL Server
- **Authentication:** OpenIddict (ABP Identity)

### Frontend
- **Framework:** Angular (latest)
- **UI Library:** Bootstrap (via ABP Theme)
- **State Management:** RxJS Observables
- **Forms:** Angular Reactive Forms
- **HTTP Client:** ABP RestService

## Module Structure

### Backend Modules

```
Acme.TaskManagement.*
├── Domain.Shared          # Shared constants, enums, localization
├── Domain                 # Entities, domain logic
├── Application.Contracts  # Interfaces, DTOs, Permissions
├── Application           # Application services, business logic
├── EntityFrameworkCore   # EF Core configuration, DbContext
├── HttpApi               # API Controllers
├── HttpApi.Client        # Client proxies (optional)
└── HttpApi.Host          # Host application, startup
```

### Frontend Structure

```
angular/src/app
├── app.component.ts       # Root component
├── app.routes.ts          # Route configuration
├── home/                  # Home module
├── tasks/                 # Task management module
│   ├── task.component.ts
│   ├── task.component.html
│   └── tasks.routes.ts
├── proxy/                 # Generated proxy services
│   └── app-tasks/
│       ├── app-task.service.ts
│       └── models.ts
└── shared/                # Shared components, pipes, etc.
```

## Security & Authorization

### Permission System
- **Definition:** `TaskManagementPermissions.cs`
- **Usage:** `[Authorize(TaskManagementPermissions.Create)]`
- **Types:**
  - `Default` - Basic access
  - `Create` - Create permission
  - `Edit` - Update permission
  - `Delete` - Delete permission

### Authentication Flow
1. User logs in via ABP Identity
2. OpenIddict issues JWT token
3. Token included in API requests
4. ABP validates token and checks permissions

## Localization

### Backend Localization
- **Location:** `Domain.Shared/Localization/TaskManagement/`
- **Files:** `en.json`, `vi.json`
- **Usage:** `L["Task:Title"]`

### Frontend Localization
- **Location:** `angular/src/assets/i18n/`
- **Files:** `en.json`, `vi.json`
- **Usage:** `localizationService.instant('::Task:Title')`

## Database Schema

### AppTask Table
```sql
CREATE TABLE AppTask (
    Id UNIQUEIDENTIFIER PRIMARY KEY,
    Title NVARCHAR(255) NOT NULL,
    Description NVARCHAR(1000),
    TaskStatus INT NOT NULL,
    AssignedUserId UNIQUEIDENTIFIER NULL,
    CreationTime DATETIME2 NOT NULL,
    CreatorId UNIQUEIDENTIFIER NULL,
    LastModificationTime DATETIME2 NULL,
    LastModifierId UNIQUEIDENTIFIER NULL,
    IsDeleted BIT NOT NULL DEFAULT 0,
    DeletionTime DATETIME2 NULL,
    DeleterId UNIQUEIDENTIFIER NULL,
    INDEX IX_AppTask_TaskStatus (TaskStatus)
)
```

## Common Abbreviations

- **DTO:** Data Transfer Object
- **DI:** Dependency Injection
- **EF Core:** Entity Framework Core
- **UoW:** Unit of Work
- **CRUD:** Create, Read, Update, Delete
- **API:** Application Programming Interface
- **UI:** User Interface
- **UX:** User Experience
