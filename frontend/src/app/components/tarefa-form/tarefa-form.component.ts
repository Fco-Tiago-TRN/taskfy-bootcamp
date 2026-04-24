import { HttpErrorResponse } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { STATUS_LABELS, STATUS_TAREFA, Tarefa, criarTarefaVazia } from '../../models/tarefa.model';
import { TarefaService } from '../../services/tarefa.service';

@Component({
  selector: 'app-tarefa-form',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './tarefa-form.component.html',
})
export class TarefaFormComponent implements OnChanges {
  @Input() tarefaEdit: Tarefa | null = null;
  @Input() usuarioPadrao = '';
  @Output() salvou = new EventEmitter<Tarefa>();
  @Output() cancelou = new EventEmitter<void>();

  readonly statusOptions = STATUS_TAREFA;
  readonly statusLabels = STATUS_LABELS;

  tarefa: Tarefa = this.criarEstadoInicial();
  erro = '';
  salvando = false;

  constructor(private readonly tarefaService: TarefaService) {}

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['tarefaEdit']) {
      this.sincronizarFormulario();
      return;
    }

    if (changes['usuarioPadrao'] && !this.tarefaEdit && !this.tarefa.responsavel.trim()) {
      this.tarefa = {
        ...this.tarefa,
        responsavel: this.usuarioPadrao,
      };
    }
  }

  salvar(): void {
    if (!this.tarefa.titulo.trim()) {
      this.erro = 'O campo titulo e obrigatorio.';
      return;
    }

    this.erro = '';
    this.salvando = true;

    if (this.tarefa.id) {
      this.tarefaService.updateTarefa(this.tarefa.id, this.tarefa).subscribe({
        next: (tarefaSalva) => this.finalizar(tarefaSalva),
        error: (erro) => this.tratarErro(erro, 'atualizar'),
      });

      return;
    }

    this.tarefaService.createTarefa(this.tarefa).subscribe({
      next: (tarefaSalva) => this.finalizar(tarefaSalva),
      error: (erro) => this.tratarErro(erro, 'criar'),
    });
  }

  cancelar(): void {
    this.resetarForm();
    this.cancelou.emit();
  }

  adicionarAnexos(event: Event): void {
    const input = event.target as HTMLInputElement;
    const arquivos = input.files ? Array.from(input.files) : [];

    if (!arquivos.length) {
      return;
    }

    this.tarefa = {
      ...this.tarefa,
      anexos: Array.from(new Set([...this.tarefa.anexos, ...arquivos.map((arquivo) => arquivo.name.trim())])),
    };

    input.value = '';
  }

  removerAnexo(anexo: string): void {
    this.tarefa = {
      ...this.tarefa,
      anexos: this.tarefa.anexos.filter((item) => item !== anexo),
    };
  }

  formatarData(data?: string): string {
    if (!data) {
      return '--/--/----';
    }

    const [ano, mes, dia] = data.split('-');
    return `${dia}/${mes}/${ano}`;
  }

  get tituloFormulario(): string {
    return this.tarefa.id ? 'Editar card da tarefa' : 'Nova tarefa';
  }

  get descricaoFormulario(): string {
    return this.tarefa.id
      ? 'Atualize as informacoes, refine o status e persista as mudancas no SQL Server.'
      : 'Registre uma nova atividade com responsavel, vencimento e anexos.';
  }

  get quantidadeAnexos(): number {
    return this.tarefa.anexos.length;
  }

  private finalizar(tarefaSalva: Tarefa): void {
    this.salvando = false;
    this.erro = '';
    this.salvou.emit(tarefaSalva);
    this.resetarForm();
  }

  private resetarForm(): void {
    this.tarefa = this.criarEstadoInicial();
    this.erro = '';
    this.salvando = false;
  }

  private sincronizarFormulario(): void {
    this.tarefa = this.tarefaEdit
      ? {
          ...this.tarefaEdit,
          anexos: [...this.tarefaEdit.anexos],
        }
      : this.criarEstadoInicial();

    this.erro = '';
    this.salvando = false;
  }

  private criarEstadoInicial(): Tarefa {
    return {
      ...criarTarefaVazia(),
      responsavel: this.usuarioPadrao,
    };
  }

  private tratarErro(erro: unknown, operacao: 'criar' | 'atualizar'): void {
    this.salvando = false;

    if (erro instanceof HttpErrorResponse) {
      if (erro.status === 0) {
        this.erro = 'A API nao respondeu. Confirme se o backend esta em execucao e se o SQL Server foi configurado.';
        return;
      }

      if (typeof erro.error === 'string' && erro.error.trim()) {
        this.erro = erro.error;
        return;
      }

      if (typeof erro.error?.title === 'string' && erro.error.title.trim()) {
        this.erro = erro.error.title;
        return;
      }
    }

    this.erro =
      operacao === 'criar'
        ? 'Ocorreu um erro ao criar a tarefa na API.'
        : 'Ocorreu um erro ao atualizar a tarefa na API.';
  }
}
