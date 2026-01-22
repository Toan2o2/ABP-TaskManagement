# Bài 13: Angular Components - List và CRUD

## Mục Tiêu

Sau bài này, bạn sẽ:
- ✅ Biết cách tạo Angular component với CRUD operations
- ✅ Hiểu cách sử dụng ListService cho pagination
- ✅ Biết cách sử dụng Reactive Forms
- ✅ Biết cách sử dụng ABP UI components (modal, table)
- ✅ Hiểu cách implement create, update, delete
- ✅ Biết cách handle permissions trong template

## Component Structure

### TaskComponent Overview

**File: `tasks/task.component.ts`**

```typescript
import { ListService, PagedResultDto, LocalizationService } from '@abp/ng.core';
import { Component, OnInit, inject } from '@angular/core';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { ConfirmationService, Confirmation } from '@abp/ng.theme.shared';
import { AppTaskService } from '../proxy/app-tasks/app-task.service';
import { AppTaskDto, CreateTaskDto, UpdateTaskDto } from '../proxy/app-tasks/models';

@Component({
  selector: 'app-task',
  standalone: true,
  imports: [CommonModule, SharedModule, ReactiveFormsModule, LocalizedDatePipe],
  templateUrl: './task.component.html',
  providers: [ListService],
})
export class TaskComponent implements OnInit {
  task = { items: [], totalCount: 0 } as PagedResultDto<AppTaskDto>;
  form: FormGroup;
  selectedTask = {} as AppTaskDto;
  isModalOpen = false;
  users: IdentityUserDto[] = [];
  
  constructor(
    public readonly list: ListService,
    private taskService: AppTaskService,
    private fb: FormBuilder,
    private confirmation: ConfirmationService,
    private identityUserService: IdentityUserService
  ) {}
}
```

---

## List với Pagination

### Sử Dụng ListService

**ListService** quản lý pagination, sorting, và filtering tự động:

```typescript
ngOnInit() {
  const taskStreamCreator = (query) => this.taskService.getList(query);
  this.list.hookToQuery(taskStreamCreator).subscribe((response) => {
    this.task = response;
  });
}
```

**Giải thích:**
- `hookToQuery`: Kết nối ListService với API call
- `taskStreamCreator`: Function tạo Observable từ query
- Tự động handle: `skipCount`, `maxResultCount`, `sorting`, `filtering`

### Template với ngx-datatable

**File: `task.component.html`**

```html
<ngx-datatable 
  [rows]="task.items" 
  [count]="task.totalCount" 
  [list]="list" 
  default>
  
  <!-- Title Column -->
  <ngx-datatable-column 
    [name]="'::Title' | abpLocalization" 
    prop="title">
  </ngx-datatable-column>
  
  <!-- Status Column với Custom Template -->
  <ngx-datatable-column 
    [name]="'::Status' | abpLocalization" 
    prop="taskStatus">
    <ng-template let-row="row" ngx-datatable-cell-template>
      <span [ngClass]="getStatusBadgeClass(row.taskStatus)">
        {{ getStatusLabelKey(row.taskStatus) | abpLocalization }}
      </span>
    </ng-template>
  </ngx-datatable-column>
  
  <!-- Actions Column -->
  <ngx-datatable-column 
    [name]="'::Actions' | abpLocalization" 
    [maxWidth]="150" 
    [sortable]="false">
    <ng-template let-row="row" ngx-datatable-cell-template>
      <div ngbDropdown>
        <button ngbDropdownToggle>Actions</button>
        <div ngbDropdownMenu>
          <button *abpPermission="'TaskManagement.Edit'" 
                  ngbDropdownItem 
                  (click)="editTask(row.id)">
            {{ '::Edit' | abpLocalization }}
          </button>
          <button *abpPermission="'TaskManagement.Delete'" 
                  ngbDropdownItem 
                  (click)="delete(row.id)">
            {{ '::Delete' | abpLocalization }}
          </button>
        </div>
      </div>
    </ng-template>
  </ngx-datatable-column>
</ngx-datatable>
```

**Giải thích:**
- `[rows]`: Data để hiển thị
- `[count]`: Total count cho pagination
- `[list]`: ListService instance
- `default`: Default configuration

---

## Create Operation

### Create Method

```typescript
createTask() {
  this.selectedTask = {} as AppTaskDto;
  this.buildForm();
  this.isModalOpen = true;
}
```

### Build Form

```typescript
buildForm() {
  this.form = this.fb.group({
    title: [
      this.selectedTask.title || '', 
      [Validators.required, Validators.maxLength(256)]
    ],
    description: [this.selectedTask.description || ''],
    taskStatus: [
      this.selectedTask.taskStatus !== undefined 
        ? this.selectedTask.taskStatus 
        : 0, 
      Validators.required
    ],
    assignedUserId: [this.selectedTask.assignedUserId || null],
  });
}
```

### Save Method

```typescript
save() {
  if (this.form.invalid) {
    return;
  }
  
  const request = this.selectedTask.id
    ? this.taskService.update(this.selectedTask.id, this.form.value as UpdateTaskDto)
    : this.taskService.create(this.form.value as CreateTaskDto);
  
  request.subscribe(() => {
    this.isModalOpen = false;
    this.form.reset();
    this.list.get(); // Refresh list
  });
}
```

**Giải thích:**
- Check form validation
- Determine create or update
- Call API
- Close modal và refresh list

---

## Update Operation

### Edit Method

```typescript
editTask(id: string) {
  this.taskService.get(id).subscribe((task) => {
    this.selectedTask = task;
    this.buildForm();
    this.isModalOpen = true;
  });
}
```

**Giải thích:**
- Get task từ API
- Set selectedTask
- Build form với existing data
- Open modal

---

## Delete Operation

### Delete Method với Confirmation

```typescript
delete(id: string) {
  this.confirmation.warn('::AreYouSureToDelete', '::AreYouSure')
    .subscribe((status) => {
      if (status === Confirmation.Status.confirm) {
        this.taskService.delete(id).subscribe(() => {
          this.list.get(); // Refresh list
        });
      }
    });
}
```

**Giải thích:**
- Show confirmation dialog
- Nếu confirm → delete
- Refresh list sau khi delete

---

## Modal Form

### Template

```html
<abp-modal [(visible)]="isModalOpen">
  <ng-template #abpHeader>
    <h3>{{ (selectedTask.id ? '::EditTask' : '::NewTask') | abpLocalization }}</h3>
  </ng-template>
  
  <ng-template #abpBody>
    <form [formGroup]="form" (ngSubmit)="save()">
      <!-- Title Field -->
      <div class="mb-3">
        <label for="task-title" class="form-label">
          {{ '::Title' | abpLocalization }} *
        </label>
        <input 
          type="text" 
          id="task-title" 
          class="form-control" 
          formControlName="title" 
          autofocus />
      </div>
      
      <!-- Description Field -->
      <div class="mb-3">
        <label for="task-description" class="form-label">
          {{ '::Description' | abpLocalization }}
        </label>
        <textarea 
          id="task-description" 
          class="form-control" 
          formControlName="description" 
          rows="4">
        </textarea>
      </div>
      
      <!-- Status Field -->
      <div class="mb-3">
        <label for="task-status" class="form-label">
          {{ '::Status' | abpLocalization }} *
        </label>
        <select id="task-status" class="form-select" formControlName="taskStatus">
          <option *ngFor="let option of statusOptions" [value]="option.value">
            {{ option.labelKey | abpLocalization }}
          </option>
        </select>
      </div>
      
      <!-- Assigned User Field -->
      <div class="mb-3">
        <label for="task-assigned-user" class="form-label">
          {{ '::AssignedUser' | abpLocalization }}
        </label>
        <select id="task-assigned-user" class="form-select" formControlName="assignedUserId">
          <option [value]="null">-- {{ '::Unassigned' | abpLocalization }} --</option>
          <option *ngFor="let user of users" [value]="user.id">
            {{ user.userName }}
          </option>
        </select>
      </div>
    </form>
  </ng-template>
  
  <ng-template #abpFooter>
    <button type="button" class="btn btn-secondary" abpClose>
      {{ '::Cancel' | abpLocalization }}
    </button>
    <button 
      class="btn btn-primary" 
      (click)="save()" 
      [disabled]="form.invalid">
      <i class="fa fa-check me-1"></i>
      {{ '::Save' | abpLocalization }}
    </button>
  </ng-template>
</abp-modal>
```

---

## Helper Methods

### Status Helpers

```typescript
statusOptions = [
  { value: 0, labelKey: '::Task:New' },
  { value: 1, labelKey: '::Task:InProgress' },
  { value: 2, labelKey: '::Task:Completed' },
];

getStatusLabel(status: number): string {
  const found = this.statusOptions.find((s) => s.value === status);
  if (found) {
    return this.localizationService.instant(found.labelKey);
  }
  return this.localizationService.instant('::Unknown');
}

getStatusLabelKey(status: number): string {
  const found = this.statusOptions.find((s) => s.value === status);
  return found ? found.labelKey : '::Unknown';
}

getStatusBadgeClass(status: number): string {
  const classMap = {
    0: 'badge bg-primary',
    1: 'badge bg-warning',
    2: 'badge bg-success',
  };
  return classMap[status] || 'badge bg-secondary';
}
```

### Load Users

```typescript
loadUsers() {
  this.identityUserService
    .getList({ maxResultCount: 100 })
    .subscribe((response) => {
      this.users = response.items;
    });
}
```

---

## Complete Component Example

```typescript
import { ListService, PagedResultDto, LocalizationService } from '@abp/ng.core';
import { Component, OnInit, inject } from '@angular/core';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { ConfirmationService, Confirmation } from '@abp/ng.theme.shared';
import { AppTaskService } from '../proxy/app-tasks/app-task.service';
import { AppTaskDto, CreateTaskDto, UpdateTaskDto } from '../proxy/app-tasks/models';
import { IdentityUserService } from '@abp/ng.identity/proxy';
import { IdentityUserDto } from '@abp/ng.identity/proxy';

@Component({
  selector: 'app-task',
  standalone: true,
  imports: [CommonModule, SharedModule, ReactiveFormsModule, LocalizedDatePipe],
  templateUrl: './task.component.html',
  providers: [ListService],
})
export class TaskComponent implements OnInit {
  task = { items: [], totalCount: 0 } as PagedResultDto<AppTaskDto>;
  form: FormGroup;
  selectedTask = {} as AppTaskDto;
  isModalOpen = false;
  users: IdentityUserDto[] = [];
  private localizationService = inject(LocalizationService);
  
  statusOptions = [
    { value: 0, labelKey: '::Task:New' },
    { value: 1, labelKey: '::Task:InProgress' },
    { value: 2, labelKey: '::Task:Completed' },
  ];
  
  constructor(
    public readonly list: ListService,
    private taskService: AppTaskService,
    private fb: FormBuilder,
    private confirmation: ConfirmationService,
    private identityUserService: IdentityUserService
  ) {}
  
  ngOnInit() {
    const taskStreamCreator = (query) => this.taskService.getList(query);
    this.list.hookToQuery(taskStreamCreator).subscribe((response) => {
      this.task = response;
    });
    this.loadUsers();
  }
  
  createTask() {
    this.selectedTask = {} as AppTaskDto;
    this.buildForm();
    this.isModalOpen = true;
  }
  
  editTask(id: string) {
    this.taskService.get(id).subscribe((task) => {
      this.selectedTask = task;
      this.buildForm();
      this.isModalOpen = true;
    });
  }
  
  buildForm() {
    this.form = this.fb.group({
      title: [this.selectedTask.title || '', [Validators.required, Validators.maxLength(256)]],
      description: [this.selectedTask.description || ''],
      taskStatus: [this.selectedTask.taskStatus !== undefined ? this.selectedTask.taskStatus : 0, Validators.required],
      assignedUserId: [this.selectedTask.assignedUserId || null],
    });
  }
  
  save() {
    if (this.form.invalid) {
      return;
    }
    const request = this.selectedTask.id
      ? this.taskService.update(this.selectedTask.id, this.form.value as UpdateTaskDto)
      : this.taskService.create(this.form.value as CreateTaskDto);
    request.subscribe(() => {
      this.isModalOpen = false;
      this.form.reset();
      this.list.get();
    });
  }
  
  delete(id: string) {
    this.confirmation.warn('::AreYouSureToDelete', '::AreYouSure').subscribe((status) => {
      if (status === Confirmation.Status.confirm) {
        this.taskService.delete(id).subscribe(() => this.list.get());
      }
    });
  }
  
  getStatusLabelKey(status: number): string {
    const found = this.statusOptions.find((s) => s.value === status);
    return found ? found.labelKey : '::Unknown';
  }
  
  getStatusBadgeClass(status: number): string {
    const classMap = {
      0: 'badge bg-primary',
      1: 'badge bg-warning',
      2: 'badge bg-success',
    };
    return classMap[status] || 'badge bg-secondary';
  }
  
  loadUsers() {
    this.identityUserService
      .getList({ maxResultCount: 100 })
      .subscribe((response) => {
        this.users = response.items;
      });
  }
}
```

---

## Best Practices

### 1. Sử Dụng ListService

✅ **Good:**
```typescript
this.list.hookToQuery(taskStreamCreator).subscribe(...);
```

❌ **Bad:**
```typescript
// Manual pagination
this.taskService.getList({ skipCount: 0, maxResultCount: 10 }).subscribe(...);
```

### 2. Form Validation

✅ **Good:**
```typescript
this.form = this.fb.group({
  title: ['', [Validators.required, Validators.maxLength(256)]],
});
```

❌ **Bad:**
```typescript
// No validation
this.form = this.fb.group({
  title: [''],
});
```

### 3. Permission Checks

✅ **Good:**
```html
<button *abpPermission="'TaskManagement.Create'">New Task</button>
```

❌ **Bad:**
```html
<!-- No permission check -->
<button>New Task</button>
```

### 4. Error Handling

✅ **Good:**
```typescript
this.taskService.create(input).subscribe({
  next: () => {
    // Success
    this.list.get();
  },
  error: (error) => {
    // Handle error
    console.error(error);
  }
});
```

---

## Bài Tập Thực Hành

### Exercise 1: Phân Tích TaskComponent

1. Mở `task.component.ts` và `task.component.html`
2. Trace flow:
   - `ngOnInit()` → Load data
   - `createTask()` → Open modal
   - `save()` → Create/Update
   - `delete()` → Delete với confirmation

3. Trả lời:
   - ListService được sử dụng như thế nào?
   - Form được build như thế nào?
   - Permissions được check ở đâu?

### Exercise 2: Tạo ProductComponent

Tạo `ProductComponent` với CRUD operations:

**Requirements:**
1. List products với pagination
2. Create product form
3. Edit product form
4. Delete với confirmation
5. Permission checks

**Solution Template:**
```typescript
// Similar structure to TaskComponent
// Use ProductService from proxy
// Use ListService for pagination
// Use Reactive Forms
// Use abp-modal for form
// Use ngx-datatable for list
```

### Exercise 3: Thêm Filtering

Thêm filtering vào ProductComponent:

1. Filter by Status
2. Filter by Category
3. Search by Name

**Hint:** Sử dụng `GetProductListDto` với filter properties

---

## Tóm Tắt

### Key Concepts

1. **ListService:**
   - Auto pagination, sorting, filtering
   - `hookToQuery()` method

2. **Reactive Forms:**
   - `FormBuilder` để build form
   - `FormGroup` và `FormControl`
   - Validation

3. **CRUD Operations:**
   - Create: `createTask()` → `save()`
   - Read: `ngOnInit()` → `list.hookToQuery()`
   - Update: `editTask()` → `save()`
   - Delete: `delete()` với confirmation

4. **ABP UI Components:**
   - `abp-modal` - Modal dialogs
   - `ngx-datatable` - Data tables
   - `*abpPermission` - Permission directive
   - `abpLocalization` - Localization pipe

### Common Patterns

- **ListService + ngx-datatable:** Standard list pattern
- **Reactive Forms + abp-modal:** Standard form pattern
- **ConfirmationService:** Delete confirmation
- **Permission directives:** Authorization in template

---

## Next Steps

Sau khi hiểu Angular Components, bạn sẽ học về:
- **Bài 14:** Routing và Navigation
- **Bài 15:** Localization trong Angular

---

## Questions?

Nếu có câu hỏi, hãy hỏi mentor hoặc tham khảo:
- [ABP Angular Components](https://docs.abp.io/en/abp/latest/UI/Angular/Components)
- [Angular Reactive Forms](https://angular.io/guide/reactive-forms)
