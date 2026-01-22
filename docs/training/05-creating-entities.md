# Bài 5: Tạo Entity và Domain Model

## Mục Tiêu

Sau bài này, bạn sẽ:
- ✅ Hiểu Entity là gì trong ABP
- ✅ Biết các loại Entity base classes
- ✅ Biết cách tạo Entity mới
- ✅ Hiểu khi nào dùng loại Entity nào
- ✅ Biết cách design Entity properties
- ✅ Hiểu Domain Model và Business Rules

## Entity là gì?

### Định Nghĩa

**Entity** là một class đại diện cho một **business object** trong domain của ứng dụng.

**Ví dụ:**
- `AppTask` - đại diện cho một task
- `Product` - đại diện cho một sản phẩm
- `Order` - đại diện cho một đơn hàng

### Entity vs Database Table

- **Entity:** Class trong code (C#)
- **Table:** Bảng trong database
- **EF Core:** Map Entity → Table

```
Entity (C# Class)     →    Table (Database)
AppTask              →    AppTask
```

---

## Entity Base Classes trong ABP

ABP cung cấp nhiều base classes cho Entity:

### 1. Entity<TKey>

**Cơ bản nhất - chỉ có Primary Key:**

```csharp
public class MyEntity : Entity<Guid>
{
    public string Name { get; set; }
}
```

**Properties tự động:**
- `Id` (TKey) - Primary key

**Khi nào dùng:**
- Entity đơn giản, không cần audit
- Value objects

### 2. CreationAuditedEntity<TKey>

**Có thêm Creation Audit:**

```csharp
public class MyEntity : CreationAuditedEntity<Guid>
{
    public string Name { get; set; }
}
```

**Properties tự động:**
- `Id` (TKey)
- `CreationTime` (DateTime)
- `CreatorId` (Guid?)

**Khi nào dùng:**
- Cần track ai tạo và khi nào
- Không cần track modifications

### 3. AuditedEntity<TKey>

**Có Creation và Modification Audit:**

```csharp
public class MyEntity : AuditedEntity<Guid>
{
    public string Name { get; set; }
}
```

**Properties tự động:**
- `Id` (TKey)
- `CreationTime` (DateTime)
- `CreatorId` (Guid?)
- `LastModificationTime` (DateTime?)
- `LastModifierId` (Guid?)

**Khi nào dùng:**
- Cần track cả creation và modification
- Không cần soft delete

### 4. FullAuditedEntity<TKey>

**Có đầy đủ Audit + Soft Delete:**

```csharp
public class MyEntity : FullAuditedEntity<Guid>
{
    public string Name { get; set; }
}
```

**Properties tự động:**
- `Id` (TKey)
- `CreationTime` (DateTime)
- `CreatorId` (Guid?)
- `LastModificationTime` (DateTime?)
- `LastModifierId` (Guid?)
- `IsDeleted` (bool)
- `DeletionTime` (DateTime?)
- `DeleterId` (Guid?)

**Khi nào dùng:**
- Cần soft delete (không xóa thật khỏi database)
- Cần đầy đủ audit trail

### 5. AggregateRoot<TKey>

**Cho Aggregate Root (DDD concept):**

```csharp
public class MyEntity : AggregateRoot<Guid>
{
    public string Name { get; set; }
}
```

**Đặc điểm:**
- Có thể quản lý các entities khác
- Có domain events
- Consistency boundary

**Khi nào dùng:**
- Entity là root của aggregate
- Cần quản lý child entities

### 6. AuditedAggregateRoot<TKey>

**Kết hợp Audit + AggregateRoot:**

```csharp
public class AppTask : AuditedAggregateRoot<Guid>
{
    public string Title { get; set; }
}
```

**Đây là loại phổ biến nhất!**

**Properties tự động:**
- Tất cả từ `FullAuditedEntity`
- Plus AggregateRoot features

**Khi nào dùng:**
- Hầu hết các entities trong domain
- Cần audit + có thể là aggregate root

---

## Ví Dụ: AppTask Entity

**File: `Domain/AppTasks/AppTask.cs`**

```csharp
using System;
using Volo.Abp.Domain.Entities.Auditing;

namespace Acme.TaskManagement.AppTasks
{
    public class AppTask : AuditedAggregateRoot<Guid>
    {
        public string Title { get; set; } = string.Empty;
        public string Description { get; set; } = string.Empty;
        public TaskStatus TaskStatus { get; set; }
        public Guid? AssignedUserId { get; set; }
    }
}
```

### Giải Thích

1. **`AuditedAggregateRoot<Guid>`:**
   - Primary key: `Guid`
   - Có đầy đủ audit properties
   - Có thể là aggregate root

2. **Properties:**
   - `Title`: Required string
   - `Description`: Optional string
   - `TaskStatus`: Enum từ Domain.Shared
   - `AssignedUserId`: Foreign key đến Identity User (nullable)

3. **Auto Properties (từ base class):**
   - `Id` (Guid)
   - `CreationTime` (DateTime)
   - `CreatorId` (Guid?)
   - `LastModificationTime` (DateTime?)
   - `LastModifierId` (Guid?)
   - `IsDeleted` (bool)
   - `DeletionTime` (DateTime?)
   - `DeleterId` (Guid?)

---

## Cách Tạo Entity Mới

### Bước 1: Chọn Base Class

**Câu hỏi:**
- Cần audit? → Dùng `Audited*`
- Cần soft delete? → Dùng `FullAudited*` hoặc `AuditedAggregateRoot`
- Là aggregate root? → Dùng `*AggregateRoot`
- Đơn giản? → Dùng `Entity<TKey>`

**Recommendation:** Hầu hết cases → `AuditedAggregateRoot<Guid>`

### Bước 2: Định Nghĩa Properties

```csharp
public class Product : AuditedAggregateRoot<Guid>
{
    // Required properties
    public string Name { get; set; } = string.Empty;
    
    // Optional properties
    public string? Description { get; set; }
    
    // Value types
    public decimal Price { get; set; }
    public int Stock { get; set; }
    
    // Enums
    public ProductStatus Status { get; set; }
    
    // Foreign keys
    public Guid? CategoryId { get; set; }
    
    // Navigation properties (optional)
    // public Category Category { get; set; }
}
```

### Bước 3: Đặt File Đúng Vị Trí

```
Domain/
└── Products/
    └── Product.cs
```

**Namespace:**
```csharp
namespace Acme.TaskManagement.Products
{
    public class Product : AuditedAggregateRoot<Guid>
    {
        // ...
    }
}
```

---

## Design Entity Properties

### 1. Property Types

#### String Properties

```csharp
// Required string
public string Title { get; set; } = string.Empty;

// Optional string
public string? Description { get; set; }
```

**Best Practice:**
- Required: `= string.Empty` (tránh null)
- Optional: `string?` với nullable

#### Value Types

```csharp
public int Quantity { get; set; }
public decimal Price { get; set; }
public DateTime CreatedDate { get; set; }
public bool IsActive { get; set; }
```

#### Enums

```csharp
public TaskStatus TaskStatus { get; set; }
public ProductStatus Status { get; set; }
```

**Định nghĩa enum trong Domain.Shared:**
```csharp
namespace Acme.TaskManagement.Products
{
    public enum ProductStatus
    {
        Draft = 0,
        Active = 1,
        Inactive = 2,
        Discontinued = 3
    }
}
```

#### Foreign Keys

```csharp
// Nullable foreign key
public Guid? AssignedUserId { get; set; }
public Guid? CategoryId { get; set; }

// Required foreign key
public Guid OrderId { get; set; }
```

### 2. Navigation Properties

**Optional - chỉ dùng khi cần:**

```csharp
public class Order : AuditedAggregateRoot<Guid>
{
    public Guid CustomerId { get; set; }
    
    // Navigation property
    public Customer Customer { get; set; }
}
```

**Lưu ý:**
- Navigation properties không được serialize trong DTOs
- Có thể gây circular reference
- Chỉ dùng khi thực sự cần

### 3. Collections

```csharp
public class Order : AuditedAggregateRoot<Guid>
{
    // Collection of child entities
    public List<OrderItem> Items { get; set; } = new();
}
```

---

## Domain Model và Business Rules

### Domain Model

**Domain Model** là representation của business domain trong code.

**Ví dụ:**
- Task Management domain → `AppTask` entity
- E-commerce domain → `Product`, `Order`, `Customer` entities

### Business Rules trong Entity

**Có thể thêm business logic vào Entity:**

```csharp
public class AppTask : AuditedAggregateRoot<Guid>
{
    public string Title { get; set; } = string.Empty;
    public TaskStatus TaskStatus { get; set; }
    
    // Business method
    public void Complete()
    {
        if (TaskStatus == TaskStatus.Completed)
        {
            throw new BusinessException("Task is already completed");
        }
        
        TaskStatus = TaskStatus.Completed;
    }
    
    // Business validation
    public bool CanBeAssigned()
    {
        return TaskStatus != TaskStatus.Completed;
    }
}
```

**Lưu ý:**
- Business logic đơn giản → có thể trong Entity
- Business logic phức tạp → nên trong Application Service hoặc Domain Service

---

## Best Practices

### 1. Chọn Đúng Base Class

✅ **Good:**
```csharp
public class AppTask : AuditedAggregateRoot<Guid>
{
    // Most cases
}
```

❌ **Bad:**
```csharp
public class AppTask : Entity<Guid>
{
    // Missing audit properties
}
```

### 2. Sử Dụng Guid Cho Primary Key

✅ **Good:**
```csharp
public class AppTask : AuditedAggregateRoot<Guid>
{
    // Guid is recommended
}
```

❌ **Bad (trong một số cases):**
```csharp
public class AppTask : AuditedAggregateRoot<int>
{
    // Int có thể expose business info (số lượng records)
}
```

**Lý do dùng Guid:**
- Không expose business info
- Distributed systems friendly
- Unique across databases

### 3. Initialize Properties

✅ **Good:**
```csharp
public string Title { get; set; } = string.Empty;
public List<OrderItem> Items { get; set; } = new();
```

❌ **Bad:**
```csharp
public string Title { get; set; };  // Could be null
public List<OrderItem> Items { get; set; };  // Could be null
```

### 4. Sử Dụng Enums Cho Status

✅ **Good:**
```csharp
public TaskStatus TaskStatus { get; set; }
```

❌ **Bad:**
```csharp
public string Status { get; set; }  // Magic strings
```

### 5. Nullable Cho Optional Properties

✅ **Good:**
```csharp
public string? Description { get; set; }
public Guid? AssignedUserId { get; set; }
```

❌ **Bad:**
```csharp
public string Description { get; set; } = string.Empty;  // Not really optional
public Guid AssignedUserId { get; set; } = Guid.Empty;  // Magic value
```

---

## Bài Tập Thực Hành

### Exercise 1: Phân Tích AppTask Entity

1. Mở `Domain/AppTasks/AppTask.cs`
2. Trả lời:
   - Tại sao dùng `AuditedAggregateRoot<Guid>`?
   - Properties nào là required? Optional?
   - Có properties nào từ base class không?
   - `AssignedUserId` là gì? Tại sao nullable?

### Exercise 2: Tạo Product Entity

Tạo Entity `Product` mới:

**Requirements:**
- Name (required, string)
- Description (optional, string)
- Price (required, decimal, > 0)
- Stock (required, int, >= 0)
- Status (enum: Draft, Active, Inactive, Discontinued)
- CategoryId (optional, Guid)

**Steps:**
1. Tạo enum `ProductStatus` trong `Domain.Shared/Products/`
2. Tạo class `Product` trong `Domain/Products/`
3. Chọn base class phù hợp
4. Định nghĩa properties
5. Verify code compiles

**Solution Template:**
```csharp
// Domain.Shared/Products/ProductStatus.cs
namespace Acme.TaskManagement.Products
{
    public enum ProductStatus
    {
        Draft = 0,
        Active = 1,
        Inactive = 2,
        Discontinued = 3
    }
}

// Domain/Products/Product.cs
using System;
using Volo.Abp.Domain.Entities.Auditing;

namespace Acme.TaskManagement.Products
{
    public class Product : AuditedAggregateRoot<Guid>
    {
        public string Name { get; set; } = string.Empty;
        public string? Description { get; set; }
        public decimal Price { get; set; }
        public int Stock { get; set; }
        public ProductStatus Status { get; set; }
        public Guid? CategoryId { get; set; }
    }
}
```

### Exercise 3: Thêm Business Methods

Thêm business methods vào `Product`:

```csharp
public class Product : AuditedAggregateRoot<Guid>
{
    // ... existing properties
    
    // Business method: Reduce stock
    public void ReduceStock(int quantity)
    {
        if (quantity <= 0)
        {
            throw new ArgumentException("Quantity must be positive");
        }
        
        if (Stock < quantity)
        {
            throw new BusinessException("Insufficient stock");
        }
        
        Stock -= quantity;
    }
    
    // Business method: Activate product
    public void Activate()
    {
        if (Status == ProductStatus.Active)
        {
            throw new BusinessException("Product is already active");
        }
        
        Status = ProductStatus.Active;
    }
    
    // Business validation
    public bool IsAvailable()
    {
        return Status == ProductStatus.Active && Stock > 0;
    }
}
```

### Exercise 4: So Sánh Entity Base Classes

Tạo 3 entities với base classes khác nhau:

1. `SimpleEntity : Entity<Guid>` - chỉ có Id
2. `BasicEntity : CreationAuditedEntity<Guid>` - có creation audit
3. `FullEntity : FullAuditedEntity<Guid>` - có đầy đủ audit

So sánh properties của mỗi entity.

---

## Tóm Tắt

### Key Concepts

1. **Entity:**
   - Đại diện cho business object
   - Map với database table

2. **Entity Base Classes:**
   - `Entity<TKey>` - Basic
   - `CreationAuditedEntity<TKey>` - Creation audit
   - `AuditedEntity<TKey>` - Creation + Modification audit
   - `FullAuditedEntity<TKey>` - Full audit + Soft delete
   - `AggregateRoot<TKey>` - DDD aggregate root
   - `AuditedAggregateRoot<TKey>` - Recommended cho hầu hết cases

3. **Property Design:**
   - Required: `= string.Empty` hoặc value type
   - Optional: `string?` hoặc nullable value type
   - Enums cho status
   - Guid cho foreign keys

4. **Business Rules:**
   - Có thể thêm business methods vào Entity
   - Complex logic → Application Service hoặc Domain Service

### Common Patterns

- **Primary Key:** `Guid` (recommended)
- **Base Class:** `AuditedAggregateRoot<Guid>` (most cases)
- **Required String:** `= string.Empty`
- **Optional String:** `string?`
- **Status:** Enum

---

## Next Steps

Sau khi tạo Entity, bạn sẽ học về:
- **Bài 6:** DTOs và Application Contracts
- **Bài 7:** Application Services - Business Logic

---

## Questions?

Nếu có câu hỏi, hãy hỏi mentor hoặc tham khảo:
- [ABP Entities](https://docs.abp.io/en/abp/latest/Entities)
- [Domain Driven Design](https://docs.abp.io/en/abp/latest/Domain-Driven-Design)
- [Entity Framework Core](https://learn.microsoft.com/en-us/ef/core/)
