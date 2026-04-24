using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.ChangeTracking;
using Microsoft.EntityFrameworkCore.Storage.ValueConversion;
using System.Text.Json;
using TaskAPI.Models;

namespace TaskAPI.Data
{
    public class AppDbContext : DbContext
    {
        public AppDbContext(DbContextOptions<AppDbContext> options) : base(options) { }

        public DbSet<Tarefa> Tarefas { get; set; }

        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            var anexosConverter = new ValueConverter<List<string>, string>(
                anexos => JsonSerializer.Serialize(anexos ?? new List<string>(), (JsonSerializerOptions?)null),
                json => string.IsNullOrWhiteSpace(json)
                    ? new List<string>()
                    : JsonSerializer.Deserialize<List<string>>(json, (JsonSerializerOptions?)null) ?? new List<string>());

            var anexosComparer = new ValueComparer<List<string>>(
                (left, right) =>
                    left == right ||
                    (left != null && right != null &&
                     left.Count == right.Count &&
                     left.SequenceEqual(right)),

                anexos => anexos == null
                    ? 0
                    : anexos.Aggregate(0, (h, v) => HashCode.Combine(h, v != null ? v.GetHashCode() : 0)),

                anexos => anexos == null ? new List<string>() : anexos.ToList()
            );

            modelBuilder.Entity<Tarefa>(entity =>
            {
                entity.Property(tarefa => tarefa.Titulo).IsRequired().HasMaxLength(100);
                entity.Property(tarefa => tarefa.Descricao).HasMaxLength(500);
                entity.Property(tarefa => tarefa.Status).IsRequired().HasMaxLength(40);
                entity.Property(tarefa => tarefa.Responsavel).HasMaxLength(100);
                entity.Property(tarefa => tarefa.Anexos)
                    .HasConversion(anexosConverter)
                    .Metadata.SetValueComparer(anexosComparer);

                entity.Property(tarefa => tarefa.Anexos)
                    .HasColumnType("nvarchar(max)");
            });
        }
    }
}