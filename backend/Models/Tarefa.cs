using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;

namespace TaskAPI.Models
{
    public class Tarefa
    {
        [Key]
        public int Id { get; set; }

        [Required]
        [MaxLength(100)]
        public string Titulo { get; set; } = string.Empty;

        [MaxLength(500)]
        public string Descricao { get; set; } = string.Empty;

        [Required]
        public string Status { get; set; } = "Pendente";

        [MaxLength(100)]
        public string Responsavel { get; set; } = string.Empty;

        public DateTime DataCriacao { get; set; } = DateTime.Now;
        
        public DateTime? DataVencimento { get; set; }

        public List<string> Anexos { get; set; } = new List<string>();
    }
}
