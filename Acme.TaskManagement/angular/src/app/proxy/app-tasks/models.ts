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

export interface UserLookupDto {
  id?: string;
  userName?: string;
  name?: string;
  surname?: string;
  displayName?: string;
}