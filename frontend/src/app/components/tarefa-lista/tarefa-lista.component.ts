import { HttpErrorResponse } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { Component, Input, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  STATUS_LABELS,
  STATUS_TAREFA,
  Tarefa,
  TarefaFiltro,
  TarefaStatus,
  VisaoPainel,
  VISOES_PAINEL,
  criarTarefaVazia,
} from '../../models/tarefa.model';
import { TarefaService } from '../../services/tarefa.service';
import { TarefaFormComponent } from '../tarefa-form/tarefa-form.component';

interface ColunaKanban {
  status: TarefaStatus;
  descricao: string;
}

interface MetricaPainel {
  titulo: string;
  valor: string;
  detalhe: string;
  cor: string;
}

interface DiaCalendario {
  iso: string;
  numero: number;
  mesAtual: boolean;
  hoje: boolean;
  tarefas: Tarefa[];
}

@Component({
  selector: 'app-tarefa-lista',
  standalone: true,
  imports: [CommonModule, FormsModule, TarefaFormComponent],
  templateUrl: './tarefa-lista.component.html',
})
export class TarefaListaComponent implements OnInit {
  @Input() usuarioNome = 'Francisco Tiago';

  readonly filtrosDisponiveis: TarefaFiltro[] = ['Todos', ...STATUS_TAREFA];
  readonly statusDisponiveis = STATUS_TAREFA;
  readonly statusLabels = STATUS_LABELS;
  readonly visoes = VISOES_PAINEL;
  readonly diasSemana = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sab', 'Dom'];
  readonly colunasKanban: ColunaKanban[] = [
    { status: 'Pendente', descricao: 'Itens ainda nao iniciados e aguardando priorizacao.' },
    { status: 'Em Andamento', descricao: 'Tarefas em execucao com acompanhamento diario.' },
    { status: 'Concluida', descricao: 'Entregas finalizadas e prontas para validacao.' },
  ];

  tarefas: Tarefa[] = [];
  statusFiltro: TarefaFiltro = 'Todos';
  visaoAtiva: VisaoPainel = 'Lista';
  termoBusca = '';
  responsavelFiltro = 'Todos';
  somenteAtrasadas = false;
  tarefaModal: Tarefa | null = null;
  modalAberto = false;
  mensagem = '';
  erroApi = '';
  carregando = false;
  referenciaCalendario = this.inicioDoMes(new Date());
  diaSelecionado = this.isoData(new Date());

  constructor(private readonly tarefaService: TarefaService) {}

  ngOnInit(): void {
    this.carregarTarefas();
  }

  carregarTarefas(): void {
    this.carregando = true;

    this.tarefaService.getTarefas().subscribe({
      next: (tarefas) => {
        this.tarefas = this.ordenarTarefas(tarefas);
        this.erroApi = '';
        this.carregando = false;
        this.garantirDiaSelecionadoValido();
      },
      error: (erro) => {
        this.erroApi = this.extrairMensagemErro(
          erro,
          'Nao foi possivel carregar as tarefas. Verifique se a API esta ligada e conectada ao SQL Server.',
        );
        this.carregando = false;
      },
    });
  }

  abrirNovaTarefa(status?: TarefaStatus, dataVencimento?: string): void {
    this.tarefaModal = {
      ...criarTarefaVazia(),
      status: status ?? 'Pendente',
      responsavel: this.usuarioNome,
      dataVencimento: dataVencimento ?? '',
    };
    this.modalAberto = true;
  }

  abrirEdicao(tarefa: Tarefa): void {
    this.tarefaModal = {
      ...tarefa,
      anexos: [...tarefa.anexos],
    };
    this.modalAberto = true;
  }

  fecharModal(): void {
    this.modalAberto = false;
    this.tarefaModal = null;
  }

  aoSalvar(): void {
    const estavaEditando = Boolean(this.tarefaModal?.id);
    this.fecharModal();
    this.carregarTarefas();
    this.mostrarMensagem(estavaEditando ? 'Tarefa atualizada com sucesso.' : 'Tarefa criada com sucesso.');
  }

  deletarTarefa(id: number | undefined, event?: Event): void {
    event?.stopPropagation();

    if (!id || !confirm('Tem certeza que deseja excluir esta tarefa?')) {
      return;
    }

    this.tarefaService.deleteTarefa(id).subscribe({
      next: () => {
        if (this.tarefaModal?.id === id) {
          this.fecharModal();
        }

        this.carregarTarefas();
        this.mostrarMensagem('Tarefa excluida com sucesso.');
      },
      error: (erro) => {
        this.erroApi = this.extrairMensagemErro(erro, 'Nao foi possivel excluir a tarefa.');
      },
    });
  }

  atualizarStatusRapido(tarefa: Tarefa, status: TarefaStatus, event?: Event): void {
    event?.stopPropagation();

    if (tarefa.status === status || !tarefa.id) {
      return;
    }

    const payload: Tarefa = {
      ...tarefa,
      status,
    };

    this.tarefaService.updateTarefa(tarefa.id, payload).subscribe({
      next: () => {
        this.carregarTarefas();
        this.mostrarMensagem(`Status alterado para ${this.statusLabels[status]}.`);
      },
      error: (erro) => {
        this.erroApi = this.extrairMensagemErro(erro, 'Nao foi possivel atualizar o status.');
      },
    });
  }

  selecionarVisao(visao: VisaoPainel): void {
    this.visaoAtiva = visao;
    this.garantirDiaSelecionadoValido();
  }

  limparFiltros(): void {
    this.statusFiltro = 'Todos';
    this.termoBusca = '';
    this.responsavelFiltro = 'Todos';
    this.somenteAtrasadas = false;
  }

  alternarFiltroAtrasadas(): void {
    this.somenteAtrasadas = !this.somenteAtrasadas;
  }

  alterarMes(delta: number): void {
    this.referenciaCalendario = new Date(
      this.referenciaCalendario.getFullYear(),
      this.referenciaCalendario.getMonth() + delta,
      1,
    );
    this.garantirDiaSelecionadoValido();
  }

  selecionarDia(iso: string): void {
    this.diaSelecionado = iso;
  }

  contarPorStatus(status: TarefaStatus): number {
    return this.tarefas.filter((tarefa) => tarefa.status === status).length;
  }

  tarefasPorStatus(status: TarefaStatus): Tarefa[] {
    return this.tarefasFiltradas.filter((tarefa) => tarefa.status === status);
  }

  formatarData(data?: string): string {
    if (!data) {
      return '--/--/----';
    }

    const [ano, mes, dia] = data.split('-');
    return `${dia}/${mes}/${ano}`;
  }

  formatarMesAno(data: Date): string {
    return new Intl.DateTimeFormat('pt-BR', {
      month: 'long',
      year: 'numeric',
    }).format(data);
  }

  formatarDiaSelecionado(): string {
    return new Intl.DateTimeFormat('pt-BR', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    }).format(this.dataDeIso(this.diaSelecionado));
  }

  estaAtrasada(tarefa: Tarefa): boolean {
    if (!tarefa.dataVencimento || tarefa.status === 'Concluida') {
      return false;
    }

    return tarefa.dataVencimento < this.isoData(new Date());
  }

  resumoPrazo(tarefa: Tarefa): string {
    if (!tarefa.dataVencimento) {
      return 'Sem vencimento definido.';
    }

    if (this.estaAtrasada(tarefa)) {
      const diferenca = this.diferencaEmDias(this.isoData(new Date()), tarefa.dataVencimento);
      return `Atrasada ha ${Math.abs(diferenca)} dia(s).`;
    }

    const diferenca = this.diferencaEmDias(tarefa.dataVencimento, this.isoData(new Date()));

    if (diferenca === 0) {
      return 'Vence hoje.';
    }

    return diferenca > 0 ? `Vence em ${diferenca} dia(s).` : 'Sem prazo.';
  }

  classeBadgeStatus(status: TarefaStatus): string {
    switch (status) {
      case 'Concluida':
        return 'bg-emerald-50 text-emerald-700 ring-emerald-200';
      case 'Em Andamento':
        return 'bg-amber-50 text-amber-700 ring-amber-200';
      default:
        return 'bg-slate-100 text-slate-600 ring-slate-200';
    }
  }

  classeBordaCard(tarefa: Tarefa): string {
    if (this.estaAtrasada(tarefa)) {
      return 'border-rose-200 bg-rose-50/60';
    }

    switch (tarefa.status) {
      case 'Concluida':
        return 'border-emerald-200 bg-emerald-50/40';
      case 'Em Andamento':
        return 'border-[#ffd1ae] bg-[#fff6ef]';
      default:
        return 'border-slate-200 bg-white';
    }
  }

  classeBotaoVisao(visao: VisaoPainel): string {
    return this.visaoAtiva === visao
      ? 'bg-[#120c09] text-white shadow-[0_14px_24px_rgba(18,12,9,0.16)]'
      : 'bg-white text-slate-500 hover:bg-slate-50 hover:text-slate-800';
  }

  classeBotaoFiltro(filtro: TarefaFiltro): string {
    return this.statusFiltro === filtro
      ? 'border-[#120c09] bg-[#120c09] text-white'
      : 'border-slate-200 bg-white text-slate-500 hover:border-[#ffb36c] hover:text-[#120c09]';
  }

  resumoTexto(texto: string, limite = 150): string {
    if (!texto.trim()) {
      return 'Sem descricao cadastrada.';
    }

    return texto.length > limite ? `${texto.slice(0, limite).trim()}...` : texto;
  }

  get responsaveisDisponiveis(): string[] {
    return Array.from(new Set(this.tarefas.map((tarefa) => tarefa.responsavel.trim()).filter(Boolean))).sort((a, b) =>
      a.localeCompare(b),
    );
  }

  get tarefasFiltradas(): Tarefa[] {
    const termo = this.normalizarTexto(this.termoBusca);

    return this.ordenarTarefas(
      this.tarefas.filter((tarefa) => {
        const correspondeStatus = this.statusFiltro === 'Todos' || tarefa.status === this.statusFiltro;
        const correspondeResponsavel =
          this.responsavelFiltro === 'Todos' || tarefa.responsavel === this.responsavelFiltro;
        const correspondeAtraso = !this.somenteAtrasadas || this.estaAtrasada(tarefa);

        if (!termo) {
          return correspondeStatus && correspondeResponsavel && correspondeAtraso;
        }

        const conteudo = this.normalizarTexto(
          [
            tarefa.titulo,
            tarefa.descricao,
            tarefa.responsavel,
            this.statusLabels[tarefa.status],
            ...tarefa.anexos,
          ].join(' '),
        );

        return correspondeStatus && correspondeResponsavel && correspondeAtraso && conteudo.includes(termo);
      }),
    );
  }

  get metricasPainel(): MetricaPainel[] {
    const total = this.tarefas.length;
    const pendentes = this.contarPorStatus('Pendente');
    const andamento = this.contarPorStatus('Em Andamento');
    const concluidas = this.contarPorStatus('Concluida');
    const atrasadas = this.tarefas.filter((tarefa) => this.estaAtrasada(tarefa)).length;

    return [
      {
        titulo: 'Backlog total',
        valor: `${total}`,
        detalhe: total ? 'Cards sincronizados com a API.' : 'Nenhuma tarefa carregada ainda.',
        cor: 'from-[#ff9a3d] to-[#ff5a00]',
      },
      {
        titulo: 'Em andamento',
        valor: `${andamento}`,
        detalhe: 'Itens que precisam de acompanhamento ativo.',
        cor: 'from-[#ffb36c] to-[#ff7a18]',
      },
      {
        titulo: 'Concluidas',
        valor: `${concluidas}`,
        detalhe: total ? `${this.taxaConclusao}% do fluxo ja finalizado.` : 'Sem taxa de conclusao ainda.',
        cor: 'from-[#3ccf91] to-[#1f9f68]',
      },
      {
        titulo: 'Atrasadas',
        valor: `${atrasadas}`,
        detalhe: pendentes ? 'Use o filtro de atraso para priorizar.' : 'Nenhum risco imediato.',
        cor: 'from-[#ff7b7b] to-[#ff4f5e]',
      },
    ];
  }

  get taxaConclusao(): number {
    if (!this.tarefas.length) {
      return 0;
    }

    return Math.round((this.contarPorStatus('Concluida') / this.tarefas.length) * 100);
  }

  get tituloCalendario(): string {
    return this.formatarMesAno(this.referenciaCalendario);
  }

  get diasCalendario(): DiaCalendario[] {
    const inicioMes = this.inicioDoMes(this.referenciaCalendario);
    const fimMes = new Date(inicioMes.getFullYear(), inicioMes.getMonth() + 1, 0);
    const inicioGrade = new Date(inicioMes);
    const fimGrade = new Date(fimMes);
    const deslocamentoInicio = (inicioMes.getDay() + 6) % 7;
    const deslocamentoFim = 6 - ((fimMes.getDay() + 6) % 7);
    const tarefasPorData = new Map<string, Tarefa[]>();

    for (const tarefa of this.tarefasFiltradas) {
      if (!tarefa.dataVencimento) {
        continue;
      }

      const lista = tarefasPorData.get(tarefa.dataVencimento) ?? [];
      lista.push(tarefa);
      tarefasPorData.set(tarefa.dataVencimento, lista);
    }

    inicioGrade.setDate(inicioGrade.getDate() - deslocamentoInicio);
    fimGrade.setDate(fimGrade.getDate() + deslocamentoFim);

    const dias: DiaCalendario[] = [];
    const cursor = new Date(inicioGrade);
    const hoje = this.isoData(new Date());

    while (cursor <= fimGrade) {
      const iso = this.isoData(cursor);

      dias.push({
        iso,
        numero: cursor.getDate(),
        mesAtual: cursor.getMonth() === inicioMes.getMonth(),
        hoje: iso === hoje,
        tarefas: this.ordenarTarefas(tarefasPorData.get(iso) ?? []),
      });

      cursor.setDate(cursor.getDate() + 1);
    }

    return dias;
  }

  get tarefasDoDiaSelecionado(): Tarefa[] {
    return this.tarefasFiltradas.filter((tarefa) => tarefa.dataVencimento === this.diaSelecionado);
  }

  get statusApi(): string {
    if (this.erroApi) {
      return 'API indisponivel';
    }

    if (this.carregando) {
      return 'Sincronizando dados';
    }

    return 'API conectada';
  }

  trackById(_: number, tarefa: Tarefa): number | string {
    return tarefa.id ?? tarefa.titulo;
  }

  private mostrarMensagem(mensagem: string): void {
    this.mensagem = mensagem;
    setTimeout(() => {
      if (this.mensagem === mensagem) {
        this.mensagem = '';
      }
    }, 3500);
  }

  private extrairMensagemErro(erro: unknown, fallback: string): string {
    if (erro instanceof HttpErrorResponse) {
      if (erro.status === 0) {
        return 'A API nao respondeu. Confirme se o backend esta em execucao e se o SQL Server foi configurado.';
      }

      if (typeof erro.error === 'string' && erro.error.trim()) {
        return erro.error;
      }

      if (typeof erro.error?.title === 'string' && erro.error.title.trim()) {
        return erro.error.title;
      }
    }

    return fallback;
  }

  private ordenarTarefas(tarefas: Tarefa[]): Tarefa[] {
    return [...tarefas].sort((esquerda, direita) => {
      const atrasoEsquerda = this.estaAtrasada(esquerda) ? 1 : 0;
      const atrasoDireita = this.estaAtrasada(direita) ? 1 : 0;

      if (atrasoEsquerda !== atrasoDireita) {
        return atrasoDireita - atrasoEsquerda;
      }

      const vencimentoEsquerda = esquerda.dataVencimento || '9999-12-31';
      const vencimentoDireita = direita.dataVencimento || '9999-12-31';

      if (vencimentoEsquerda !== vencimentoDireita) {
        return vencimentoEsquerda.localeCompare(vencimentoDireita);
      }

      const criacaoEsquerda = esquerda.dataCriacao || '0000-00-00';
      const criacaoDireita = direita.dataCriacao || '0000-00-00';

      return criacaoDireita.localeCompare(criacaoEsquerda);
    });
  }

  private inicioDoMes(data: Date): Date {
    return new Date(data.getFullYear(), data.getMonth(), 1);
  }

  private isoData(data: Date): string {
    const ano = data.getFullYear();
    const mes = `${data.getMonth() + 1}`.padStart(2, '0');
    const dia = `${data.getDate()}`.padStart(2, '0');
    return `${ano}-${mes}-${dia}`;
  }

  private dataDeIso(iso: string): Date {
    const [ano, mes, dia] = iso.split('-').map(Number);
    return new Date(ano, mes - 1, dia);
  }

  private diferencaEmDias(dataFinalIso: string, dataInicialIso: string): number {
    const dataFinal = this.dataDeIso(dataFinalIso);
    const dataInicial = this.dataDeIso(dataInicialIso);
    const diferenca = dataFinal.getTime() - dataInicial.getTime();
    return Math.round(diferenca / (1000 * 60 * 60 * 24));
  }

  private normalizarTexto(valor: string): string {
    return valor
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .trim()
      .toLowerCase();
  }

  private garantirDiaSelecionadoValido(): void {
    const diasMesAtual = this.diasCalendario.filter((dia) => dia.mesAtual);

    if (diasMesAtual.some((dia) => dia.iso === this.diaSelecionado)) {
      return;
    }

    const diaComTarefa = diasMesAtual.find((dia) => dia.tarefas.length > 0)?.iso;
    this.diaSelecionado = diaComTarefa ?? this.isoData(this.referenciaCalendario);
  }
}
