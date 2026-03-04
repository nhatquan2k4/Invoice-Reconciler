using InvoiceReconciler.Interface;
using InvoiceReconciler.Services;
using Microsoft.OpenApi.Models;
using DotNetEnv;

// Load .env file
Env.Load();

var builder = WebApplication.CreateBuilder(args);

// Add services to the container
builder.Services.AddControllers();
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen(c =>
{
    c.SwaggerDoc("v1", new OpenApiInfo
    {
        Title = "Invoice Reconciler API",
        Version = "1.0.0",
        Description = "Backend API cho hệ thống đối soát hóa đơn"
    });
    
    // Add API Key header parameter for Swagger
    c.AddSecurityDefinition("ApiKey", new OpenApiSecurityScheme
    {
        Description = "LlamaIndex Cloud API Key",
        Name = "X-API-Key",
        In = ParameterLocation.Header,
        Type = SecuritySchemeType.ApiKey
    });
});

// Configure CORS
var corsOrigins = builder.Configuration["CorsOrigins"]?.Split(',') ?? new[] { "http://localhost:3000", "http://localhost:8000" };
builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowFrontend", policy =>
    {
        policy.WithOrigins(corsOrigins)
              .AllowAnyMethod()
              .AllowAnyHeader()
              .AllowCredentials();
    });
});

// Register services
builder.Services.AddSingleton<ILlamaIndexInterface, LlamaIndexService>();
builder.Services.AddSingleton<IReconciliationWorkflowInterface, ReconciliationWorkflowService>();
builder.Services.AddSingleton<IReconciliationInterface, ReconciliationService>();
builder.Services.AddHttpClient();

var app = builder.Build();

// Configure the HTTP request pipeline
if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI(c =>
    {
        c.SwaggerEndpoint("/swagger/v1/swagger.json", "Invoice Reconciler API v1");
        c.RoutePrefix = "docs";
    });
}

app.UseCors("AllowFrontend");
app.UseAuthorization();
app.MapControllers();

// Root endpoint
app.MapGet("/", () => new
{
    message = "Invoice Reconciler API",
    version = "1.0.0",
    docs = "/docs",
}).WithName("Root");

// Health check endpoint
app.MapGet("/health", () => new { status = "healthy" }).WithName("HealthCheck");

app.Run();
