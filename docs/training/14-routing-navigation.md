# Bài 14: Routing và Navigation

## Mục Tiêu

Sau bài này, bạn sẽ:
- ✅ Hiểu routing trong Angular với ABP
- ✅ Biết cách configure routes
- ✅ Hiểu lazy loading
- ✅ Biết cách thêm routes mới
- ✅ Hiểu navigation trong ABP
- ✅ Biết cách thêm menu items

## Routing trong Angular

### Route Configuration

**File: `app.routes.ts`**

```typescript
import { Routes } from '@angular/router';

export const appRoutes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    loadChildren: () => import('./home/home.routes').then(m => m.homeRoutes),
  },
  {
    path: 'account',
    loadChildren: () => import('@abp/ng.account').then(m => m.createRoutes()),
  },
  {
    path: 'identity',
    loadChildren: () => import('@abp/ng.identity').then(m => m.createRoutes()),
  },
  {
    path: 'tasks',
    loadChildren: () => import('./tasks/tasks.routes').then((m) => m.tasksRoutes),
  },
];
```

**Giải thích:**
- `Routes`: Array of route configurations
- `path`: URL path
- `loadChildren`: Lazy load module/component
- `pathMatch: 'full'`: Exact match

---

## Lazy Loading

### Lazy Load Component

**File: `tasks/tasks.routes.ts`**

```typescript
import { Routes } from '@angular/router';

export const tasksRoutes: Routes = [
  {
    path: '',
    loadComponent: () => import('./task.component').then(m => m.TaskComponent),
  },
];
```

**Giải thích:**
- `loadComponent`: Lazy load standalone component
- Component chỉ được load khi route được access
- Giảm initial bundle size

### Lazy Load Module (Legacy)

```typescript
{
  path: 'tasks',
  loadChildren: () => import('./tasks/tasks.module').then(m => m.TasksModule),
}
```

**Lưu ý:** Với standalone components, dùng `loadComponent` thay vì `loadChildren`.

---

## Route Configuration Patterns

### 1. Root Route

```typescript
{
  path: '',
  pathMatch: 'full',
  loadChildren: () => import('./home/home.routes').then(m => m.homeRoutes),
}
```

**URL:** `/`

### 2. Feature Route

```typescript
{
  path: 'tasks',
  loadChildren: () => import('./tasks/tasks.routes').then(m => m.tasksRoutes),
}
```

**URL:** `/tasks`

### 3. Nested Routes

```typescript
// tasks.routes.ts
export const tasksRoutes: Routes = [
  {
    path: '',
    loadComponent: () => import('./task.component').then(m => m.TaskComponent),
  },
  {
    path: ':id',
    loadComponent: () => import('./task-detail.component').then(m => m.TaskDetailComponent),
  },
];
```

**URLs:**
- `/tasks` - List
- `/tasks/123` - Detail

### 4. ABP Module Routes

```typescript
{
  path: 'identity',
  loadChildren: () => import('@abp/ng.identity').then(m => m.createRoutes()),
}
```

**Giải thích:**
- ABP modules cung cấp `createRoutes()` function
- Tự động tạo routes cho module

---

## Navigation

### Router Navigation

```typescript
import { Router } from '@angular/router';

export class TaskComponent {
  constructor(private router: Router) {}
  
  navigateToDetail(id: string) {
    this.router.navigate(['/tasks', id]);
  }
  
  navigateToHome() {
    this.router.navigate(['/']);
  }
}
```

### Template Navigation

```html
<!-- Using routerLink -->
<a [routerLink]="['/tasks']">Tasks</a>
<a [routerLink]="['/tasks', task.id]">View Details</a>

<!-- With query params -->
<a [routerLink]="['/tasks']" [queryParams]="{ status: 'new' }">New Tasks</a>
```

---

## Menu Configuration

### ABP Menu System

ABP có menu system tích hợp. Menu items được configure trong backend hoặc frontend.

### Thêm Menu Item

**Option 1: Qua Backend (Recommended)**

Trong `TaskManagementMenuContributor.cs`:

```csharp
public class TaskManagementMenuContributor : IMenuContributor, ITransientDependency
{
    public async Task ConfigureMenuAsync(MenuConfigurationContext context)
    {
        if (context.Menu.Name == StandardMenus.Main)
        {
            context.Menu.AddItem(new ApplicationMenuItem(
                "TaskManagement",
                l["Menu:TaskManagement"],
                icon: "fa fa-tasks"
            ).AddItem(new ApplicationMenuItem(
                "TaskManagement.Tasks",
                l["Menu:Tasks"],
                url: "/tasks"
            )));
        }
    }
}
```

**Option 2: Qua Frontend**

Trong `route.provider.ts`:

```typescript
import { eLayoutType, RoutesService } from '@abp/ng.core';

export function configureRoutes(routesService: RoutesService) {
  routesService.add([
    {
      path: '/tasks',
      name: '::Menu:Tasks',
      iconClass: 'fa fa-tasks',
      order: 1,
      layout: eLayoutType.application,
    },
  ]);
}
```

---

## Route Guards

### Authentication Guard

```typescript
{
  path: 'tasks',
  loadChildren: () => import('./tasks/tasks.routes').then(m => m.tasksRoutes),
  canActivate: [AuthGuard], // Require authentication
}
```

### Permission Guard

```typescript
import { PermissionGuard } from '@abp/ng.core';

{
  path: 'tasks',
  loadChildren: () => import('./tasks/tasks.routes').then(m => m.tasksRoutes),
  canActivate: [PermissionGuard],
  data: {
    requiredPolicy: 'TaskManagement.Default',
  },
}
```

---

## Best Practices

### 1. Sử Dụng Lazy Loading

✅ **Good:**
```typescript
{
  path: 'tasks',
  loadComponent: () => import('./tasks/task.component').then(m => m.TaskComponent),
}
```

❌ **Bad:**
```typescript
// Eager loading - tăng initial bundle size
import { TaskComponent } from './tasks/task.component';

{
  path: 'tasks',
  component: TaskComponent,
}
```

### 2. Organize Routes

✅ **Good:**
```typescript
// app.routes.ts - Main routes
// tasks/tasks.routes.ts - Feature routes
```

❌ **Bad:**
```typescript
// Tất cả routes trong một file - khó maintain
```

### 3. Use Route Guards

✅ **Good:**
```typescript
{
  path: 'admin',
  canActivate: [PermissionGuard],
  data: { requiredPolicy: 'Admin' },
}
```

❌ **Bad:**
```typescript
// No guard - security risk
{
  path: 'admin',
}
```

---

## Bài Tập Thực Hành

### Exercise 1: Phân Tích Routes

1. Mở `app.routes.ts`
2. Trả lời:
   - Có bao nhiêu routes?
   - Routes nào là lazy loaded?
   - Routes nào từ ABP modules?

### Exercise 2: Thêm Route Mới

Thêm route cho Product:

1. Tạo `products/products.routes.ts`:
```typescript
import { Routes } from '@angular/router';

export const productsRoutes: Routes = [
  {
    path: '',
    loadComponent: () => import('./product.component').then(m => m.ProductComponent),
  },
];
```

2. Thêm vào `app.routes.ts`:
```typescript
{
  path: 'products',
  loadChildren: () => import('./products/products.routes').then(m => m.productsRoutes),
}
```

3. Test: Navigate to `/products`

### Exercise 3: Thêm Menu Item

Thêm menu item cho Products:

1. Update `route.provider.ts` hoặc backend menu contributor
2. Verify menu item xuất hiện

### Exercise 4: Nested Routes

Tạo nested routes cho Product:

```typescript
export const productsRoutes: Routes = [
  {
    path: '',
    loadComponent: () => import('./product-list.component').then(m => m.ProductListComponent),
  },
  {
    path: ':id',
    loadComponent: () => import('./product-detail.component').then(m => m.ProductDetailComponent),
  },
];
```

---

## Tóm Tắt

### Key Concepts

1. **Routing:**
   - Route configuration
   - Lazy loading
   - Nested routes

2. **Navigation:**
   - Router service
   - routerLink directive

3. **Menu:**
   - Menu contributors
   - Route providers

4. **Route Guards:**
   - Authentication guard
   - Permission guard

### Common Patterns

- **Lazy Loading:** Always use for features
- **Route Organization:** Separate files per feature
- **Menu Items:** Configure in backend or frontend
- **Route Guards:** Use for security

---

## Next Steps

Sau khi hiểu Routing và Navigation, bạn sẽ học về:
- **Bài 15:** Localization trong Angular

---

## Questions?

Nếu có câu hỏi, hãy hỏi mentor hoặc tham khảo:
- [Angular Routing](https://angular.io/guide/router)
- [ABP Menu System](https://docs.abp.io/en/abp/latest/UI/Angular/Navigation)
