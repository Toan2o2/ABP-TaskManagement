# Bài 4: Database và Entity Framework Core

## Mục Tiêu

Sau bài này, bạn sẽ:
- ✅ Hiểu Entity Framework Core là gì
- ✅ Hiểu Repository Pattern trong ABP
- ✅ Hiểu Unit of Work Pattern
- ✅ Biết cách configure Entity trong DbContext
- ✅ Biết cách tạo và apply migrations
- ✅ Hiểu cách query data với Repository

## Entity Framework Core là gì?

### Định Nghĩa

**Entity Framework Core (EF Core)** là một **ORM (Object-Relational Mapping)** framework cho .NET.

**ORM là gì?**
- Map objects (C# classes) với database tables
- Cho phép làm việc với database bằng code thay vì SQL thuần

### Ví Dụ Đơn Giản

#### ❌ Không Dùng ORM (Raw SQL)

```csharp
var connection = new SqlConnection(connectionString);
var command = new SqlCommand("SELECT * FROM AppTask WHERE Id = @id", connection);
command.Parameters.AddWithValue("@id", taskId);
var reader = command.ExecuteReader();
// Parse data manually...
```

**Vấn đề:**
- Phải viết SQL manually
- Khó maintain
- Không type-safe

#### ✅ Dùng EF Core

```csharp
var task = await _taskRepository.GetAsync(id);
// Simple và type-safe!
```

**Lợi ích:**
- Không cần viết SQL
- Type-safe
- Dễ maintain
- Cross-database (SQL Server, PostgreSQL, MySQL, etc.)

---

## Repository Pattern trong ABP

### Repository là gì?

**Repository** là một abstraction layer cho data access. Thay vì truy cập database trực tiếp, bạn sử dụng Repository.

### ABP Generic Repository

ABP cung cấp generic repository interface:

```csharp
public interface IRepository<TEntity, TKey>
    where TEntity : class, IEntity<TKey>
{
    Task<TEntity> GetAsync(TKey id);
    Task<List<TEntity>> GetListAsync();
    Task<TEntity> InsertAsync(TEntity entity, bool autoSave = false);
    Task<TEntity> UpdateAsync(TEntity entity, bool autoSave = false);
    Task DeleteAsync(TEntity entity, bool autoSave = false);
    Task DeleteAsync(TKey id, bool autoSave = false);
    Task<IQueryable<TEntity>> GetQueryableAsync();
    // ... more methods
}
```

### Sử Dụng Repository

```csharp
public class AppTaskService : TaskManagementAppService
{
    private readonly IRepository<AppTask, Guid> _taskRepository;
    
    public AppTaskService(IRepository<AppTask, Guid> taskRepository)
    {
        _taskRepository = taskRepository;
    }
    
    // Get single entity
    public async Task<AppTaskDto> GetAsync(Guid id)
    {
        var entity = await _taskRepository.GetAsync(id);
        return ObjectMapper.Map<AppTask, AppTaskDto>(entity);
    }
    
    // Get list
    public async Task<List<AppTaskDto>> GetListAsync()
    {
        var entities = await _taskRepository.GetListAsync();
        return ObjectMapper.Map<List<AppTask>, List<AppTaskDto>>(entities);
    }
    
    // Insert
    public async Task<AppTaskDto> CreateAsync(CreateTaskDto input)
    {
        var entity = ObjectMapper.Map<CreateTaskDto, AppTask>(input);
        entity = await _taskRepository.InsertAsync(entity, autoSave: true);
        return ObjectMapper.Map<AppTask, AppTaskDto>(entity);
    }
    
    // Update
    public async Task<AppTaskDto> UpdateAsync(Guid id, UpdateTaskDto input)
    {
        var entity = await _taskRepository.GetAsync(id);
        ObjectMapper.Map(input, entity);
        entity = await _taskRepository.UpdateAsync(entity, autoSave: true);
        return ObjectMapper.Map<AppTask, AppTaskDto>(entity);
    }
    
    // Delete
    public async Task DeleteAsync(Guid id)
    {
        await _taskRepository.DeleteAsync(id, autoSave: true);
    }
}
```

---

## Unit of Work Pattern

### Unit of Work là gì?

**Unit of Work (UoW)** quản lý transactions và save changes vào database.

### ABP Unit of Work

ABP tự động quản lý UoW:

```csharp
// Method này là một Unit of Work
public async Task<AppTaskDto> CreateAsync(CreateTaskDto input)
{
    var task = ObjectMapper.Map<CreateTaskDto, AppTask>(input);
    
    // Insert task
    await _taskRepository.InsertAsync(task, autoSave: false);
    
    // Insert related entity
    await _otherRepository.InsertAsync(other, autoSave: false);
    
    // Save tất cả changes cùng lúc (transaction)
    await CurrentUnitOfWork.SaveChangesAsync();
    
    return ObjectMapper.Map<AppTask, AppTaskDto>(task);
}
```

**Giải thích:**
- `autoSave: false` → Chưa save ngay
- `SaveChangesAsync()` → Save tất cả changes trong một transaction
- Nếu có lỗi → Rollback tất cả

### AutoSave Parameter

```csharp
// Auto save ngay
await _taskRepository.InsertAsync(task, autoSave: true);

// Tương đương với:
await _taskRepository.InsertAsync(task, autoSave: false);
await CurrentUnitOfWork.SaveChangesAsync();
```

---

## DbContext trong ABP

### TaskManagementDbContext

**File: `EntityFrameworkCore/EntityFrameworkCore/TaskManagementDbContext.cs`**

```csharp
[ConnectionStringName("Default")]
public class TaskManagementDbContext : AbpDbContext<TaskManagementDbContext>
{
    // DbSet cho entities
    public DbSet<AppTask> AppTasks { get; set; }
    
    // Entities từ ABP modules
    public DbSet<IdentityUser> Users { get; set; }
    public DbSet<IdentityRole> Roles { get; set; }
    // ...
    
    public TaskManagementDbContext(DbContextOptions<TaskManagementDbContext> options)
        : base(options)
    {
    }
    
    protected override void OnModelCreating(ModelBuilder builder)
    {
        base.OnModelCreating(builder);
        
        // Configure ABP modules
        builder.ConfigureIdentity();
        builder.ConfigurePermissionManagement();
        // ...
        
        // Configure your entities
        builder.Entity<AppTask>(b =>
        {
            b.ToTable("AppTask");
            b.ConfigureByConvention();
            b.Property(x => x.Title).IsRequired().HasMaxLength(255);
            b.Property(x => x.Description).HasMaxLength(1000);
            b.HasIndex(x => x.TaskStatus);
        });
    }
}
```

### Giải Thích

1. **`AbpDbContext<T>`:**
   - Base class từ ABP
   - Cung cấp ABP features (soft delete, audit, etc.)

2. **`[ConnectionStringName("Default")]`:**
   - Chỉ định connection string name
   - Lấy từ `appsettings.json`

3. **`DbSet<T>`:**
   - Represent table trong database
   - Dùng để query

4. **`OnModelCreating`:**
   - Configure entities
   - Define relationships, indexes, constraints

---

## Entity Configuration

### Configure Entity

```csharp
builder.Entity<AppTask>(b =>
{
    // 1. Table name
    b.ToTable("AppTask");
    
    // 2. Configure by convention (auto configure base properties)
    b.ConfigureByConvention();
    
    // 3. Property configurations
    b.Property(x => x.Title)
        .IsRequired()
        .HasMaxLength(255);
    
    b.Property(x => x.Description)
        .HasMaxLength(1000);
    
    // 4. Indexes
    b.HasIndex(x => x.TaskStatus);
    
    // 5. Relationships (nếu có)
    // b.HasOne(x => x.Category)
    //     .WithMany()
    //     .HasForeignKey(x => x.CategoryId);
});
```

### ConfigureByConvention

`ConfigureByConvention()` tự động configure:
- Primary key
- Audit properties (CreationTime, CreatorId, etc.)
- Soft delete (IsDeleted)
- Concurrency token

---

## Migrations

### Migration là gì?

**Migration** là cách EF Core quản lý database schema changes.

### Tạo Migration

```bash
# Trong folder EntityFrameworkCore
dotnet ef migrations add Added_AppTask --project . --startup-project ../HttpApi.Host
```

**Kết quả:**
- Tạo file migration trong `Migrations/` folder
- File chứa `Up()` và `Down()` methods

### Migration File Example

**File: `Migrations/20260121040636_Added_AppTask.cs`**

```csharp
public partial class Added_AppTask : Migration
{
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.CreateTable(
            name: "AppTask",
            columns: table => new
            {
                Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                Title = table.Column<string>(type: "nvarchar(255)", maxLength: 255, nullable: false),
                Description = table.Column<string>(type: "nvarchar(1000)", maxLength: 1000, nullable: true),
                TaskStatus = table.Column<int>(type: "int", nullable: false),
                AssignedUserId = table.Column<Guid>(type: "uniqueidentifier", nullable: true),
                CreationTime = table.Column<DateTime>(type: "datetime2", nullable: false),
                CreatorId = table.Column<Guid>(type: "uniqueidentifier", nullable: true),
                LastModificationTime = table.Column<DateTime>(type: "datetime2", nullable: true),
                LastModifierId = table.Column<Guid>(type: "uniqueidentifier", nullable: true),
                IsDeleted = table.Column<bool>(type: "bit", nullable: false, defaultValue: false),
                DeletionTime = table.Column<DateTime>(type: "datetime2", nullable: true),
                DeleterId = table.Column<Guid>(type: "uniqueidentifier", nullable: true)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_AppTask", x => x.Id);
            });

        migrationBuilder.CreateIndex(
            name: "IX_AppTask_TaskStatus",
            table: "AppTask",
            column: "TaskStatus");
    }

    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropTable(name: "AppTask");
    }
}
```

**Giải thích:**
- `Up()`: Apply migration (create table)
- `Down()`: Rollback migration (drop table)

### Apply Migration

**Option 1: Tự động (DbMigrator)**
```bash
# Run DbMigrator project
dotnet run --project src/Acme.TaskManagement.DbMigrator
```

**Option 2: Manual**
```bash
dotnet ef database update --project . --startup-project ../HttpApi.Host
```

### Xem Database Schema

Sau khi apply migration, kiểm tra database:

```sql
-- SQL Server
SELECT * FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_NAME = 'AppTask';
SELECT * FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'AppTask';
```

---

## Querying Data

### 1. Get Single Entity

```csharp
// Get by ID (throw exception nếu không tìm thấy)
var task = await _taskRepository.GetAsync(id);

// Get by ID (return null nếu không tìm thấy)
var task = await _taskRepository.FindAsync(id);
```

### 2. Get List

```csharp
// Get all
var tasks = await _taskRepository.GetListAsync();

// Get với điều kiện
var tasks = await _taskRepository.GetListAsync(x => x.TaskStatus == TaskStatus.New);
```

### 3. Get Queryable (Advanced)

```csharp
// Get IQueryable để build complex queries
var queryable = await _taskRepository.GetQueryableAsync();
var query = queryable
    .Where(x => x.TaskStatus == TaskStatus.New)
    .Where(x => x.Title.Contains("Important"))
    .OrderByDescending(x => x.CreationTime)
    .Skip(10)
    .Take(20);

var tasks = await AsyncExecuter.ToListAsync(query);
```

**Lợi ích:**
- Deferred execution (query chỉ chạy khi gọi ToListAsync)
- Có thể build dynamic queries
- EF Core optimize query

### 4. Count

```csharp
var queryable = await _taskRepository.GetQueryableAsync();
var query = queryable.Where(x => x.TaskStatus == TaskStatus.New);
var count = await AsyncExecuter.CountAsync(query);
```

---

## Best Practices

### 1. Luôn Dùng Repository, Không Dùng DbContext Trực Tiếp

✅ **Good:**
```csharp
private readonly IRepository<AppTask, Guid> _taskRepository;
var task = await _taskRepository.GetAsync(id);
```

❌ **Bad:**
```csharp
private readonly TaskManagementDbContext _dbContext;
var task = await _dbContext.AppTasks.FindAsync(id);
```

**Lý do:**
- Repository có ABP features (soft delete, audit, etc.)
- Abstraction tốt hơn
- Dễ test

### 2. Sử Dụng Async Methods

✅ **Good:**
```csharp
var task = await _taskRepository.GetAsync(id);
```

❌ **Bad:**
```csharp
var task = _taskRepository.Get(id);  // Synchronous
```

### 3. Sử Dụng IQueryable Cho Complex Queries

✅ **Good:**
```csharp
var queryable = await _taskRepository.GetQueryableAsync();
var query = queryable
    .Where(x => x.TaskStatus == TaskStatus.New)
    .OrderBy(x => x.Title);
var tasks = await AsyncExecuter.ToListAsync(query);
```

❌ **Bad:**
```csharp
var allTasks = await _taskRepository.GetListAsync();
var filtered = allTasks
    .Where(x => x.TaskStatus == TaskStatus.New)
    .OrderBy(x => x.Title)
    .ToList();  // Load tất cả vào memory rồi filter
```

### 4. Sử Dụng AutoSave Đúng Cách

✅ **Good:**
```csharp
// Single operation
await _taskRepository.InsertAsync(task, autoSave: true);

// Multiple operations
await _taskRepository.InsertAsync(task1, autoSave: false);
await _taskRepository.InsertAsync(task2, autoSave: false);
await CurrentUnitOfWork.SaveChangesAsync();  // Save cùng lúc
```

---

## Bài Tập Thực Hành

### Exercise 1: Khám Phá DbContext

1. Mở `TaskManagementDbContext.cs`
2. Tìm hiểu:
   - Có bao nhiêu DbSet?
   - Entities nào từ ABP modules?
   - Entities nào từ dự án?

3. Xem `OnModelCreating`:
   - Các modules nào được configure?
   - AppTask được configure như thế nào?

### Exercise 2: Xem Migrations

1. Mở folder `Migrations/`
2. Xem migration file `Added_AppTask.cs`
3. Trả lời:
   - Table `AppTask` có những columns nào?
   - Có indexes nào?
   - Có constraints nào?

### Exercise 3: Query Data

Tạo một method mới trong `AppTaskService`:

```csharp
public async Task<List<AppTaskDto>> GetTasksByStatusAsync(TaskStatus status)
{
    // TODO: Implement
    // 1. Get queryable
    // 2. Filter by status
    // 3. Order by CreationTime DESC
    // 4. Map to DTOs
    // 5. Return
}
```

### Exercise 4: Tạo Migration Mới

1. Thêm property mới vào `AppTask`:
```csharp
public class AppTask : AuditedAggregateRoot<Guid>
{
    // ... existing properties
    public DateTime? DueDate { get; set; }  // New property
}
```

2. Configure trong DbContext:
```csharp
builder.Entity<AppTask>(b =>
{
    // ... existing config
    b.Property(x => x.DueDate);
});
```

3. Tạo migration:
```bash
dotnet ef migrations add Added_DueDate_To_AppTask --project . --startup-project ../HttpApi.Host
```

4. Apply migration:
```bash
dotnet ef database update --project . --startup-project ../HttpApi.Host
```

5. Verify trong database

---

## Tóm Tắt

### Key Concepts

1. **Entity Framework Core:**
   - ORM framework
   - Map objects với database tables
   - Type-safe database access

2. **Repository Pattern:**
   - Abstraction cho data access
   - ABP generic repository
   - Không dùng DbContext trực tiếp

3. **Unit of Work:**
   - Quản lý transactions
   - AutoSave parameter
   - SaveChangesAsync()

4. **Migrations:**
   - Quản lý database schema changes
   - Up() và Down() methods
   - Apply với `database update`

### Common Patterns

- **GetAsync:** Get single entity
- **GetListAsync:** Get list
- **GetQueryableAsync:** Complex queries
- **InsertAsync/UpdateAsync/DeleteAsync:** CRUD operations
- **AutoSave:** Control when to save

---

## Next Steps

Sau khi hiểu Database và EF Core, bạn sẽ học về:
- **Bài 5:** Tạo Entity và Domain Model
- **Bài 6:** DTOs và Application Contracts

---

## Questions?

Nếu có câu hỏi, hãy hỏi mentor hoặc tham khảo:
- [ABP Repositories](https://docs.abp.io/en/abp/latest/Repositories)
- [Entity Framework Core](https://learn.microsoft.com/en-us/ef/core/)
- [ABP Unit of Work](https://docs.abp.io/en/abp/latest/Unit-Of-Work)
