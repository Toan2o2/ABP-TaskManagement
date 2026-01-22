# Bài 9: Entity Framework Configuration

## Mục Tiêu

Sau bài này, bạn sẽ:
- ✅ Hiểu cách configure Entity trong DbContext
- ✅ Biết các Fluent API configurations
- ✅ Biết cách tạo indexes
- ✅ Biết cách define relationships
- ✅ Biết cách configure constraints
- ✅ Hiểu ConfigureByConvention

## Entity Configuration trong DbContext

### OnModelCreating Method

**File: `EntityFrameworkCore/EntityFrameworkCore/TaskManagementDbContext.cs`**

```csharp
protected override void OnModelCreating(ModelBuilder builder)
{
    base.OnModelCreating(builder);

    // 1. Configure ABP modules
    builder.ConfigureIdentity();
    builder.ConfigurePermissionManagement();
    // ...

    // 2. Configure your entities
    builder.Entity<AppTask>(b =>
    {
        b.ToTable("AppTask");
        b.ConfigureByConvention();
        b.Property(x => x.Title).IsRequired().HasMaxLength(255);
        b.Property(x => x.Description).HasMaxLength(1000);
        b.HasIndex(x => x.TaskStatus);
    });
}
```

**Giải thích:**
- `OnModelCreating`: Method được gọi khi EF Core build model
- `base.OnModelCreating(builder)`: Gọi base để configure ABP conventions
- `builder.Entity<T>()`: Configure entity cụ thể

---

## ConfigureByConvention

### Nó Làm Gì?

`ConfigureByConvention()` tự động configure các properties từ base class:

```csharp
builder.Entity<AppTask>(b =>
{
    b.ConfigureByConvention();
    // Tự động configure:
    // - Primary Key (Id)
    // - CreationTime, CreatorId
    // - LastModificationTime, LastModifierId
    // - IsDeleted, DeletionTime, DeleterId
    // - Concurrency token
});
```

**Lợi ích:**
- Không cần configure manually
- Consistent với ABP conventions
- **Luôn gọi trước khi configure custom**

---

## Table Configuration

### 1. Table Name

```csharp
builder.Entity<AppTask>(b =>
{
    b.ToTable("AppTask");
    // Table name trong database: "AppTask"
});
```

**Nếu không specify:**
- EF Core dùng tên class: `AppTask`

### 2. Schema

```csharp
builder.Entity<AppTask>(b =>
{
    b.ToTable("AppTask", "dbo");  // Schema: dbo
    // Hoặc
    b.ToTable("AppTask", TaskManagementConsts.DbSchema);  // null = default schema
});
```

**Trong dự án:**
```csharp
// TaskManagementConsts.cs
public static class TaskManagementConsts
{
    public const string DbTablePrefix = "App";
    public const string DbSchema = null;  // Default schema
}
```

### 3. Table với Prefix

```csharp
builder.Entity<AppTask>(b =>
{
    b.ToTable(
        TaskManagementConsts.DbTablePrefix + "Task",  // "AppTask"
        TaskManagementConsts.DbSchema
    );
});
```

---

## Property Configuration

### 1. Required/Optional

```csharp
builder.Entity<AppTask>(b =>
{
    // Required property
    b.Property(x => x.Title)
        .IsRequired();
    
    // Optional property (nullable)
    b.Property(x => x.Description)
        .IsRequired(false);  // Hoặc không gọi IsRequired()
});
```

**Lưu ý:**
- `string` → Required by default
- `string?` → Optional (nullable)
- Value types → Required by default
- `Guid?`, `int?` → Optional

### 2. Max Length

```csharp
builder.Entity<AppTask>(b =>
{
    b.Property(x => x.Title)
        .IsRequired()
        .HasMaxLength(255);  // NVARCHAR(255)
    
    b.Property(x => x.Description)
        .HasMaxLength(1000);  // NVARCHAR(1000)
});
```

**Database mapping:**
- `HasMaxLength(255)` → `NVARCHAR(255)` (SQL Server)
- Không có `HasMaxLength` → `NVARCHAR(MAX)`

### 3. Column Name

```csharp
builder.Entity<AppTask>(b =>
{
    b.Property(x => x.Title)
        .HasColumnName("TaskTitle");  // Column name: "TaskTitle"
});
```

**Nếu không specify:**
- EF Core dùng property name: `Title`

### 4. Column Type

```csharp
builder.Entity<AppTask>(b =>
{
    b.Property(x => x.Price)
        .HasColumnType("decimal(18,2)");  // DECIMAL(18,2)
    
    b.Property(x => x.CreatedDate)
        .HasColumnType("datetime2");  // DATETIME2
});
```

### 5. Default Value

```csharp
builder.Entity<AppTask>(b =>
{
    b.Property(x => x.TaskStatus)
        .HasDefaultValue(TaskStatus.New);
    
    b.Property(x => x.IsActive)
        .HasDefaultValue(true);
});
```

### 6. Value Conversion

```csharp
builder.Entity<AppTask>(b =>
{
    // Convert enum to string
    b.Property(x => x.TaskStatus)
        .HasConversion<string>();  // Store as string instead of int
});
```

---

## Index Configuration

### 1. Single Column Index

```csharp
builder.Entity<AppTask>(b =>
{
    b.HasIndex(x => x.TaskStatus);
    // Creates: CREATE INDEX IX_AppTask_TaskStatus ON AppTask(TaskStatus)
});
```

### 2. Named Index

```csharp
builder.Entity<AppTask>(b =>
{
    b.HasIndex(x => x.TaskStatus)
        .HasDatabaseName("IX_Task_Status");  // Custom index name
});
```

### 3. Unique Index

```csharp
builder.Entity<Product>(b =>
{
    b.HasIndex(x => x.SKU)
        .IsUnique();  // Unique constraint
});
```

### 4. Composite Index

```csharp
builder.Entity<AppTask>(b =>
{
    b.HasIndex(x => new { x.TaskStatus, x.AssignedUserId });
    // Index on multiple columns
});
```

### 5. Index với Filter

```csharp
builder.Entity<AppTask>(b =>
{
    b.HasIndex(x => x.TaskStatus)
        .HasFilter("[IsDeleted] = 0");  // Only index non-deleted records
});
```

---

## Relationship Configuration

### 1. One-to-Many

**Ví dụ: Order → OrderItems**

```csharp
// Order Entity
public class Order : AuditedAggregateRoot<Guid>
{
    public List<OrderItem> Items { get; set; } = new();
}

// OrderItem Entity
public class OrderItem : AuditedEntity<Guid>
{
    public Guid OrderId { get; set; }
    public Order Order { get; set; }
}

// Configuration
builder.Entity<OrderItem>(b =>
{
    b.HasOne(x => x.Order)
        .WithMany(x => x.Items)
        .HasForeignKey(x => x.OrderId)
        .OnDelete(DeleteBehavior.Cascade);  // Delete items when order deleted
});
```

### 2. Many-to-One

**Ví dụ: AppTask → IdentityUser**

```csharp
// AppTask Entity
public class AppTask : AuditedAggregateRoot<Guid>
{
    public Guid? AssignedUserId { get; set; }
    // Navigation property (optional)
    // public IdentityUser AssignedUser { get; set; }
}

// Configuration (nếu có navigation property)
builder.Entity<AppTask>(b =>
{
    b.HasOne<IdentityUser>()
        .WithMany()
        .HasForeignKey(x => x.AssignedUserId)
        .OnDelete(DeleteBehavior.SetNull);  // Set null when user deleted
});
```

**Lưu ý:** Trong dự án, chúng ta không có navigation property, chỉ có foreign key.

### 3. One-to-One

```csharp
builder.Entity<User>(b =>
{
    b.HasOne(x => x.Profile)
        .WithOne(x => x.User)
        .HasForeignKey<UserProfile>(x => x.UserId);
});
```

### 4. Many-to-Many

```csharp
builder.Entity<Product>(b =>
{
    b.HasMany(x => x.Categories)
        .WithMany(x => x.Products)
        .UsingEntity<ProductCategory>();
});
```

---

## Delete Behaviors

### Các Loại Delete Behavior

```csharp
.OnDelete(DeleteBehavior.Cascade)    // Delete child when parent deleted
.OnDelete(DeleteBehavior.SetNull)    // Set FK to null when parent deleted
.OnDelete(DeleteBehavior.Restrict)   // Prevent delete if has children
.OnDelete(DeleteBehavior.NoAction)  // No action (database handles)
```

**Ví dụ:**
```csharp
// AppTask → IdentityUser
builder.Entity<AppTask>(b =>
{
    b.HasOne<IdentityUser>()
        .WithMany()
        .HasForeignKey(x => x.AssignedUserId)
        .OnDelete(DeleteBehavior.SetNull);  // Set AssignedUserId = null when user deleted
});
```

---

## Complete Example: Product Entity Configuration

```csharp
builder.Entity<Product>(b =>
{
    // 1. Table
    b.ToTable("Product");
    
    // 2. Configure by convention
    b.ConfigureByConvention();
    
    // 3. Properties
    b.Property(x => x.Name)
        .IsRequired()
        .HasMaxLength(256);
    
    b.Property(x => x.Description)
        .HasMaxLength(1000);
    
    b.Property(x => x.Price)
        .HasColumnType("decimal(18,2)")
        .IsRequired();
    
    b.Property(x => x.Stock)
        .IsRequired()
        .HasDefaultValue(0);
    
    b.Property(x => x.Status)
        .HasDefaultValue(ProductStatus.Draft);
    
    // 4. Indexes
    b.HasIndex(x => x.Status);
    b.HasIndex(x => x.CategoryId);
    b.HasIndex(x => new { x.Status, x.CategoryId });  // Composite
    
    // 5. Unique index
    b.HasIndex(x => x.SKU)
        .IsUnique();
    
    // 6. Relationships (nếu có)
    b.HasOne<Category>()
        .WithMany()
        .HasForeignKey(x => x.CategoryId)
        .OnDelete(DeleteBehavior.SetNull);
});
```

---

## Best Practices

### 1. Luôn Gọi ConfigureByConvention Trước

✅ **Good:**
```csharp
builder.Entity<AppTask>(b =>
{
    b.ConfigureByConvention();  // First
    b.Property(x => x.Title).IsRequired();
});
```

❌ **Bad:**
```csharp
builder.Entity<AppTask>(b =>
{
    b.Property(x => x.Title).IsRequired();
    b.ConfigureByConvention();  // After - might override custom config
});
```

### 2. Specify MaxLength Cho Strings

✅ **Good:**
```csharp
b.Property(x => x.Title)
    .IsRequired()
    .HasMaxLength(255);
```

❌ **Bad:**
```csharp
b.Property(x => x.Title)
    .IsRequired();
    // No MaxLength → NVARCHAR(MAX) - waste space
```

### 3. Tạo Indexes Cho Foreign Keys và Filtering Columns

✅ **Good:**
```csharp
b.HasIndex(x => x.TaskStatus);  // Used in filtering
b.HasIndex(x => x.AssignedUserId);  // Foreign key
```

❌ **Bad:**
```csharp
// No indexes → Slow queries
```

### 4. Sử Dụng DeleteBehavior Phù Hợp

✅ **Good:**
```csharp
.OnDelete(DeleteBehavior.SetNull);  // For optional relationships
.OnDelete(DeleteBehavior.Cascade);  // For required relationships
```

---

## Bài Tập Thực Hành

### Exercise 1: Phân Tích AppTask Configuration

1. Mở `TaskManagementDbContext.cs`
2. Xem configuration của `AppTask`
3. Trả lời:
   - Table name là gì?
   - Properties nào được configure?
   - Có indexes nào?
   - Tại sao cần index trên `TaskStatus`?

### Exercise 2: Configure Product Entity

Configure `Product` entity trong DbContext:

**Requirements:**
1. Table name: "Product"
2. Properties:
   - Name: Required, MaxLength(256)
   - Description: Optional, MaxLength(1000)
   - Price: Required, decimal(18,2)
   - Stock: Required, default 0
   - Status: Required, default Draft
   - SKU: Optional, MaxLength(50), Unique
   - CategoryId: Optional

3. Indexes:
   - Status
   - CategoryId
   - Composite: Status + CategoryId
   - SKU (unique)

4. Relationship (nếu có Category entity):
   - Product → Category (Many-to-One)
   - SetNull on delete

**Solution Template:**
```csharp
builder.Entity<Product>(b =>
{
    b.ToTable("Product");
    b.ConfigureByConvention();
    
    // Properties
    b.Property(x => x.Name)
        .IsRequired()
        .HasMaxLength(256);
    
    b.Property(x => x.Description)
        .HasMaxLength(1000);
    
    b.Property(x => x.Price)
        .HasColumnType("decimal(18,2)")
        .IsRequired();
    
    b.Property(x => x.Stock)
        .IsRequired()
        .HasDefaultValue(0);
    
    b.Property(x => x.Status)
        .IsRequired()
        .HasDefaultValue(ProductStatus.Draft);
    
    b.Property(x => x.SKU)
        .HasMaxLength(50);
    
    // Indexes
    b.HasIndex(x => x.Status);
    b.HasIndex(x => x.CategoryId);
    b.HasIndex(x => new { x.Status, x.CategoryId });
    b.HasIndex(x => x.SKU).IsUnique();
    
    // Relationship (if Category exists)
    // b.HasOne<Category>()
    //     .WithMany()
    //     .HasForeignKey(x => x.CategoryId)
    //     .OnDelete(DeleteBehavior.SetNull);
});
```

### Exercise 3: Tạo Migration

Sau khi configure:

1. Tạo migration:
```bash
dotnet ef migrations add Configure_Product_Entity --project . --startup-project ../HttpApi.Host
```

2. Xem migration file:
   - Verify table structure
   - Verify indexes
   - Verify constraints

3. Apply migration:
```bash
dotnet ef database update --project . --startup-project ../HttpApi.Host
```

4. Verify trong database:
   - Check table structure
   - Check indexes
   - Check constraints

### Exercise 4: Optimize Indexes

Phân tích queries trong `ProductAppService.GetListAsync`:

1. Xem filtering và sorting
2. Tạo indexes phù hợp:
   - Filter by Status → Index on Status
   - Filter by CategoryId → Index on CategoryId
   - Filter by Price range → Index on Price?
   - Sort by Name → Index on Name?
   - Composite indexes cho common queries

---

## Tóm Tắt

### Key Concepts

1. **Entity Configuration:**
   - `OnModelCreating` method
   - `ConfigureByConvention()` - Auto configure base properties
   - Fluent API for custom configuration

2. **Table Configuration:**
   - `ToTable()` - Table name và schema
   - Prefix và schema constants

3. **Property Configuration:**
   - `IsRequired()` / `IsRequired(false)`
   - `HasMaxLength()`
   - `HasColumnName()`
   - `HasColumnType()`
   - `HasDefaultValue()`

4. **Index Configuration:**
   - Single column index
   - Composite index
   - Unique index
   - Filtered index

5. **Relationship Configuration:**
   - One-to-Many
   - Many-to-One
   - One-to-One
   - Many-to-Many
   - Delete behaviors

### Common Patterns

- **Always call ConfigureByConvention first**
- **Specify MaxLength for strings**
- **Create indexes for foreign keys and filtering columns**
- **Use appropriate DeleteBehavior**

---

## Next Steps

Sau khi hiểu Entity Framework Configuration, bạn sẽ học về:
- **Bài 10:** API Controllers

---

## Questions?

Nếu có câu hỏi, hãy hỏi mentor hoặc tham khảo:
- [EF Core Model Configuration](https://learn.microsoft.com/en-us/ef/core/modeling/)
- [EF Core Relationships](https://learn.microsoft.com/en-us/ef/core/modeling/relationships)
- [EF Core Indexes](https://learn.microsoft.com/en-us/ef/core/modeling/indexes)
