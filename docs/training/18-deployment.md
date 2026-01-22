# Bài 18: Deployment và Best Practices

## Mục Tiêu

Sau bài này, bạn sẽ:
- ✅ Biết cách build và publish ứng dụng
- ✅ Hiểu cách deploy database migrations
- ✅ Biết cách configure environments
- ✅ Hiểu best practices cho production
- ✅ Biết cách troubleshoot deployment issues

## Build và Publish

### Backend - .NET

#### Build

```bash
# Development build
dotnet build

# Release build
dotnet build -c Release
```

#### Publish

```bash
# Publish cho production
dotnet publish -c Release -o ./publish

# Publish với specific runtime
dotnet publish -c Release -r win-x64 -o ./publish
```

**Output:**
- Compiled DLLs
- Configuration files
- Dependencies

### Frontend - Angular

#### Build

```bash
# Development build
ng build

# Production build
ng build --configuration production
```

**Output:**
- `dist/` folder với compiled files
- Optimized và minified
- Tree-shaken

#### Build Options

```bash
# With source maps (for debugging)
ng build --source-map

# With AOT (Ahead-of-Time compilation)
ng build --aot

# With optimization
ng build --optimization
```

---

## Database Migrations trong Production

### Migration Strategy

#### Option 1: Manual Migration

```bash
# On production server
dotnet ef database update --project . --startup-project ../HttpApi.Host
```

#### Option 2: DbMigrator Application

**File: `DbMigrator/Program.cs`**

```csharp
public class Program
{
    public async static Task Main(string[] args)
    {
        // Run migrations automatically
        await CreateHostBuilder(args).RunConsoleAsync();
    }
}
```

**Run:**
```bash
dotnet run --project src/Acme.TaskManagement.DbMigrator
```

#### Option 3: CI/CD Pipeline

```yaml
# Example GitHub Actions
- name: Run Migrations
  run: |
    dotnet ef database update --project . --startup-project ../HttpApi.Host
```

### Migration Best Practices

1. **Test Migrations:** Test trên staging trước
2. **Backup Database:** Always backup trước khi migrate
3. **Rollback Plan:** Có plan rollback nếu cần
4. **Monitor:** Monitor migration progress

---

## Environment Configuration

### appsettings.json Structure

```json
{
  "ConnectionStrings": {
    "Default": "Server=localhost;Database=TaskManagement;Trusted_Connection=True;"
  },
  "AuthServer": {
    "Authority": "https://localhost:44315",
    "RequireHttpsMetadata": "false"
  },
  "App": {
    "SelfUrl": "https://localhost:44315",
    "ClientUrl": "http://localhost:4200",
    "CorsOrigins": "http://localhost:4200"
  }
}
```

### appsettings.Production.json

```json
{
  "ConnectionStrings": {
    "Default": "Server=prod-server;Database=TaskManagement;User Id=user;Password=***;"
  },
  "AuthServer": {
    "Authority": "https://api.yourdomain.com",
    "RequireHttpsMetadata": "true"
  },
  "App": {
    "SelfUrl": "https://api.yourdomain.com",
    "ClientUrl": "https://yourdomain.com",
    "CorsOrigins": "https://yourdomain.com"
  },
  "Logging": {
    "LogLevel": {
      "Default": "Warning",
      "Microsoft": "Warning",
      "System": "Warning"
    }
  }
}
```

### Environment Variables

```bash
# Set environment variables
export ASPNETCORE_ENVIRONMENT=Production
export ConnectionStrings__Default="Server=..."
```

**Hoặc trong appsettings:**
```json
{
  "ConnectionStrings": {
    "Default": "${DB_CONNECTION_STRING}"
  }
}
```

---

## Deployment Scenarios

### Scenario 1: IIS (Windows)

#### Steps

1. **Publish Application:**
```bash
dotnet publish -c Release -o C:\inetpub\wwwroot\TaskManagement
```

2. **Create IIS Site:**
   - Open IIS Manager
   - Create new Application Pool
   - Create new Website
   - Point to publish folder

3. **Configure:**
   - Set Application Pool to .NET CLR Version: No Managed Code
   - Set Start Mode: AlwaysRunning

#### web.config

```xml
<?xml version="1.0" encoding="utf-8"?>
<configuration>
  <system.webServer>
    <handlers>
      <add name="aspNetCore" path="*" verb="*" modules="AspNetCoreModuleV2" resourceType="Unspecified" />
    </handlers>
    <aspNetCore processPath="dotnet" 
                arguments=".\Acme.TaskManagement.HttpApi.Host.dll" 
                stdoutLogEnabled="false" 
                stdoutLogFile=".\logs\stdout" />
  </system.webServer>
</configuration>
```

### Scenario 2: Docker

#### Dockerfile

```dockerfile
FROM mcr.microsoft.com/dotnet/aspnet:9.0 AS base
WORKDIR /app
EXPOSE 80
EXPOSE 443

FROM mcr.microsoft.com/dotnet/sdk:9.0 AS build
WORKDIR /src
COPY ["src/Acme.TaskManagement.HttpApi.Host/Acme.TaskManagement.HttpApi.Host.csproj", "src/Acme.TaskManagement.HttpApi.Host/"]
RUN dotnet restore "src/Acme.TaskManagement.HttpApi.Host/Acme.TaskManagement.HttpApi.Host.csproj"
COPY . .
WORKDIR "/src/src/Acme.TaskManagement.HttpApi.Host"
RUN dotnet build "Acme.TaskManagement.HttpApi.Host.csproj" -c Release -o /app/build

FROM build AS publish
RUN dotnet publish "Acme.TaskManagement.HttpApi.Host.csproj" -c Release -o /app/publish

FROM base AS final
WORKDIR /app
COPY --from=publish /app/publish .
ENTRYPOINT ["dotnet", "Acme.TaskManagement.HttpApi.Host.dll"]
```

#### Build và Run

```bash
# Build image
docker build -t taskmanagement-api .

# Run container
docker run -d -p 5000:80 \
  -e ConnectionStrings__Default="Server=db;Database=TaskManagement;User Id=sa;Password=***;" \
  taskmanagement-api
```

### Scenario 3: Linux với systemd

#### Create Service File

**File: `/etc/systemd/system/taskmanagement.service`**

```ini
[Unit]
Description=TaskManagement API
After=network.target

[Service]
Type=notify
ExecStart=/usr/bin/dotnet /var/www/taskmanagement/Acme.TaskManagement.HttpApi.Host.dll
Restart=always
RestartSec=10
KillSignal=SIGINT
SyslogIdentifier=taskmanagement
User=www-data
Environment=ASPNETCORE_ENVIRONMENT=Production

[Install]
WantedBy=multi-user.target
```

#### Enable và Start

```bash
sudo systemctl enable taskmanagement
sudo systemctl start taskmanagement
sudo systemctl status taskmanagement
```

---

## Frontend Deployment

### Static Hosting

#### Option 1: Nginx

```nginx
server {
    listen 80;
    server_name yourdomain.com;
    
    root /var/www/taskmanagement/dist;
    index index.html;
    
    location / {
        try_files $uri $uri/ /index.html;
    }
    
    location /api {
        proxy_pass https://api.yourdomain.com;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
}
```

#### Option 2: Azure Static Web Apps

```yaml
# azure-static-web-apps.yml
app_location: "angular/dist"
api_location: ""
output_location: ""
```

#### Option 3: AWS S3 + CloudFront

1. Upload `dist/` to S3 bucket
2. Configure CloudFront distribution
3. Set up custom domain

---

## Best Practices

### 1. Security

✅ **Good:**
- Use HTTPS
- Secure connection strings
- Use environment variables for secrets
- Enable CORS properly
- Use strong passwords

❌ **Bad:**
- Hardcode secrets
- Use HTTP in production
- Expose sensitive data

### 2. Performance

✅ **Good:**
- Enable compression
- Use CDN for static files
- Enable caching
- Optimize database queries
- Use connection pooling

### 3. Monitoring

✅ **Good:**
- Logging (Serilog, Application Insights)
- Health checks
- Performance monitoring
- Error tracking

### 4. Backup

✅ **Good:**
- Regular database backups
- Backup configuration files
- Version control for code
- Document deployment process

---

## Troubleshooting

### Common Issues

#### Issue 1: Migration Fails

**Symptoms:**
- Error khi chạy migration
- Database schema không đúng

**Solutions:**
- Check connection string
- Verify migration files
- Check database permissions
- Review migration history

#### Issue 2: API Returns 500

**Symptoms:**
- API calls fail
- Server errors

**Solutions:**
- Check logs
- Verify configuration
- Check database connection
- Review error details

#### Issue 3: Frontend Cannot Connect to API

**Symptoms:**
- CORS errors
- 404 errors

**Solutions:**
- Check CORS configuration
- Verify API URL
- Check network connectivity
- Review proxy settings

---

## Deployment Checklist

### Pre-Deployment

- [ ] Code reviewed
- [ ] Tests passed
- [ ] Migrations tested
- [ ] Configuration verified
- [ ] Security audit
- [ ] Performance tested

### Deployment

- [ ] Backup database
- [ ] Deploy backend
- [ ] Run migrations
- [ ] Deploy frontend
- [ ] Verify endpoints
- [ ] Test functionality

### Post-Deployment

- [ ] Monitor logs
- [ ] Check performance
- [ ] Verify all features
- [ ] Test with users
- [ ] Document issues

---

## Tóm Tắt

### Key Concepts

1. **Build và Publish:**
   - Backend: `dotnet publish`
   - Frontend: `ng build --prod`

2. **Database Migrations:**
   - Manual migration
   - DbMigrator application
   - CI/CD pipeline

3. **Environment Configuration:**
   - appsettings files
   - Environment variables
   - Secure secrets

4. **Deployment Options:**
   - IIS (Windows)
   - Docker
   - Linux với systemd
   - Cloud platforms

5. **Best Practices:**
   - Security
   - Performance
   - Monitoring
   - Backup

---

## Next Steps

Sau khi hoàn thành tất cả bài học, bạn đã:
- ✅ Hiểu rõ ABP Framework architecture
- ✅ Thành thạo Backend development với ABP
- ✅ Thành thạo Frontend development với Angular + ABP
- ✅ Có khả năng tạo feature mới hoàn chỉnh
- ✅ Biết cách test và deploy

**Chúc mừng! Bạn đã hoàn thành training! 🎉**

---

## Questions?

Nếu có câu hỏi, hãy hỏi mentor hoặc tham khảo:
- [ABP Deployment](https://docs.abp.io/en/abp/latest/Deployment)
- [.NET Deployment](https://learn.microsoft.com/en-us/dotnet/core/deploying/)
- [Angular Deployment](https://angular.io/guide/deployment)
