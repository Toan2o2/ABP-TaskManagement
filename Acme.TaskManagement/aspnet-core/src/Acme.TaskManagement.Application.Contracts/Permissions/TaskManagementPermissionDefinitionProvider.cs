using Acme.TaskManagement.Localization;
using Volo.Abp.Authorization.Permissions;
using Volo.Abp.Localization;

namespace Acme.TaskManagement.Permissions;

public class TaskManagementPermissionDefinitionProvider : PermissionDefinitionProvider
{
    public override void Define(IPermissionDefinitionContext context)
    {
        var myGroup = context.AddGroup(TaskManagementPermissions.GroupName, L("Permission:TaskManagement"));
        //Define your own permissions here. Example:
        //myGroup.AddPermission(TaskManagementPermissions.MyPermission1, L("Permission:MyPermission1"));
        var taskManagement = myGroup.AddPermission(TaskManagementPermissions.Default, L("Permission:TaskManagement"));
        taskManagement.AddChild(TaskManagementPermissions.Create, L("Permission:TaskManagement.Create"));
        taskManagement.AddChild(TaskManagementPermissions.Edit, L("Permission:TaskManagement.Edit"));
        taskManagement.AddChild(TaskManagementPermissions.Delete, L("Permission:TaskManagement.Delete"));
    }

    private static LocalizableString L(string name)
    {
        return LocalizableString.Create<TaskManagementResource>(name);
    }
}
