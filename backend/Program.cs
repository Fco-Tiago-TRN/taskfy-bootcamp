using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using TaskAPI.Data;

var builder = WebApplication.CreateBuilder(args);
const string corsPolicyName = "LocalFrontend";

var allowedOrigins = builder.Configuration.GetSection("Cors:AllowedOrigins").Get<string[]>()
    ?? new[]
    {
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://localhost:4200",
        "http://127.0.0.1:4200",
        "http://localhost:5173",
        "http://127.0.0.1:5173"
    };

builder.Services.AddCors(options =>
{
    options.AddPolicy(corsPolicyName, policy =>
        policy.WithOrigins(allowedOrigins)
              .AllowAnyMethod()
              .AllowAnyHeader());
});

builder.Services.AddControllers();
builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseSqlServer(builder.Configuration.GetConnectionString("DefaultConnection")));
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

var app = builder.Build();

try
{
    using var scope = app.Services.CreateScope();
    var dbContext = scope.ServiceProvider.GetRequiredService<AppDbContext>();

    var temMigrations = dbContext.Database.GetMigrations().Any();

    if (temMigrations)
    {
        dbContext.Database.Migrate();
    }
    else
    {
        dbContext.Database.EnsureCreated();
    }
}
catch (SqlException exception) when (ConnectionStringUsesLocalDb(builder.Configuration) && IsLocalDbMissing(exception))
{
    app.Logger.LogCritical(
        exception,
        "The API could not start because SQL Server LocalDB was not found. Update DefaultConnection or install LocalDB.");

    throw new InvalidOperationException(
        "Falha ao iniciar a API: a connection string atual usa (localdb)\\MSSQLLocalDB, mas o SQL Server LocalDB nao foi encontrado nesta maquina. Instale o SQL Server Express LocalDB ou altere a chave ConnectionStrings:DefaultConnection em backend/appsettings.json para uma instancia existente, como localhost\\SQLEXPRESS.",
        exception);
}
catch (SqlException exception)
{
    app.Logger.LogCritical(
        exception,
        "The API could not connect to SQL Server using the configured DefaultConnection.");

    throw new InvalidOperationException(
        "Falha ao iniciar a API: nao foi possivel conectar ao SQL Server configurado em ConnectionStrings:DefaultConnection. Revise o nome da instancia, credenciais e permissao de conexao antes de executar novamente.",
        exception);
}

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

app.UseCors(corsPolicyName);
app.UseAuthorization();
app.MapControllers();
app.MapGet("/", () => Results.Redirect("/swagger"));
app.Run();

static bool ConnectionStringUsesLocalDb(IConfiguration configuration)
{
    var connectionString = configuration.GetConnectionString("DefaultConnection") ?? string.Empty;
    return connectionString.Contains("(localdb)", StringComparison.OrdinalIgnoreCase);
}

static bool IsLocalDbMissing(SqlException exception)
{
    return exception.Message.Contains("Local Database Runtime", StringComparison.OrdinalIgnoreCase)
        || exception.Message.Contains("localdb", StringComparison.OrdinalIgnoreCase)
        || exception.Message.Contains("instance-specific error", StringComparison.OrdinalIgnoreCase);
}
