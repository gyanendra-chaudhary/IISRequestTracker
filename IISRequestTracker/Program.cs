using IISRequestTracker.Hubs;
using IISRequestTracker.MiddlewareExtensions;
using IISRequestTracker.SubscribeTableDependencies;

var builder = WebApplication.CreateBuilder(args);

// Add services to the container.
builder.Services.AddControllersWithViews();
builder.Services.AddSignalR();

// DI
builder.Services.AddSingleton<DashboardHub>();
builder.Services.AddSingleton<SubscribeHttpRequestLogTableDependency>();

var app = builder.Build();
//var connectionString = app.Configuration.GetConnectionString("DefaultConnection");
var connectionString = @"Server=localhost\SQLEXPRESS;Database=IISMonitor;Integrated Security=True;";

// Configure the HTTP request pipeline.
if (!app.Environment.IsDevelopment())
{
    app.UseExceptionHandler("/Home/Error");
    // The default HSTS value is 30 days. You may want to change this for production scenarios, see https://aka.ms/aspnetcore-hsts.
    app.UseHsts();
}

app.UseHttpsRedirection();
app.UseStaticFiles();

app.UseRouting();

app.UseAuthorization();
app.MapHub<DashboardHub>("/dashboardHub");

app.MapControllerRoute(
    name: "default",
    pattern: "{controller=Dashboard}/{action=Index}/{id?}");

/*
 * we must call SubscribeTableDependency() here
 * we create one middleware and call SubscribeTableDependency() method in the middleware
 */

app.UseSqlTableDependency<SubscribeHttpRequestLogTableDependency>(connectionString);

app.Run();