# Bài 11: Angular với ABP - Tổng Quan

## Mục Tiêu

Sau bài này, bạn sẽ:
- ✅ Hiểu cách Angular tích hợp với ABP
- ✅ Biết các ABP ng packages
- ✅ Hiểu Standalone Components trong Angular
- ✅ Biết các ABP Services quan trọng
- ✅ Hiểu cấu trúc Angular project với ABP
- ✅ Biết cách ABP xử lý Authentication và Authorization

## Angular với ABP Framework

### Tổng Quan

ABP Framework cung cấp các **Angular packages** để tích hợp Angular frontend với ABP backend:

```
Angular App (Frontend)
    ↓
ABP ng Packages
    ↓
ABP Backend API
```

### Các ABP ng Packages

| Package | Mục Đích | Key Features |
|---------|----------|--------------|
| `@abp/ng.core` | Core functionality | ListService, RestService, LocalizationService |
| `@abp/ng.theme.shared` | UI Components | Modals, Tables, Confirmation dialogs |
| `@abp/ng.identity` | Identity Management | User, Role management |
| `@abp/ng.account` | Account Management | Login, Register, Password reset |
| `@abp/ng.permission-management` | Permission Management | UI for managing permissions |

---

## Standalone Components

### Standalone Components là gì?

**Standalone Components** là một feature mới trong Angular (từ version 14+) cho phép components hoạt động độc lập, không cần NgModule.

### Ví Dụ: TaskComponent

**File: `tasks/task.component.ts`**

```typescript
@Component({
  selector: 'app-task',
  standalone: true,  // Standalone component
  imports: [CommonModule, SharedModule, ReactiveFormsModule, LocalizedDatePipe],
  templateUrl: './task.component.html',
  providers: [ListService, { provide: NgbDateAdapter, useClass: NgbDateNativeAdapter }],
})
export class TaskComponent implements OnInit {
  // Component logic
}
```

**Giải thích:**
- `standalone: true`: Component này là standalone
- `imports`: Import các modules/components cần thiết
- `providers`: Provide services cho component

### Lợi Ích của Standalone Components

1. **Không cần NgModule:** Component tự quản lý dependencies
2. **Lazy Loading:** Dễ dàng lazy load components
3. **Tree-shaking:** Better tree-shaking (smaller bundle)
4. **Simpler:** Ít boilerplate code hơn

---

## ABP Services

### 1. ListService

**Mục đích:** Quản lý pagination, sorting, filtering cho lists

**Sử dụng:**
```typescript
import { ListService } from '@abp/ng.core';

export class TaskComponent {
  constructor(public readonly list: ListService) {}
  
  ngOnInit() {
    const taskStreamCreator = (query) => this.taskService.getList(query);
    this.list.hookToQuery(taskStreamCreator).subscribe((response) => {
      this.task = response;
    });
  }
}
```

**Features:**
- Auto pagination
- Auto sorting
- Auto filtering
- Query parameters management

### 2. RestService

**Mục đích:** HTTP client để gọi API

**Sử dụng:**
```typescript
import { RestService } from '@abp/ng.core';

// Trong generated proxy service
this.restService.request<any, AppTaskDto>({
  method: 'POST',
  url: '/api/app/app-task',
  body: input,
});
```

**Features:**
- Auto authentication headers
- Error handling
- Request/Response interceptors

### 3. LocalizationService

**Mục đích:** Quản lý localization (đa ngôn ngữ)

**Sử dụng:**
```typescript
import { LocalizationService } from '@abp/ng.core';

export class TaskComponent {
  private localizationService = inject(LocalizationService);
  
  getStatusLabel(status: number): string {
    return this.localizationService.instant('::Task:New');
  }
}
```

**Features:**
- Get translations
- Change language
- Fallback handling

### 4. ConfirmationService

**Mục đích:** Hiển thị confirmation dialogs

**Sử dụng:**
```typescript
import { ConfirmationService, Confirmation } from '@abp/ng.theme.shared';

export class TaskComponent {
  constructor(private confirmation: ConfirmationService) {}
  
  delete(id: string) {
    this.confirmation.warn('::AreYouSureToDelete', '::AreYouSure')
      .subscribe((status) => {
        if (status === Confirmation.Status.confirm) {
          this.taskService.delete(id).subscribe();
        }
      });
  }
}
```

### 5. IdentityUserService

**Mục đích:** Quản lý users (từ ABP Identity module)

**Sử dụng:**
```typescript
import { IdentityUserService } from '@abp/ng.identity/proxy';

export class TaskComponent {
  constructor(private identityUserService: IdentityUserService) {}
  
  loadUsers() {
    this.identityUserService.getList({ maxResultCount: 100 })
      .subscribe((response) => {
        this.users = response.items;
      });
  }
}
```

---

## Cấu Trúc Angular Project

### Project Structure

```
angular/src/app/
├── app.component.ts          # Root component
├── app.config.ts             # App configuration
├── app.routes.ts             # Route configuration
├── home/                     # Home module
│   ├── home.component.ts
│   └── home.routes.ts
├── tasks/                    # Tasks module
│   ├── task.component.ts
│   ├── task.component.html
│   └── tasks.routes.ts
├── proxy/                    # Generated proxy services
│   └── app-tasks/
│       ├── app-task.service.ts
│       └── models.ts
└── shared/                   # Shared components/modules
    ├── shared.module.ts
    └── localized-date.pipe.ts
```

### Key Files

1. **`app.config.ts`:** Application configuration
   - Providers
   - Interceptors
   - Configuration

2. **`app.routes.ts`:** Route configuration
   - Lazy loading routes
   - Route guards

3. **`proxy/`:** Generated proxy services
   - Auto-generated from backend API
   - Type-safe API calls

---

## Authentication và Authorization

### Authentication Flow

```
User Login
    ↓
ABP Identity API
    ↓
JWT Token
    ↓
Store in LocalStorage
    ↓
Include in API Requests
```

### Authorization trong Templates

**Permission Directive:**

```html
<button *abpPermission="'TaskManagement.Create'" (click)="createTask()">
  New Task
</button>
```

**Giải thích:**
- `*abpPermission`: Structural directive
- Chỉ hiển thị button nếu user có permission
- Tự động hide/show dựa trên permissions

**Ví dụ trong template:**
```html
<!-- Chỉ hiển thị nếu có Create permission -->
<button *abpPermission="'TaskManagement.Create'" class="btn btn-primary">
  <i class="fa fa-plus me-1"></i>
  <span>{{ '::NewTask' | abpLocalization }}</span>
</button>

<!-- Chỉ hiển thị nếu có Edit permission -->
<button *abpPermission="'TaskManagement.Edit'" (click)="editTask(row.id)">
  {{ '::Edit' | abpLocalization }}
</button>
```

---

## ABP Theme và UI Components

### Theme Shared Module

**File: `shared/shared.module.ts`**

```typescript
import { ThemeSharedModule } from '@abp/ng.theme.shared';

@NgModule({
  imports: [ThemeSharedModule],
  exports: [ThemeSharedModule]
})
export class SharedModule {}
```

### UI Components

1. **abp-modal:** Modal dialogs
2. **ngx-datatable:** Data tables với pagination
3. **abpLocalization pipe:** Localization pipe
4. **abpPermission directive:** Permission checking

**Ví dụ:**
```html
<!-- Modal -->
<abp-modal [(visible)]="isModalOpen">
  <ng-template #abpHeader>
    <h3>Modal Title</h3>
  </ng-template>
  <ng-template #abpBody>
    <!-- Modal content -->
  </ng-template>
</abp-modal>

<!-- Data Table -->
<ngx-datatable [rows]="task.items" [count]="task.totalCount" [list]="list">
  <!-- Columns -->
</ngx-datatable>

<!-- Localization -->
{{ '::Menu:Tasks' | abpLocalization }}
```

---

## Reactive Forms

### FormBuilder

**Sử dụng Reactive Forms:**

```typescript
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';

export class TaskComponent {
  form: FormGroup;
  
  constructor(private fb: FormBuilder) {}
  
  buildForm() {
    this.form = this.fb.group({
      title: [this.selectedTask.title || '', [Validators.required, Validators.maxLength(256)]],
      description: [this.selectedTask.description || ''],
      taskStatus: [this.selectedTask.taskStatus || 0, Validators.required],
      assignedUserId: [this.selectedTask.assignedUserId || null],
    });
  }
}
```

**Template:**
```html
<form [formGroup]="form" (ngSubmit)="save()">
  <input type="text" formControlName="title" />
  <textarea formControlName="description"></textarea>
  <select formControlName="taskStatus">
    <!-- Options -->
  </select>
</form>
```

---

## Best Practices

### 1. Sử Dụng Standalone Components

✅ **Good:**
```typescript
@Component({
  standalone: true,
  imports: [CommonModule, SharedModule]
})
export class TaskComponent {}
```

❌ **Bad:**
```typescript
// Old NgModule approach (vẫn work nhưng không recommended)
@NgModule({
  declarations: [TaskComponent],
  imports: [CommonModule]
})
export class TaskModule {}
```

### 2. Sử Dụng ListService Cho Pagination

✅ **Good:**
```typescript
this.list.hookToQuery(taskStreamCreator).subscribe(...);
```

❌ **Bad:**
```typescript
// Manual pagination
this.taskService.getList({ skipCount: 0, maxResultCount: 10 }).subscribe(...);
```

### 3. Sử Dụng Permission Directive

✅ **Good:**
```html
<button *abpPermission="'TaskManagement.Create'">New Task</button>
```

❌ **Bad:**
```typescript
// Check permission in code
if (this.hasPermission('TaskManagement.Create')) {
  // Show button
}
```

### 4. Sử Dụng Localization Pipe

✅ **Good:**
```html
{{ '::Menu:Tasks' | abpLocalization }}
```

❌ **Bad:**
```html
Tasks  <!-- Hard-coded text -->
```

---

## Bài Tập Thực Hành

### Exercise 1: Khám Phá Cấu Trúc Project

1. Mở Angular project
2. Khám phá cấu trúc:
   - `app/` folder
   - `proxy/` folder
   - `shared/` folder
   - `assets/i18n/` folder

3. Trả lời:
   - Có bao nhiêu components?
   - Proxy services được generate ở đâu?
   - Shared module chứa gì?

### Exercise 2: Hiểu ABP Services

1. Mở `task.component.ts`
2. Tìm tất cả ABP services được sử dụng:
   - `ListService`
   - `LocalizationService`
   - `ConfirmationService`
   - `IdentityUserService`

3. Trả lời:
   - Mỗi service làm gì?
   - Được inject như thế nào?

### Exercise 3: Phân Tích Template

1. Mở `task.component.html`
2. Tìm:
   - `*abpPermission` directives
   - `abpLocalization` pipes
   - `abp-modal` components
   - `ngx-datatable` components

3. Trả lời:
   - Mỗi directive/component làm gì?
   - Tại sao cần chúng?

### Exercise 4: Tạo Component Mới

Tạo một component mới `ProductComponent` (standalone):

**Requirements:**
1. Standalone component
2. Import `CommonModule`, `SharedModule`, `ReactiveFormsModule`
3. Inject `ListService`
4. Basic structure (chưa cần implement logic)

**Solution Template:**
```typescript
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SharedModule } from '../shared/shared.module';
import { ListService } from '@abp/ng.core';

@Component({
  selector: 'app-product',
  standalone: true,
  imports: [CommonModule, SharedModule],
  templateUrl: './product.component.html',
  providers: [ListService]
})
export class ProductComponent implements OnInit {
  constructor(public readonly list: ListService) {}
  
  ngOnInit() {
    // TODO: Implement
  }
}
```

---

## Tóm Tắt

### Key Concepts

1. **ABP ng Packages:**
   - `@abp/ng.core` - Core services
   - `@abp/ng.theme.shared` - UI components
   - `@abp/ng.identity` - Identity management

2. **Standalone Components:**
   - Không cần NgModule
   - Self-contained
   - Better tree-shaking

3. **ABP Services:**
   - `ListService` - Pagination, sorting, filtering
   - `RestService` - HTTP client
   - `LocalizationService` - Translations
   - `ConfirmationService` - Confirmation dialogs

4. **Authentication & Authorization:**
   - JWT tokens
   - Permission directives
   - Auto-include in API requests

5. **UI Components:**
   - `abp-modal` - Modals
   - `ngx-datatable` - Data tables
   - `abpLocalization` pipe - Localization
   - `*abpPermission` directive - Permission checking

### Common Patterns

- **Standalone Components:** Default approach
- **ListService:** For pagination
- **Permission Directives:** For authorization
- **Localization Pipes:** For translations

---

## Next Steps

Sau khi hiểu tổng quan Angular + ABP, bạn sẽ học về:
- **Bài 12:** Proxy Generation
- **Bài 13:** Angular Components - List và CRUD

---

## Questions?

Nếu có câu hỏi, hãy hỏi mentor hoặc tham khảo:
- [ABP Angular Documentation](https://docs.abp.io/en/abp/latest/UI/Angular/Getting-Started)
- [Angular Standalone Components](https://angular.io/guide/standalone-components)
