export type TarefaStatus = 'Pendente' | 'Em Andamento' | 'Concluida';
export type TarefaFiltro = 'Todos' | TarefaStatus;
export type VisaoPainel = 'Lista' | 'Kanban' | 'Calendario';

export interface Tarefa {
  id?: number;
  titulo: string;
  descricao: string;
  status: TarefaStatus;
  responsavel: string;
  dataVencimento: string;
  dataCriacao?: string;
  anexos: string[];
}

export const STATUS_TAREFA: TarefaStatus[] = ['Pendente', 'Em Andamento', 'Concluida'];
export const STATUS_LABELS: Record<TarefaStatus, string> = {
  Pendente: 'Pendente',
  'Em Andamento': 'Em Andamento',
  Concluida: 'Concluida',
};

export const VISOES_PAINEL: VisaoPainel[] = ['Lista', 'Kanban', 'Calendario'];

export function criarTarefaVazia(): Tarefa {
  return {
    titulo: '',
    descricao: '',
    status: 'Pendente',
    responsavel: '',
    dataVencimento: '',
    anexos: [],
  };
}
