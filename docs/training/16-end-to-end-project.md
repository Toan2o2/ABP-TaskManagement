# Bài 16: End-to-End Feature Development

## Mục Tiêu

Sau bài này, bạn sẽ:
- ✅ Có khả năng tạo một feature mới hoàn chỉnh từ đầu đến cuối
- ✅ Biết workflow đầy đủ: Backend → Frontend
- ✅ Biết cách integrate các components lại với nhau
- ✅ Hiểu cách debug và troubleshoot
- ✅ Có kinh nghiệm thực tế với ABP + Angular

## Project: Product Management Feature

### Yêu Cầu

Tạo một **Product Management** feature hoàn chỉnh với:
- Backend: Entity, DTOs, Service, API, Permissions
- Frontend: Component, Routing, Localization
- Full CRUD operations
- Filtering và sorting
- Permission-based access control

---

## Phase 1: Backend Development

### Bước 1: Tạo Entity

**File: `Domain/Products/Product.cs`**

```csharp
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

**File: `Domain.Shared/Products/ProductStatus.cs`**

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

### Bước 2: Tạo DTOs

**File: `Application.Contracts/Products/ProductDto.cs`**

```csharp
using System;
using Volo.Abp.Application.Dtos;

namespace Acme.TaskManagement.Products
{
    public class ProductDto : FullAuditedEntityDto<Guid>
    {
        public string Name { get; set; } = string.Empty;
        public string? Description { get; set; }
        public decimal Price { get; set; }
        public int Stock { get; set; }
        public ProductStatus Status { get; set; }
        public Guid? CategoryId { get; set; }
        public string? CategoryName { get; set; }
    }
}
```

**File: `Application.Contracts/Products/CreateProductDto.cs`**

```csharp
using System.ComponentModel.DataAnnotations;

namespace Acme.TaskManagement.Products
{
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
}
```

**File: `Application.Contracts/Products/UpdateProductDto.cs`**

```csharp
using System.ComponentModel.DataAnnotations;

namespace Acme.TaskManagement.Products
{
    public class UpdateProductDto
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
        
        public ProductStatus Status { get; set; }
        
        public Guid? CategoryId { get; set; }
    }
}
```

**File: `Application.Contracts/Products/GetProductListDto.cs`**

```csharp
using System;
using Volo.Abp.Application.Dtos;

namespace Acme.TaskManagement.Products
{
    public class GetProductListDto : PagedAndSortedResultRequestDto
    {
        public ProductStatus? Status { get; set; }
        public Guid? CategoryId { get; set; }
        public decimal? MinPrice { get; set; }
        public decimal? MaxPrice { get; set; }
        public string? Filter { get; set; }
    }
}
```

### Bước 3: Tạo Application Service Interface

**File: `Application.Contracts/Products/IProductAppService.cs`**

```csharp
using System;
using Volo.Abp.Application.Services;

namespace Acme.TaskManagement.Products
{
    public interface IProductAppService : ICrudAppService<
        ProductDto,
        Guid,
        GetProductListDto,
        CreateProductDto,
        UpdateProductDto>
    {
    }
}
```

### Bước 4: Implement Application Service

**File: `Application/Products/ProductAppService.cs`**

```csharp
using Acme.TaskManagement.Permissions;
using Microsoft.AspNetCore.Authorization;
using System;
using System.Linq;
using System.Threading.Tasks;
using Volo.Abp.Domain.Repositories;

namespace Acme.TaskManagement.Products
{
    [Authorize(ProductManagementPermissions.Default)]
    public class ProductAppService : TaskManagementAppService, IProductAppService
    {
        private readonly IRepository<Product, Guid> _productRepository;

        public ProductAppService(IRepository<Product, Guid> productRepository)
        {
            _productRepository = productRepository;
        }

        [Authorize(ProductManagementPermissions.Default)]
        public virtual async Task<ProductDto> GetAsync(Guid id)
        {
            var entity = await _productRepository.GetAsync(id);
            return ObjectMapper.Map<Product, ProductDto>(entity);
        }

        [Authorize(ProductManagementPermissions.Default)]
        public virtual async Task<PagedResultDto<ProductDto>> GetListAsync(GetProductListDto input)
        {
            var queryable = await _productRepository.GetQueryableAsync();
            var query = ApplyFiltering(queryable, input);

            var totalCount = await AsyncExecuter.CountAsync(query);

            if (string.IsNullOrWhiteSpace(input.Sorting))
            {
                query = query.OrderByDescending(x => x.CreationTime);
            }
            else
            {
                query = ApplySorting(query, input.Sorting);
            }

            var items = await AsyncExecuter.ToListAsync(
                query.Skip(input.SkipCount).Take(input.MaxResultCount)
            );

            var dtos = ObjectMapper.Map<List<Product>, List<ProductDto>>(items);
            return new PagedResultDto<ProductDto>(totalCount, dtos);
        }

        [Authorize(ProductManagementPermissions.Create)]
        public virtual async Task<ProductDto> CreateAsync(CreateProductDto input)
        {
            var entity = ObjectMapper.Map<CreateProductDto, Product>(input);
            entity = await _productRepository.InsertAsync(entity, autoSave: true);
            return ObjectMapper.Map<Product, ProductDto>(entity);
        }

        [Authorize(ProductManagementPermissions.Edit)]
        public virtual async Task<ProductDto> UpdateAsync(Guid id, UpdateProductDto input)
        {
            var entity = await _productRepository.GetAsync(id);
            ObjectMapper.Map(input, entity);
            entity = await _productRepository.UpdateAsync(entity, autoSave: true);
            return ObjectMapper.Map<Product, ProductDto>(entity);
        }

        [Authorize(ProductManagementPermissions.Delete)]
        public virtual async Task DeleteAsync(Guid id)
        {
            await _productRepository.DeleteAsync(id, autoSave: true);
        }

        private static IQueryable<Product> ApplyFiltering(IQueryable<Product> query, GetProductListDto input)
        {
            if (input.Status.HasValue)
            {
                query = query.Where(x => x.Status == input.Status.Value);
            }

            if (input.CategoryId.HasValue)
            {
                query = query.Where(x => x.CategoryId == input.CategoryId.Value);
            }

            if (input.MinPrice.HasValue)
            {
                query = query.Where(x => x.Price >= input.MinPrice.Value);
            }

            if (input.MaxPrice.HasValue)
            {
                query = query.Where(x => x.Price <= input.MaxPrice.Value);
            }

            if (!string.IsNullOrWhiteSpace(input.Filter))
            {
                query = query.Where(x =>
                    x.Name.Contains(input.Filter) ||
                    (x.Description != null && x.Description.Contains(input.Filter)));
            }

            return query;
        }

        private static IQueryable<Product> ApplySorting(IQueryable<Product> query, string sorting)
        {
            var parts = sorting.Trim().Split(' ', StringSplitOptions.RemoveEmptyEntries);
            var field = parts.Length > 0 ? parts[0] : string.Empty;
            var desc = parts.Length > 1 && parts[1].Equals("DESC", StringComparison.OrdinalIgnoreCase);

            return field.ToLowerInvariant() switch
            {
                "name" => desc ? query.OrderByDescending(x => x.Name) : query.OrderBy(x => x.Name),
                "price" => desc ? query.OrderByDescending(x => x.Price) : query.OrderBy(x => x.Price),
                "stock" => desc ? query.OrderByDescending(x => x.Stock) : query.OrderBy(x => x.Stock),
                "creationtime" => desc ? query.OrderByDescending(x => x.CreationTime) : query.OrderBy(x => x.CreationTime),
                _ => query.OrderByDescending(x => x.CreationTime)
            };
        }
    }
}
```

### Bước 5: Configure AutoMapper

**File: `Application/TaskManagementApplicationAutoMapperProfile.cs`**

```csharp
// Thêm vào constructor
CreateMap<Product, ProductDto>();
CreateMap<CreateProductDto, Product>();
CreateMap<UpdateProductDto, Product>();
```

### Bước 6: Configure Entity trong DbContext

**File: `EntityFrameworkCore/EntityFrameworkCore/TaskManagementDbContext.cs`**

```csharp
// Thêm DbSet
public DbSet<Product> Products { get; set; }

// Trong OnModelCreating
builder.Entity<Product>(b =>
{
    b.ToTable("Product");
    b.ConfigureByConvention();
    b.Property(x => x.Name).IsRequired().HasMaxLength(256);
    b.Property(x => x.Description).HasMaxLength(1000);
    b.Property(x => x.Price).HasColumnType("decimal(18,2)").IsRequired();
    b.Property(x => x.Stock).IsRequired().HasDefaultValue(0);
    b.Property(x => x.Status).IsRequired().HasDefaultValue(ProductStatus.Draft);
    b.HasIndex(x => x.Status);
    b.HasIndex(x => x.CategoryId);
});
```

### Bước 7: Tạo Permissions

**File: `Application.Contracts/Permissions/ProductManagementPermissions.cs`**

```csharp
namespace Acme.TaskManagement.Permissions;

public static class ProductManagementPermissions
{
    public const string GroupName = "ProductManagement";
    public const string Default = GroupName;
    public const string Create = GroupName + ".Create";
    public const string Edit = GroupName + ".Edit";
    public const string Delete = GroupName + ".Delete";
}
```

**File: `Application.Contracts/Permissions/TaskManagementPermissionDefinitionProvider.cs`**

```csharp
// Thêm vào Define method
var productGroup = context.AddGroup(
    ProductManagementPermissions.GroupName,
    L("Permission:ProductManagement")
);

var productManagement = productGroup.AddPermission(
    ProductManagementPermissions.Default,
    L("Permission:ProductManagement")
);

productManagement.AddChild(ProductManagementPermissions.Create, L("Permission:ProductManagement.Create"));
productManagement.AddChild(ProductManagementPermissions.Edit, L("Permission:ProductManagement.Edit"));
productManagement.AddChild(ProductManagementPermissions.Delete, L("Permission:ProductManagement.Delete"));
```

### Bước 8: Tạo Migration

```bash
dotnet ef migrations add Added_Product --project . --startup-project ../HttpApi.Host
dotnet ef database update --project . --startup-project ../HttpApi.Host
```

### Bước 9: Test Backend với Swagger

1. Start backend
2. Mở Swagger: `https://localhost:44315/swagger`
3. Test các endpoints:
   - GET `/api/app/product` - Get list
   - GET `/api/app/product/{id}` - Get single
   - POST `/api/app/product` - Create
   - PUT `/api/app/product/{id}` - Update
   - DELETE `/api/app/product/{id}` - Delete

---

## Phase 2: Frontend Development

### Bước 10: Generate Proxy

```bash
abp generate-proxy -t ng -u https://localhost:44315
```

Verify generated files:
- `proxy/products/product.service.ts`
- `proxy/products/models.ts`

### Bước 11: Tạo Component

**File: `products/product.component.ts`**

```typescript
import { ListService, PagedResultDto, LocalizationService } from '@abp/ng.core';
import { Component, OnInit, inject } from '@angular/core';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { ConfirmationService, Confirmation } from '@abp/ng.theme.shared';
import { ProductService } from '../proxy/products/product.service';
import { ProductDto, CreateProductDto, UpdateProductDto, ProductStatus } from '../proxy/products/models';
import { CommonModule } from '@angular/common';
import { SharedModule } from '../shared/shared.module';

@Component({
  selector: 'app-product',
  standalone: true,
  imports: [CommonModule, SharedModule, ReactiveFormsModule],
  templateUrl: './product.component.html',
  providers: [ListService],
})
export class ProductComponent implements OnInit {
  products = { items: [], totalCount: 0 } as PagedResultDto<ProductDto>;
  form: FormGroup;
  selectedProduct = {} as ProductDto;
  isModalOpen = false;
  private localizationService = inject(LocalizationService);
  
  statusOptions = [
    { value: 0, labelKey: '::Product:Draft' },
    { value: 1, labelKey: '::Product:Active' },
    { value: 2, labelKey: '::Product:Inactive' },
    { value: 3, labelKey: '::Product:Discontinued' },
  ];
  
  constructor(
    public readonly list: ListService,
    private productService: ProductService,
    private fb: FormBuilder,
    private confirmation: ConfirmationService
  ) {}
  
  ngOnInit() {
    const productStreamCreator = (query) => this.productService.getList(query);
    this.list.hookToQuery(productStreamCreator).subscribe((response) => {
      this.products = response;
    });
  }
  
  createProduct() {
    this.selectedProduct = {} as ProductDto;
    this.buildForm();
    this.isModalOpen = true;
  }
  
  editProduct(id: string) {
    this.productService.get(id).subscribe((product) => {
      this.selectedProduct = product;
      this.buildForm();
      this.isModalOpen = true;
    });
  }
  
  buildForm() {
    this.form = this.fb.group({
      name: [this.selectedProduct.name || '', [Validators.required, Validators.maxLength(256)]],
      description: [this.selectedProduct.description || ''],
      price: [this.selectedProduct.price || 0, [Validators.required, Validators.min(0.01)]],
      stock: [this.selectedProduct.stock || 0, [Validators.required, Validators.min(0)]],
      status: [this.selectedProduct.status !== undefined ? this.selectedProduct.status : 0, Validators.required],
      categoryId: [this.selectedProduct.categoryId || null],
    });
  }
  
  save() {
    if (this.form.invalid) {
      return;
    }
    const request = this.selectedProduct.id
      ? this.productService.update(this.selectedProduct.id, this.form.value as UpdateProductDto)
      : this.productService.create(this.form.value as CreateProductDto);
    request.subscribe(() => {
      this.isModalOpen = false;
      this.form.reset();
      this.list.get();
    });
  }
  
  delete(id: string) {
    this.confirmation.warn('::AreYouSureToDelete', '::AreYouSure').subscribe((status) => {
      if (status === Confirmation.Status.confirm) {
        this.productService.delete(id).subscribe(() => this.list.get());
      }
    });
  }
  
  getStatusLabelKey(status: number): string {
    const found = this.statusOptions.find((s) => s.value === status);
    return found ? found.labelKey : '::Unknown';
  }
  
  getStatusBadgeClass(status: number): string {
    const classMap = {
      0: 'badge bg-secondary',
      1: 'badge bg-success',
      2: 'badge bg-warning',
      3: 'badge bg-danger',
    };
    return classMap[status] || 'badge bg-secondary';
  }
}
```

### Bước 12: Tạo Template

**File: `products/product.component.html`**

```html
<div class="card">
  <div class="card-header">
    <div class="row">
      <div class="col col-md-6">
        <h5 class="card-title">{{ '::Menu:Products' | abpLocalization }}</h5>
      </div>
      <div class="col col-md-6 text-end">
        <button *abpPermission="'ProductManagement.Create'" 
                class="btn btn-primary" 
                type="button" 
                (click)="createProduct()">
          <i class="fa fa-plus me-1"></i>
          <span>{{ '::NewProduct' | abpLocalization }}</span>
        </button>
      </div>
    </div>
  </div>
  <div class="card-body">
    <ngx-datatable [rows]="products.items" [count]="products.totalCount" [list]="list" default>
      <ngx-datatable-column [name]="'::Product:Name' | abpLocalization" prop="name"></ngx-datatable-column>
      <ngx-datatable-column [name]="'::Product:Price' | abpLocalization" prop="price">
        <ng-template let-row="row" ngx-datatable-cell-template>
          {{ row.price | number:'1.2-2' }}
        </ng-template>
      </ngx-datatable-column>
      <ngx-datatable-column [name]="'::Product:Stock' | abpLocalization" prop="stock"></ngx-datatable-column>
      <ngx-datatable-column [name]="'::Product:Status' | abpLocalization" prop="status">
        <ng-template let-row="row" ngx-datatable-cell-template>
          <span [ngClass]="getStatusBadgeClass(row.status)">
            {{ getStatusLabelKey(row.status) | abpLocalization }}
          </span>
        </ng-template>
      </ngx-datatable-column>
      <ngx-datatable-column [name]="'::Actions' | abpLocalization" [maxWidth]="150" [sortable]="false">
        <ng-template let-row="row" ngx-datatable-cell-template>
          <div ngbDropdown container="body" class="d-inline-block">
            <button class="btn btn-primary btn-sm dropdown-toggle" ngbDropdownToggle>
              <i class="fa fa-cog me-1"></i>{{ '::Actions' | abpLocalization }}
            </button>
            <div ngbDropdownMenu>
              <button *abpPermission="'ProductManagement.Edit'" 
                      ngbDropdownItem 
                      (click)="editProduct(row.id)">
                {{ '::Edit' | abpLocalization }}
              </button>
              <button *abpPermission="'ProductManagement.Delete'" 
                      ngbDropdownItem 
                      (click)="delete(row.id)">
                {{ '::Delete' | abpLocalization }}
              </button>
            </div>
          </div>
        </ng-template>
      </ngx-datatable-column>
    </ngx-datatable>
  </div>
</div>

<!-- Create/Edit Modal -->
<abp-modal [(visible)]="isModalOpen">
  <ng-template #abpHeader>
    <h3>{{ (selectedProduct.id ? '::EditProduct' : '::NewProduct') | abpLocalization }}</h3>
  </ng-template>
  <ng-template #abpBody>
    <form [formGroup]="form" (ngSubmit)="save()">
      <div class="mb-3">
        <label for="product-name" class="form-label">{{ '::Product:Name' | abpLocalization }} *</label>
        <input type="text" id="product-name" class="form-control" formControlName="name" autofocus />
      </div>
      <div class="mb-3">
        <label for="product-description" class="form-label">{{ '::Product:Description' | abpLocalization }}</label>
        <textarea id="product-description" class="form-control" formControlName="description" rows="4"></textarea>
      </div>
      <div class="mb-3">
        <label for="product-price" class="form-label">{{ '::Product:Price' | abpLocalization }} *</label>
        <input type="number" id="product-price" class="form-control" formControlName="price" step="0.01" min="0.01" />
      </div>
      <div class="mb-3">
        <label for="product-stock" class="form-label">{{ '::Product:Stock' | abpLocalization }} *</label>
        <input type="number" id="product-stock" class="form-control" formControlName="stock" min="0" />
      </div>
      <div class="mb-3">
        <label for="product-status" class="form-label">{{ '::Product:Status' | abpLocalization }} *</label>
        <select id="product-status" class="form-select" formControlName="status">
          <option *ngFor="let option of statusOptions" [value]="option.value">
            {{ option.labelKey | abpLocalization }}
          </option>
        </select>
      </div>
    </form>
  </ng-template>
  <ng-template #abpFooter>
    <button type="button" class="btn btn-secondary" abpClose>
      {{ '::Cancel' | abpLocalization }}
    </button>
    <button class="btn btn-primary" (click)="save()" [disabled]="form.invalid">
      <i class="fa fa-check me-1"></i>
      {{ '::Save' | abpLocalization }}
    </button>
  </ng-template>
</abp-modal>
```

### Bước 13: Tạo Routes

**File: `products/products.routes.ts`**

```typescript
import { Routes } from '@angular/router';

export const productsRoutes: Routes = [
  {
    path: '',
    loadComponent: () => import('./product.component').then(m => m.ProductComponent),
  },
];
```

**File: `app.routes.ts`**

```typescript
{
  path: 'products',
  loadChildren: () => import('./products/products.routes').then(m => m.productsRoutes),
}
```

### Bước 14: Thêm Localization

**File: `assets/i18n/en.json`**

```json
{
  "Menu:Products": "Products",
  "NewProduct": "New Product",
  "EditProduct": "Edit Product",
  "Product:Name": "Product Name",
  "Product:Description": "Description",
  "Product:Price": "Price",
  "Product:Stock": "Stock",
  "Product:Status": "Status",
  "Product:Draft": "Draft",
  "Product:Active": "Active",
  "Product:Inactive": "Inactive",
  "Product:Discontinued": "Discontinued"
}
```

**File: `assets/i18n/vi.json`**

```json
{
  "Menu:Products": "Sản phẩm",
  "NewProduct": "Tạo sản phẩm mới",
  "EditProduct": "Chỉnh sửa sản phẩm",
  "Product:Name": "Tên sản phẩm",
  "Product:Description": "Mô tả",
  "Product:Price": "Giá",
  "Product:Stock": "Tồn kho",
  "Product:Status": "Trạng thái",
  "Product:Draft": "Bản nháp",
  "Product:Active": "Đang hoạt động",
  "Product:Inactive": "Không hoạt động",
  "Product:Discontinued": "Ngừng sản xuất"
}
```

### Bước 15: Thêm Menu Item

Update `route.provider.ts` hoặc backend menu contributor để thêm menu item.

---

## Testing Checklist

### Backend Testing

- [ ] Entity được tạo đúng
- [ ] DTOs có đầy đủ properties
- [ ] Application Service implement đúng CRUD
- [ ] Permissions được định nghĩa
- [ ] Migration chạy thành công
- [ ] API endpoints hoạt động trong Swagger

### Frontend Testing

- [ ] Proxy được generate đúng
- [ ] Component hiển thị list
- [ ] Create form hoạt động
- [ ] Edit form hoạt động
- [ ] Delete với confirmation hoạt động
- [ ] Pagination hoạt động
- [ ] Filtering hoạt động
- [ ] Sorting hoạt động
- [ ] Permissions check đúng
- [ ] Localization hiển thị đúng

### Integration Testing

- [ ] Create product từ UI → Verify trong database
- [ ] Edit product từ UI → Verify update
- [ ] Delete product từ UI → Verify deletion
- [ ] Filter products → Verify results
- [ ] Switch language → Verify translations

---

## Common Issues và Solutions

### Issue 1: Proxy không được generate

**Solution:**
- Check backend đang chạy
- Check URL đúng
- Check ABP CLI version

### Issue 2: Migration fails

**Solution:**
- Check entity configuration
- Check database connection
- Review migration file

### Issue 3: API returns 403

**Solution:**
- Check permissions được assign
- Check user có đúng role
- Verify permission names

### Issue 4: Component không hiển thị

**Solution:**
- Check route configuration
- Check component được import
- Check console errors

---

## Best Practices

1. **Follow Workflow:** Backend → Frontend → Integration
2. **Test Incrementally:** Test từng bước
3. **Use Git:** Commit sau mỗi phase
4. **Document:** Comment code phức tạp
5. **Review:** Code review với mentor

---

## Tóm Tắt

### Complete Workflow

1. **Backend:**
   - Entity → DTOs → Service → Permissions → Migration → Test

2. **Frontend:**
   - Generate Proxy → Component → Template → Routes → Localization → Test

3. **Integration:**
   - End-to-end testing
   - Bug fixes
   - Polish

### Key Learnings

- End-to-end development workflow
- Integration between layers
- Debugging và troubleshooting
- Best practices

---

## Next Steps

Sau khi hoàn thành project này, bạn sẽ học về:
- **Bài 17:** Testing (Optional)
- **Bài 18:** Deployment và Best Practices

---

## Questions?

Nếu có câu hỏi, hãy hỏi mentor hoặc tham khảo:
- [ABP Documentation](https://docs.abp.io/)
- [Angular Documentation](https://angular.io/docs)
