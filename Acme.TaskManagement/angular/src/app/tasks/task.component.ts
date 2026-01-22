import { ListService, PagedResultDto, LocalizationService } from '@abp/ng.core';
import { Component, OnInit, inject } from '@angular/core';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule, FormsModule } from '@angular/forms';
import { NgbDateNativeAdapter, NgbDateAdapter } from '@ng-bootstrap/ng-bootstrap';
import { ConfirmationService, Confirmation } from '@abp/ng.theme.shared';
import { AppTaskService } from '../proxy/app-tasks/app-task.service';
import { AppTaskDto, CreateTaskDto, UpdateTaskDto, UserLookupDto, GetTaskListDto } from '../proxy/app-tasks/models';
import { TaskStatus } from '../proxy/app-tasks/task-status.enum';
import { SharedModule } from '../shared/shared.module';
import { CommonModule } from '@angular/common';
import { LocalizedDatePipe } from '../shared/localized-date.pipe';
@Component({
  selector: 'app-task',
  standalone: true,
  imports: [CommonModule, SharedModule, ReactiveFormsModule, FormsModule, LocalizedDatePipe],
  templateUrl: './task.component.html',
  providers: [ListService, { provide: NgbDateAdapter, useClass: NgbDateNativeAdapter }],
})
export class TaskComponent implements OnInit {
  task = { items: [], totalCount: 0 } as PagedResultDto<AppTaskDto>;
  form: FormGroup;
  selectedTask = {} as AppTaskDto;
  isModalOpen = false;
  users: UserLookupDto[] = [];
  private localizationService = inject(LocalizationService);
  
  // Filter properties
  searchText: string = '';
  selectedStatus: TaskStatus | null = null;
  selectedUserId: string | null = null;
  
  // Status enum for dropdown - will be populated with localized labels
  statusOptions = [
    { value: 0, labelKey: '::Task:New' },
    { value: 1, labelKey: '::Task:InProgress' },
    { value: 2, labelKey: '::Task:Completed' },
  ];
  
  // Status options for filter (includes "All" option)
  // Using labelKey only, will be localized in template with pipe
  filterStatusOptions = [
    { value: null, labelKey: '::All' },
    { value: 0, labelKey: '::Task:New' },
    { value: 1, labelKey: '::Task:InProgress' },
    { value: 2, labelKey: '::Task:Completed' },
  ];
  
  constructor(
    public readonly list: ListService,
    private taskService: AppTaskService,
    private fb: FormBuilder,
    private confirmation: ConfirmationService
  ) { }
  ngOnInit() {
    const taskStreamCreator = (query: any) => {
      const input: GetTaskListDto = {
        ...query,
        filter: this.searchText || undefined,
        taskStatus: this.selectedStatus !== null ? this.selectedStatus : undefined,
        assignedUserId: this.selectedUserId || undefined,
      };
      return this.taskService.getList(input);
    };
    this.list.hookToQuery(taskStreamCreator).subscribe((response) => {
      this.task = response;
    });
    // Load users for dropdown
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

  /**
   * Load users for dropdown selection using the lookup endpoint.
   * This endpoint only requires TaskManagement.Default permission,
   * not AbpIdentity.Users permission, making it accessible to users
   * who can view tasks but don't have full user management permissions.
   */
  loadUsers() {
    this.taskService
      .getUserLookup()
      .subscribe({
        next: (response) => {
          this.users = response.items || [];
        },
        error: (error) => {
          console.error('Failed to load users:', error);
          // Optionally show user-friendly error message
          // You can use ABP's notification service here if needed
        }
      });
  }

  /**
   * Apply filters and refresh the list
   */
  applyFilters() {
    this.list.get();
  }

  /**
   * Clear all filters and refresh the list
   */
  clearFilters() {
    this.searchText = '';
    this.selectedStatus = null;
    this.selectedUserId = null;
    this.list.get();
  }
}