# Bài 12: Proxy Generation

## Mục Tiêu

Sau bài này, bạn sẽ:
- ✅ Hiểu Proxy là gì và tại sao cần
- ✅ Biết cách generate proxy từ backend API
- ✅ Hiểu cấu trúc của generated proxy
- ✅ Biết khi nào cần regenerate proxy
- ✅ Biết cách sử dụng proxy services

## Proxy là gì?

### Định Nghĩa

**Proxy** là các TypeScript services được **auto-generated** từ backend API, cho phép Angular app gọi API một cách **type-safe**.

### Tại Sao Cần Proxy?

#### ❌ Không Dùng Proxy (Manual API Calls)

```typescript
// Manual API call
this.http.get<AppTaskDto>(`/api/app/app-task/${id}`).subscribe(...);
```

**Vấn đề:**
- Không type-safe (có thể sai type)
- Phải viết lại code cho mỗi endpoint
- Dễ sai URL hoặc parameters
- Khó maintain khi API thay đổi

#### ✅ Dùng Proxy (Auto-Generated)

```typescript
// Type-safe API call
this.taskService.get(id).subscribe((task: AppTaskDto) => {
  // task is typed correctly
});
```

**Lợi ích:**
- **Type-safe:** TypeScript types từ backend
- **Auto-generated:** Không cần viết code
- **Consistent:** Luôn sync với backend
- **Easy to use:** Simple API

---

## Generate Proxy

### ABP CLI Command

```bash
abp generate-proxy -t ng -u https://localhost:44315
```

**Parameters:**
- `-t ng`: Target là Angular
- `-u <url>`: Backend API URL

### Configuration File

**File: `proxy/generate-proxy.json`**

```json
{
  "url": "https://localhost:44315",
  "target": "ng",
  "output": "src/app/proxy"
}
```

**Sử dụng:**
```bash
abp generate-proxy
```

### Generate từ Script

**File: `package.json`**

```json
{
  "scripts": {
    "generate-proxy": "abp generate-proxy"
  }
}
```

**Chạy:**
```bash
npm run generate-proxy
```

---

## Cấu Trúc Generated Proxy

### Generated Files

```
proxy/
└── app-tasks/
    ├── app-task.service.ts    # Service class
    ├── models.ts              # DTOs và interfaces
    └── task-status.enum.ts    # Enums
```

### 1. Service File

**File: `proxy/app-tasks/app-task.service.ts`**

```typescript
import type { AppTaskDto, CreateTaskDto, GetTaskListDto, UpdateTaskDto } from './models';
import { RestService, Rest } from '@abp/ng.core';
import type { PagedResultDto } from '@abp/ng.core';
import { Injectable } from '@angular/core';

@Injectable({
  providedIn: 'root',
})
export class AppTaskService {
  apiName = 'Default';

  create = (input: CreateTaskDto, config?: Partial<Rest.Config>) =>
    this.restService.request<any, AppTaskDto>({
      method: 'POST',
      url: '/api/app/app-task',
      body: input,
    },
    { apiName: this.apiName, ...config });

  get = (id: string, config?: Partial<Rest.Config>) =>
    this.restService.request<any, AppTaskDto>({
      method: 'GET',
      url: `/api/app/app-task/${id}`,
    },
    { apiName: this.apiName, ...config });

  getList = (input: GetTaskListDto, config?: Partial<Rest.Config>) =>
    this.restService.request<any, PagedResultDto<AppTaskDto>>({
      method: 'GET',
      url: '/api/app/app-task',
      params: { 
        taskStatus: input.taskStatus, 
        assignedUserId: input.assignedUserId, 
        filter: input.filter, 
        sorting: input.sorting, 
        skipCount: input.skipCount, 
        maxResultCount: input.maxResultCount 
      },
    },
    { apiName: this.apiName, ...config });

  update = (id: string, input: UpdateTaskDto, config?: Partial<Rest.Config>) =>
    this.restService.request<any, AppTaskDto>({
      method: 'PUT',
      url: `/api/app/app-task/${id}`,
      body: input,
    },
    { apiName: this.apiName, ...config });

  delete = (id: string, config?: Partial<Rest.Config>) =>
    this.restService.request<any, void>({
      method: 'DELETE',
      url: `/api/app/app-task/${id}`,
    },
    { apiName: this.apiName, ...config });

  constructor(private restService: RestService) {}
}
```

**Giải thích:**
- `@Injectable({ providedIn: 'root' })`: Singleton service
- Methods là arrow functions (để bind `this`)
- Type-safe parameters và return types
- Sử dụng `RestService` để gọi API

### 2. Models File

**File: `proxy/app-tasks/models.ts`**

```typescript
import type { FullAuditedEntityDto, PagedAndSortedResultRequestDto } from '@abp/ng.core';
import type { TaskStatus } from './task-status.enum';

export interface AppTaskDto extends FullAuditedEntityDto<string> {
  title?: string;
  description?: string;
  taskStatus?: TaskStatus;
  assignedUserId?: string;
  assignedUserName?: string;
}

export interface CreateTaskDto {
  title?: string;
  description?: string;
  taskStatus?: TaskStatus;
  assignedUserId?: string;
}

export interface GetTaskListDto extends PagedAndSortedResultRequestDto {
  taskStatus?: TaskStatus;
  assignedUserId?: string;
  filter?: string;
}

export interface UpdateTaskDto {
  title?: string;
  description?: string;
  taskStatus?: TaskStatus;
  assignedUserId?: string;
}
```

**Giải thích:**
- Interfaces cho DTOs
- Extends từ ABP base types
- Type-safe properties

### 3. Enum File

**File: `proxy/app-tasks/task-status.enum.ts`**

```typescript
export enum TaskStatus {
  New = 0,
  InProcess = 1,
  Completed = 2
}
```

---

## Sử Dụng Proxy Service

### Import và Inject

```typescript
import { AppTaskService } from '../proxy/app-tasks/app-task.service';
import { AppTaskDto, CreateTaskDto } from '../proxy/app-tasks/models';

export class TaskComponent {
  constructor(private taskService: AppTaskService) {}
}
```

### CRUD Operations

```typescript
// Get single
this.taskService.get(id).subscribe((task: AppTaskDto) => {
  console.log(task);
});

// Get list
this.taskService.getList({
  skipCount: 0,
  maxResultCount: 10,
  taskStatus: TaskStatus.New
}).subscribe((response) => {
  console.log(response.items);
  console.log(response.totalCount);
});

// Create
this.taskService.create({
  title: 'New Task',
  description: 'Description',
  taskStatus: TaskStatus.New
}).subscribe((task: AppTaskDto) => {
  console.log('Created:', task);
});

// Update
this.taskService.update(id, {
  title: 'Updated Task',
  taskStatus: TaskStatus.InProgress
}).subscribe((task: AppTaskDto) => {
  console.log('Updated:', task);
});

// Delete
this.taskService.delete(id).subscribe(() => {
  console.log('Deleted');
});
```

---

## Khi Nào Regenerate Proxy?

### Cần Regenerate Khi:

1. **Backend API thay đổi:**
   - Thêm/sửa/xóa endpoints
   - Thay đổi DTOs
   - Thay đổi parameters

2. **Sau khi thêm feature mới:**
   - Tạo Application Service mới
   - Thêm methods mới
   - Thay đổi DTOs

3. **Sau khi update ABP:**
   - ABP version update
   - Breaking changes

### Workflow

```
1. Thay đổi Backend API
   ↓
2. Build và chạy Backend
   ↓
3. Regenerate Proxy
   ↓
4. Verify generated code
   ↓
5. Update Angular code nếu cần
```

---

## Best Practices

### 1. Regenerate Sau Mỗi Backend Change

✅ **Good:**
```bash
# Sau khi thay đổi backend
npm run generate-proxy
```

❌ **Bad:**
```typescript
// Manual update proxy - dễ sai và mất thời gian
```

### 2. Commit Generated Files

✅ **Good:**
```bash
# Commit generated proxy files
git add proxy/
git commit -m "Update proxy from backend"
```

**Lý do:**
- Team members có thể sử dụng ngay
- Không cần regenerate mỗi lần pull

### 3. Không Sửa Generated Files

✅ **Good:**
```typescript
// Sử dụng proxy service như generated
this.taskService.get(id).subscribe(...);
```

❌ **Bad:**
```typescript
// Sửa generated file - sẽ bị overwrite khi regenerate
// this.taskService.get = ... // DON'T DO THIS
```

**Nếu cần custom:**
- Tạo wrapper service
- Extend proxy service

### 4. Verify Generated Code

✅ **Good:**
```bash
# Sau khi generate, check:
# 1. Service methods có đúng không?
# 2. Types có đúng không?
# 3. Compile có lỗi không?
```

---

## Bài Tập Thực Hành

### Exercise 1: Generate Proxy

1. Đảm bảo backend đang chạy
2. Chạy command:
```bash
abp generate-proxy -t ng -u https://localhost:44315
```

3. Xem generated files:
   - `proxy/app-tasks/app-task.service.ts`
   - `proxy/app-tasks/models.ts`

4. Trả lời:
   - Service có những methods nào?
   - DTOs có những properties nào?

### Exercise 2: Generate Proxy Cho Product

1. Tạo `ProductAppService` trong backend (nếu chưa có)
2. Build và chạy backend
3. Generate proxy:
```bash
abp generate-proxy -t ng -u https://localhost:44315
```

4. Verify:
   - `proxy/products/product.service.ts` được tạo
   - `proxy/products/models.ts` được tạo
   - Types đúng với backend

### Exercise 3: Sử Dụng Proxy Service

Tạo `ProductComponent` và sử dụng `ProductService`:

```typescript
import { ProductService } from '../proxy/products/product.service';
import { ProductDto, CreateProductDto } from '../proxy/products/models';

export class ProductComponent {
  products: ProductDto[] = [];
  
  constructor(private productService: ProductService) {}
  
  ngOnInit() {
    this.loadProducts();
  }
  
  loadProducts() {
    this.productService.getList({
      skipCount: 0,
      maxResultCount: 10
    }).subscribe((response) => {
      this.products = response.items;
    });
  }
  
  createProduct() {
    const input: CreateProductDto = {
      name: 'New Product',
      price: 100,
      stock: 10
    };
    
    this.productService.create(input).subscribe((product) => {
      console.log('Created:', product);
      this.loadProducts();
    });
  }
}
```

### Exercise 4: Setup Generate Script

1. Tạo `generate-proxy.json`:
```json
{
  "url": "https://localhost:44315",
  "target": "ng",
  "output": "src/app/proxy"
}
```

2. Thêm script vào `package.json`:
```json
{
  "scripts": {
    "generate-proxy": "abp generate-proxy"
  }
}
```

3. Test:
```bash
npm run generate-proxy
```

---

## Tóm Tắt

### Key Concepts

1. **Proxy:**
   - Auto-generated TypeScript services
   - Type-safe API calls
   - Sync với backend

2. **Generate Proxy:**
   - `abp generate-proxy -t ng -u <url>`
   - Hoặc dùng config file

3. **Generated Files:**
   - Service file (methods)
   - Models file (DTOs, interfaces)
   - Enum file (enums)

4. **Regenerate:**
   - Sau mỗi backend change
   - Sau khi thêm feature
   - Sau khi update ABP

### Common Patterns

- **Generate sau backend changes:** Always
- **Commit generated files:** Yes
- **Don't modify generated files:** Create wrapper nếu cần
- **Verify generated code:** Check types và methods

---

## Next Steps

Sau khi hiểu Proxy Generation, bạn sẽ học về:
- **Bài 13:** Angular Components - List và CRUD

---

## Questions?

Nếu có câu hỏi, hãy hỏi mentor hoặc tham khảo:
- [ABP Proxy Generation](https://docs.abp.io/en/abp/latest/UI/Angular/Service-Proxies)
