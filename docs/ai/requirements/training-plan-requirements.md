---
phase: requirements
title: Training Plan Requirements - ABP Framework & Angular
description: Yêu cầu cho chương trình training thực tập sinh về ABP Framework và Angular
---

# Training Plan Requirements - ABP Framework & Angular

## Problem Statement
**Vấn đề cần giải quyết:**
- Thực tập sinh ít kinh nghiệm, lần đầu tiếp xúc với ABP Framework và Angular
- Cần hiểu rõ cấu trúc dự án hiện tại (Acme.TaskManagement)
- Cần có khả năng tự tin làm được một dự án mới tương tự
- Thiếu tài liệu hướng dẫn có hệ thống từ cơ bản đến nâng cao

**Ai bị ảnh hưởng:**
- Thực tập sinh mới vào
- Junior developers
- Developers chuyển từ framework khác sang ABP

**Tình trạng hiện tại:**
- Dự án đã hoàn thiện nhưng chưa có tài liệu training
- Code có sẵn nhưng thiếu giải thích chi tiết về logic và kiến trúc

## Goals & Objectives

### Primary Goals
1. **Hiểu rõ kiến trúc ABP Framework:**
   - Layered Architecture (Domain, Application, Application.Contracts, EntityFrameworkCore, HttpApi)
   - Dependency Injection và Module System
   - Repository Pattern và Unit of Work

2. **Nắm vững Angular với ABP ng packages:**
   - Standalone Components
   - ABP Services (ListService, RestService, ConfirmationService)
   - Proxy Generation
   - Routing và Lazy Loading

3. **Hiểu rõ flow hoàn chỉnh từ Backend đến Frontend:**
   - Entity → DTO → Service → Controller → Angular Service → Component
   - Authorization và Permissions
   - Localization

4. **Có khả năng tự tạo feature mới:**
   - Tạo Entity mới
   - Tạo CRUD operations
   - Tạo UI component tương ứng

### Secondary Goals
- Hiểu về Database Migrations
- Hiểu về Testing trong ABP
- Hiểu về Deployment

### Non-goals
- Không tập trung vào advanced topics như Multi-tenancy phức tạp
- Không đi sâu vào performance optimization nâng cao
- Không cover tất cả ABP modules (chỉ focus vào những gì dự án đang dùng)

## User Stories & Use Cases

### Story 1: Onboarding
**As a** thực tập sinh mới  
**I want to** hiểu được cấu trúc thư mục và mục đích của từng layer  
**So that** tôi biết nên đặt code ở đâu khi làm feature mới

### Story 2: Backend Development
**As a** thực tập sinh  
**I want to** hiểu cách tạo một Entity và CRUD service  
**So that** tôi có thể tự tạo feature backend mới

### Story 3: Frontend Development
**As a** thực tập sinh  
**I want to** hiểu cách tạo component và kết nối với API  
**So that** tôi có thể tạo UI cho feature mới

### Story 4: End-to-End Understanding
**As a** thực tập sinh  
**I want to** trace được một request từ UI đến Database và ngược lại  
**So that** tôi hiểu được toàn bộ flow của ứng dụng

## Success Criteria

### Measurable Outcomes
1. Thực tập sinh có thể giải thích được:
   - Mục đích của từng layer trong ABP
   - Flow của một request từ Frontend đến Backend
   - Cách ABP xử lý Authorization và Permissions

2. Thực tập sinh có thể tự làm được:
   - Tạo một Entity mới với CRUD operations
   - Tạo Angular component tương ứng
   - Implement filtering, sorting, pagination

3. Thực tập sinh có thể trả lời được:
   - Khi nào dùng Repository vs AppService
   - Khi nào dùng DTO vs Entity
   - Cách generate proxy và khi nào cần regenerate

### Acceptance Criteria
- [ ] Thực tập sinh hoàn thành tất cả bài tập thực hành
- [ ] Thực tập sinh có thể tạo một feature mới độc lập (ví dụ: Product Management)
- [ ] Code của thực tập sinh follow đúng conventions và patterns của dự án
- [ ] Thực tập sinh có thể giải thích được code của mình

### Performance Benchmarks
- Thời gian training: 2-3 tuần (part-time) hoặc 1 tuần (full-time)
- Số lượng bài học: 10-12 bài
- Số lượng bài tập thực hành: 5-7 bài

## Constraints & Assumptions

### Technical Constraints
- Dự án hiện tại sử dụng ABP Framework (version mới nhất)
- Angular với Standalone Components
- Entity Framework Core
- SQL Server Database

### Business Constraints
- Thời gian training không quá 3 tuần
- Tài liệu phải dễ hiểu, có ví dụ cụ thể
- Phải có bài tập thực hành để reinforce kiến thức

### Assumptions
- Thực tập sinh đã có kiến thức cơ bản về:
  - C# và .NET
  - TypeScript và JavaScript
  - HTML/CSS
  - RESTful API concepts
- Thực tập sinh có thể đọc hiểu tiếng Anh (technical terms)
- Môi trường development đã được setup sẵn

## Questions & Open Items

### Unresolved Questions
- Format của tài liệu: Markdown files hay interactive tutorials?
- Có cần video recordings không?
- Có cần quiz/assessment không?

### Items Requiring Input
- Xác nhận thời gian training available
- Xác nhận mức độ kiến thức đầu vào của thực tập sinh
- Xác nhận tools/platform để deliver training (GitHub, Confluence, etc.)

### Research Needed
- Best practices cho ABP training materials
- Common mistakes của beginners với ABP
- Effective learning paths cho Angular + ABP
