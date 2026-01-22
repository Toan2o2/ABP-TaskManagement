# Bài 15: Localization trong Angular

## Mục Tiêu

Sau bài này, bạn sẽ:
- ✅ Hiểu localization trong Angular với ABP
- ✅ Biết cách sử dụng localization pipe
- ✅ Biết cách sử dụng LocalizationService
- ✅ Biểu cách thêm translation keys
- ✅ Hiểu cách switch languages
- ✅ Biết cách format dates và numbers

## Localization là gì?

### Định Nghĩa

**Localization (i18n)** là quá trình adapt ứng dụng cho các ngôn ngữ và regions khác nhau.

**Ví dụ:**
- English: "New Task"
- Vietnamese: "Tạo công việc mới"

### ABP Localization

ABP hỗ trợ localization ở cả Backend và Frontend:
- **Backend:** JSON files trong `Domain.Shared/Localization/`
- **Frontend:** JSON files trong `assets/i18n/`

---

## Translation Files

### Frontend Translation Files

**File: `assets/i18n/en.json`**

```json
{
  "Menu:Home": "Home",
  "Menu:Tasks": "Tasks",
  "NewTask": "New Task",
  "EditTask": "Edit Task",
  "Title": "Title",
  "Description": "Description",
  "Status": "Status",
  "Save": "Save",
  "Cancel": "Cancel",
  "Task:New": "New",
  "Task:InProgress": "In Progress",
  "Task:Completed": "Completed"
}
```

**File: `assets/i18n/vi.json`**

```json
{
  "Menu:Home": "Trang chủ",
  "Menu:Tasks": "Danh sách Công việc",
  "NewTask": "Tạo công việc mới",
  "EditTask": "Chỉnh sửa công việc",
  "Title": "Tiêu đề",
  "Description": "Mô tả",
  "Status": "Trạng thái",
  "Save": "Lưu",
  "Cancel": "Hủy",
  "Task:New": "Mới",
  "Task:InProgress": "Đang thực hiện",
  "Task:Completed": "Hoàn thành"
}
```

### Translation Key Format

**Format:** `::KeyName` hoặc `KeyName`

**Ví dụ:**
- `::Menu:Tasks` - Namespace format
- `Menu:Tasks` - Simple format

**Recommendation:** Dùng `::` prefix cho consistency

---

## Sử Dụng Localization

### 1. Localization Pipe

**Trong Template:**

```html
<!-- Simple usage -->
{{ '::Menu:Tasks' | abpLocalization }}

<!-- With parameters (nếu có) -->
{{ '::WelcomeMessage' | abpLocalization: userName }}

<!-- In attributes -->
<label>{{ '::Title' | abpLocalization }}</label>
<button>{{ '::Save' | abpLocalization }}</button>
```

**Ví dụ trong TaskComponent:**

```html
<h5 class="card-title">{{ '::Menu:Tasks' | abpLocalization }}</h5>
<button>{{ '::NewTask' | abpLocalization }}</button>
<label>{{ '::Title' | abpLocalization }} *</label>
```

### 2. LocalizationService

**Trong Component:**

```typescript
import { LocalizationService } from '@abp/ng.core';

export class TaskComponent {
  private localizationService = inject(LocalizationService);
  
  getStatusLabel(status: number): string {
    const found = this.statusOptions.find((s) => s.value === status);
    if (found) {
      return this.localizationService.instant(found.labelKey);
    }
    return this.localizationService.instant('::Unknown');
  }
}
```

**Methods:**
- `instant(key)`: Get translation synchronously
- `localize(key, ...params)`: Get translation với parameters

### 3. Status Options với Localization

```typescript
statusOptions = [
  { value: 0, labelKey: '::Task:New' },
  { value: 1, labelKey: '::Task:InProgress' },
  { value: 2, labelKey: '::Task:Completed' },
];

// Trong template
<select formControlName="taskStatus">
  <option *ngFor="let option of statusOptions" [value]="option.value">
    {{ option.labelKey | abpLocalization }}
  </option>
</select>
```

---

## Thêm Translation Keys

### 1. Thêm vào JSON Files

**File: `assets/i18n/en.json`**

```json
{
  "Menu:Home": "Home",
  "Menu:Tasks": "Tasks",
  "Product:Name": "Product Name",
  "Product:Price": "Price",
  "Product:Stock": "Stock"
}
```

**File: `assets/i18n/vi.json`**

```json
{
  "Menu:Home": "Trang chủ",
  "Menu:Tasks": "Danh sách Công việc",
  "Product:Name": "Tên sản phẩm",
  "Product:Price": "Giá",
  "Product:Stock": "Tồn kho"
}
```

### 2. Sử Dụng trong Template

```html
<label>{{ '::Product:Name' | abpLocalization }}</label>
<input formControlName="name" />
```

### 3. Sử Dụng trong Component

```typescript
const productName = this.localizationService.instant('::Product:Name');
```

---

## Switch Language

### Language Selector

ABP cung cấp language selector component:

```html
<!-- ABP Language Selector -->
<abp-language-selector></abp-language-selector>
```

### Programmatic Language Switch

```typescript
import { ConfigStateService } from '@abp/ng.core';

export class AppComponent {
  constructor(private configState: ConfigStateService) {}
  
  switchLanguage(language: string) {
    this.configState.setEnvironment({
      ...this.configState.getEnvironment(),
      currentLanguage: {
        cultureName: language,
        displayName: language,
      },
    });
  }
}
```

---

## Date và Number Formatting

### Date Formatting

**Localized Date Pipe:**

```typescript
// Custom pipe
import { Pipe, PipeTransform } from '@angular/core';
import { DatePipe } from '@angular/common';
import { ConfigStateService } from '@abp/ng.core';

@Pipe({ name: 'localizedDate' })
export class LocalizedDatePipe implements PipeTransform {
  constructor(private configState: ConfigStateService) {}
  
  transform(value: any, format: string = 'short'): string {
    const locale = this.configState.getOne('currentLanguage')?.cultureName || 'en';
    const datePipe = new DatePipe(locale);
    return datePipe.transform(value, format) || '';
  }
}
```

**Sử dụng:**

```html
{{ row.creationTime | localizedDate: 'short' }}
{{ row.creationTime | localizedDate: 'medium' }}
{{ row.creationTime | localizedDate: 'long' }}
```

### Number Formatting

```typescript
import { DecimalPipe } from '@angular/common';

const price = 1234.56;
const formatted = new DecimalPipe('en').transform(price, '1.2-2');
// Result: "1,234.56"
```

---

## Best Practices

### 1. Luôn Dùng Localization

✅ **Good:**
```html
{{ '::Menu:Tasks' | abpLocalization }}
```

❌ **Bad:**
```html
Tasks  <!-- Hard-coded -->
```

### 2. Consistent Key Naming

✅ **Good:**
```json
{
  "Menu:Tasks": "Tasks",
  "Task:New": "New",
  "Task:Edit": "Edit"
}
```

❌ **Bad:**
```json
{
  "tasks": "Tasks",
  "new_task": "New",
  "editTask": "Edit"  // Inconsistent
}
```

### 3. Namespace Keys

✅ **Good:**
```json
{
  "Task:Title": "Title",
  "Task:Description": "Description",
  "Product:Name": "Name",
  "Product:Price": "Price"
}
```

**Lợi ích:**
- Dễ organize
- Tránh conflicts
- Dễ maintain

### 4. Keep Translations in Sync

✅ **Good:**
```json
// en.json và vi.json có cùng keys
{
  "Menu:Tasks": "Tasks"  // en
  "Menu:Tasks": "Danh sách Công việc"  // vi
}
```

❌ **Bad:**
```json
// Missing keys
{
  "Menu:Tasks": "Tasks"  // en
  // Missing in vi.json
}
```

---

## Bài Tập Thực Hành

### Exercise 1: Phân Tích Translation Files

1. Mở `assets/i18n/en.json` và `vi.json`
2. So sánh:
   - Có bao nhiêu keys?
   - Keys có giống nhau không?
   - Có keys nào missing không?

### Exercise 2: Thêm Translation Keys

Thêm translations cho Product:

1. **en.json:**
```json
{
  "Menu:Products": "Products",
  "NewProduct": "New Product",
  "EditProduct": "Edit Product",
  "Product:Name": "Product Name",
  "Product:Price": "Price",
  "Product:Stock": "Stock",
  "Product:Status": "Status"
}
```

2. **vi.json:**
```json
{
  "Menu:Products": "Sản phẩm",
  "NewProduct": "Tạo sản phẩm mới",
  "EditProduct": "Chỉnh sửa sản phẩm",
  "Product:Name": "Tên sản phẩm",
  "Product:Price": "Giá",
  "Product:Stock": "Tồn kho",
  "Product:Status": "Trạng thái"
}
```

3. Sử dụng trong `ProductComponent` template

### Exercise 3: Localization trong Component

Thêm helper methods cho Product status:

```typescript
productStatusOptions = [
  { value: 0, labelKey: '::Product:Draft' },
  { value: 1, labelKey: '::Product:Active' },
  { value: 2, labelKey: '::Product:Inactive' },
];

getProductStatusLabel(status: number): string {
  const found = this.productStatusOptions.find((s) => s.value === status);
  return found 
    ? this.localizationService.instant(found.labelKey)
    : this.localizationService.instant('::Unknown');
}
```

### Exercise 4: Test Language Switch

1. Thêm language selector vào app
2. Switch giữa English và Vietnamese
3. Verify translations thay đổi đúng

---

## Tóm Tắt

### Key Concepts

1. **Localization:**
   - Translation files (JSON)
   - Translation keys
   - Multiple languages

2. **Usage:**
   - `abpLocalization` pipe
   - `LocalizationService`
   - Status options với labelKey

3. **Translation Files:**
   - `assets/i18n/en.json`
   - `assets/i18n/vi.json`
   - Keep in sync

4. **Formatting:**
   - Date formatting
   - Number formatting
   - Locale-aware

### Common Patterns

- **Always use localization:** No hard-coded text
- **Consistent naming:** Namespace format
- **Keep in sync:** All languages have same keys
- **Use pipes in templates:** `| abpLocalization`

---

## Next Steps

Sau khi hiểu Localization, bạn đã hoàn thành Phase 3: Frontend Mastery! 🎉

Tiếp theo:
- **Phase 4:** Integration & Practice

---

## Questions?

Nếu có câu hỏi, hãy hỏi mentor hoặc tham khảo:
- [ABP Localization](https://docs.abp.io/en/abp/latest/Localization)
- [Angular i18n](https://angular.io/guide/i18n)
