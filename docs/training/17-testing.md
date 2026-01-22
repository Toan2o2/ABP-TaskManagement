# Bài 17: Testing (Optional nhưng Recommended)

## Mục Tiêu

Sau bài này, bạn sẽ:
- ✅ Hiểu cách test Application Services trong ABP
- ✅ Biết cách viết unit tests
- ✅ Biết cách viết integration tests
- ✅ Hiểu test patterns trong ABP
- ✅ Biết cách test Angular components (optional)

## Tại Sao Cần Testing?

### Lợi Ích

1. **Catch Bugs Early:** Phát hiện lỗi sớm
2. **Confidence:** Tự tin khi refactor
3. **Documentation:** Tests là documentation sống
4. **Regression Prevention:** Tránh bugs cũ quay lại

### Testing Pyramid

```
        /\
       /  \      E2E Tests (ít)
      /____\
     /      \    Integration Tests (vừa)
    /________\
   /          \  Unit Tests (nhiều)
  /____________\
```

---

## Unit Testing Application Services

### Test Project Structure

```
test/
└── Acme.TaskManagement.Application.Tests/
    ├── TaskManagementApplicationTestBase.cs
    ├── TaskManagementApplicationTestModule.cs
    └── Products/
        └── ProductAppServiceTests.cs
```

### Test Base Class

**File: `TaskManagementApplicationTestBase.cs`**

```csharp
using System.Threading.Tasks;
using Volo.Abp;
using Volo.Abp.Modularity;

namespace Acme.TaskManagement;

public abstract class TaskManagementApplicationTestBase : AbpIntegratedTest<TaskManagementApplicationTestModule>
{
    protected override void SetAbpApplicationCreationOptions(AbpApplicationCreationOptions options)
    {
        options.UseAutofac();
    }
}
```

**Giải thích:**
- `AbpIntegratedTest<T>`: Base class cho integration tests
- Tự động setup ABP application
- Tự động setup database (in-memory)

### Test Module

**File: `TaskManagementApplicationTestModule.cs`**

```csharp
using Volo.Abp.Modularity;

namespace Acme.TaskManagement;

[DependsOn(
    typeof(TaskManagementApplicationModule),
    typeof(TaskManagementDomainTestModule)
)]
public class TaskManagementApplicationTestModule : AbpModule
{
}
```

### Example: ProductAppService Tests

**File: `Products/ProductAppServiceTests.cs`**

```csharp
using System;
using System.Threading.Tasks;
using Shouldly;
using Volo.Abp.Application.Dtos;
using Xunit;

namespace Acme.TaskManagement.Products;

public class ProductAppServiceTests : TaskManagementApplicationTestBase
{
    private readonly IProductAppService _productAppService;

    public ProductAppServiceTests()
    {
        _productAppService = GetRequiredService<IProductAppService>();
    }

    [Fact]
    public async Task Should_Create_Product()
    {
        // Arrange
        var input = new CreateProductDto
        {
            Name = "Test Product",
            Description = "Test Description",
            Price = 100.50m,
            Stock = 10,
            Status = ProductStatus.Active
        };

        // Act
        var result = await _productAppService.CreateAsync(input);

        // Assert
        result.ShouldNotBeNull();
        result.Id.ShouldNotBe(Guid.Empty);
        result.Name.ShouldBe(input.Name);
        result.Price.ShouldBe(input.Price);
        result.Stock.ShouldBe(input.Stock);
        result.Status.ShouldBe(input.Status);
    }

    [Fact]
    public async Task Should_Get_Product_By_Id()
    {
        // Arrange
        var createInput = new CreateProductDto
        {
            Name = "Test Product",
            Price = 100m,
            Stock = 10,
            Status = ProductStatus.Active
        };
        var created = await _productAppService.CreateAsync(createInput);

        // Act
        var result = await _productAppService.GetAsync(created.Id);

        // Assert
        result.ShouldNotBeNull();
        result.Id.ShouldBe(created.Id);
        result.Name.ShouldBe(createInput.Name);
    }

    [Fact]
    public async Task Should_Get_List_Of_Products()
    {
        // Arrange
        await CreateTestProducts();

        // Act
        var result = await _productAppService.GetListAsync(new GetProductListDto
        {
            MaxResultCount = 10,
            SkipCount = 0
        });

        // Assert
        result.ShouldNotBeNull();
        result.Items.ShouldNotBeNull();
        result.Items.Count.ShouldBeGreaterThan(0);
        result.TotalCount.ShouldBeGreaterThan(0);
    }

    [Fact]
    public async Task Should_Update_Product()
    {
        // Arrange
        var createInput = new CreateProductDto
        {
            Name = "Original Name",
            Price = 100m,
            Stock = 10,
            Status = ProductStatus.Active
        };
        var created = await _productAppService.CreateAsync(createInput);

        var updateInput = new UpdateProductDto
        {
            Name = "Updated Name",
            Price = 200m,
            Stock = 20,
            Status = ProductStatus.Inactive
        };

        // Act
        var result = await _productAppService.UpdateAsync(created.Id, updateInput);

        // Assert
        result.ShouldNotBeNull();
        result.Name.ShouldBe(updateInput.Name);
        result.Price.ShouldBe(updateInput.Price);
        result.Stock.ShouldBe(updateInput.Stock);
        result.Status.ShouldBe(updateInput.Status);
    }

    [Fact]
    public async Task Should_Delete_Product()
    {
        // Arrange
        var createInput = new CreateProductDto
        {
            Name = "To Delete",
            Price = 100m,
            Stock = 10,
            Status = ProductStatus.Active
        };
        var created = await _productAppService.CreateAsync(createInput);

        // Act
        await _productAppService.DeleteAsync(created.Id);

        // Assert
        await Should.ThrowAsync<Exception>(async () =>
        {
            await _productAppService.GetAsync(created.Id);
        });
    }

    [Fact]
    public async Task Should_Filter_Products_By_Status()
    {
        // Arrange
        await CreateTestProducts();

        // Act
        var result = await _productAppService.GetListAsync(new GetProductListDto
        {
            Status = ProductStatus.Active,
            MaxResultCount = 10,
            SkipCount = 0
        });

        // Assert
        result.Items.ShouldAllBe(p => p.Status == ProductStatus.Active);
    }

    [Fact]
    public async Task Should_Filter_Products_By_Price_Range()
    {
        // Arrange
        await CreateTestProducts();

        // Act
        var result = await _productAppService.GetListAsync(new GetProductListDto
        {
            MinPrice = 50m,
            MaxPrice = 150m,
            MaxResultCount = 10,
            SkipCount = 0
        });

        // Assert
        result.Items.ShouldAllBe(p => p.Price >= 50m && p.Price <= 150m);
    }

    [Fact]
    public async Task Should_Sort_Products_By_Name()
    {
        // Arrange
        await CreateTestProducts();

        // Act
        var result = await _productAppService.GetListAsync(new GetProductListDto
        {
            Sorting = "Name",
            MaxResultCount = 10,
            SkipCount = 0
        });

        // Assert
        result.Items.ShouldBeInOrder(SortDirection.Ascending, p => p.Name);
    }

    private async Task CreateTestProducts()
    {
        await _productAppService.CreateAsync(new CreateProductDto
        {
            Name = "Product A",
            Price = 100m,
            Stock = 10,
            Status = ProductStatus.Active
        });

        await _productAppService.CreateAsync(new CreateProductDto
        {
            Name = "Product B",
            Price = 200m,
            Stock = 20,
            Status = ProductStatus.Inactive
        });

        await _productAppService.CreateAsync(new CreateProductDto
        {
            Name = "Product C",
            Price = 150m,
            Stock = 15,
            Status = ProductStatus.Active
        });
    }
}
```

### Test Patterns

#### 1. AAA Pattern

```csharp
[Fact]
public async Task Should_Create_Product()
{
    // Arrange - Setup test data
    var input = new CreateProductDto { ... };
    
    // Act - Execute method
    var result = await _productAppService.CreateAsync(input);
    
    // Assert - Verify results
    result.ShouldNotBeNull();
    result.Name.ShouldBe(input.Name);
}
```

#### 2. Test Data Builders

```csharp
private CreateProductDto CreateProductDto(string name = "Test Product", decimal price = 100m)
{
    return new CreateProductDto
    {
        Name = name,
        Price = price,
        Stock = 10,
        Status = ProductStatus.Active
    };
}
```

#### 3. Helper Methods

```csharp
private async Task<ProductDto> CreateTestProduct()
{
    return await _productAppService.CreateAsync(new CreateProductDto
    {
        Name = "Test Product",
        Price = 100m,
        Stock = 10,
        Status = ProductStatus.Active
    });
}
```

---

## Integration Testing

### Database Tests

ABP sử dụng in-memory database cho tests:

```csharp
public class TaskManagementApplicationTestBase : AbpIntegratedTest<TaskManagementApplicationTestModule>
{
    // ABP tự động setup in-memory database
    // Mỗi test có isolated database
}
```

### Testing với Real Database (Optional)

```csharp
protected override void SetAbpApplicationCreationOptions(AbpApplicationCreationOptions options)
{
    options.UseAutofac();
    // Configure real database connection if needed
}
```

---

## Testing Angular Components (Optional)

### Setup

```bash
npm install --save-dev @angular/testing
```

### Example Test

```typescript
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ProductComponent } from './product.component';
import { ProductService } from '../proxy/products/product.service';
import { of } from 'rxjs';

describe('ProductComponent', () => {
  let component: ProductComponent;
  let fixture: ComponentFixture<ProductComponent>;
  let productService: jasmine.SpyObj<ProductService>;

  beforeEach(async () => {
    const productServiceSpy = jasmine.createSpyObj('ProductService', ['getList', 'create', 'update', 'delete']);

    await TestBed.configureTestingModule({
      imports: [ProductComponent],
      providers: [
        { provide: ProductService, useValue: productServiceSpy }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(ProductComponent);
    component = fixture.componentInstance;
    productService = TestBed.inject(ProductService) as jasmine.SpyObj<ProductService>;
  });

  it('should load products on init', () => {
    // Arrange
    const mockProducts = {
      items: [{ id: '1', name: 'Test Product' }],
      totalCount: 1
    };
    productService.getList.and.returnValue(of(mockProducts));

    // Act
    component.ngOnInit();

    // Assert
    expect(productService.getList).toHaveBeenCalled();
    expect(component.products.items.length).toBe(1);
  });
});
```

---

## Best Practices

### 1. Test Naming

✅ **Good:**
```csharp
[Fact]
public async Task Should_Create_Product_When_Valid_Input()
```

❌ **Bad:**
```csharp
[Fact]
public async Task Test1()
```

### 2. One Assert Per Test (nếu có thể)

✅ **Good:**
```csharp
[Fact]
public async Task Should_Set_Correct_Name()
{
    var result = await _productAppService.CreateAsync(input);
    result.Name.ShouldBe(input.Name);
}
```

### 3. Test Isolation

✅ **Good:**
```csharp
// Mỗi test độc lập, không phụ thuộc vào test khác
```

❌ **Bad:**
```csharp
// Test phụ thuộc vào test trước đó
```

### 4. Test Edge Cases

✅ **Good:**
```csharp
[Fact]
public async Task Should_Handle_Null_Description()
[Fact]
public async Task Should_Handle_Zero_Price()
[Fact]
public async Task Should_Handle_Negative_Stock()
```

---

## Bài Tập Thực Hành

### Exercise 1: Viết Tests Cho ProductAppService

1. Tạo `ProductAppServiceTests.cs`
2. Viết tests cho:
   - Create
   - Get
   - GetList
   - Update
   - Delete
   - Filtering
   - Sorting

### Exercise 2: Test Edge Cases

Viết tests cho:
- Invalid input (negative price, etc.)
- Empty list
- Not found scenarios

### Exercise 3: Test Permissions

Test permission checks:
- User không có permission → Should throw exception
- User có permission → Should succeed

---

## Tóm Tắt

### Key Concepts

1. **Unit Testing:**
   - Test individual methods
   - Fast execution
   - Isolated

2. **Integration Testing:**
   - Test multiple components together
   - Use real database (in-memory)
   - Slower execution

3. **Test Patterns:**
   - AAA Pattern (Arrange, Act, Assert)
   - Test Data Builders
   - Helper Methods

4. **Best Practices:**
   - Clear test names
   - Test isolation
   - Test edge cases

---

## Next Steps

Sau khi hiểu Testing, bạn sẽ học về:
- **Bài 18:** Deployment và Best Practices

---

## Questions?

Nếu có câu hỏi, hãy hỏi mentor hoặc tham khảo:
- [ABP Testing](https://docs.abp.io/en/abp/latest/Testing)
- [xUnit Documentation](https://xunit.net/)
