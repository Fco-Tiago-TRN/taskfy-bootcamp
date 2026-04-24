import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../environments/environment';
import { Tarefa, TarefaStatus } from '../models/tarefa.model';

interface TarefaApiResponse {
  id?: number;
  titulo?: string;
  descricao?: string;
  status?: string;
  responsavel?: string | null;
  dataVencimento?: string | null;
  dataCriacao?: string | null;
  anexos?: string[] | null;
}

@Injectable({
  providedIn: 'root',
})
export class TarefaService {
  private readonly apiUrl = environment.apiUrl;

  constructor(private readonly http: HttpClient) {}

  getTarefas(): Observable<Tarefa[]> {
    return this.http
      .get<TarefaApiResponse[]>(this.apiUrl)
      .pipe(map((tarefas) => tarefas.map((tarefa) => this.normalizarTarefa(tarefa))));
  }

  getTarefa(id: number): Observable<Tarefa> {
    return this.http
      .get<TarefaApiResponse>(`${this.apiUrl}/${id}`)
      .pipe(map((tarefa) => this.normalizarTarefa(tarefa)));
  }

  createTarefa(tarefa: Tarefa): Observable<Tarefa> {
    return this.http
      .post<TarefaApiResponse>(this.apiUrl, this.paraPayload(tarefa))
      .pipe(map((novaTarefa) => this.normalizarTarefa(novaTarefa)));
  }

  updateTarefa(id: number, tarefa: Tarefa): Observable<Tarefa> {
    return this.http
      .put<TarefaApiResponse>(`${this.apiUrl}/${id}`, { id, ...this.paraPayload(tarefa) })
      .pipe(map((tarefaAtualizada) => this.normalizarTarefa(tarefaAtualizada)));
  }

  deleteTarefa(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }

  private normalizarTarefa(tarefa: TarefaApiResponse): Tarefa {
    return {
      id: tarefa.id,
      titulo: (tarefa.titulo ?? '').trim(),
      descricao: (tarefa.descricao ?? '').trim(),
      status: this.normalizarStatus(tarefa.status),
      responsavel: (tarefa.responsavel ?? '').trim(),
      dataVencimento: this.normalizarData(tarefa.dataVencimento),
      dataCriacao: this.normalizarData(tarefa.dataCriacao),
      anexos: Array.isArray(tarefa.anexos)
        ? tarefa.anexos.map((anexo) => anexo.trim()).filter(Boolean)
        : [],
    };
  }

  private paraPayload(tarefa: Tarefa) {
    return {
      titulo: tarefa.titulo.trim(),
      descricao: tarefa.descricao.trim(),
      status: tarefa.status,
      responsavel: tarefa.responsavel.trim(),
      dataVencimento: tarefa.dataVencimento || null,
      anexos: tarefa.anexos.map((anexo) => anexo.trim()).filter(Boolean),
    };
  }

  private normalizarData(data?: string | null): string {
    return data ? data.substring(0, 10) : '';
  }

  private normalizarStatus(status?: string): TarefaStatus {
    const valor = (status ?? '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .trim()
      .toLowerCase();

    if (valor === 'em andamento') {
      return 'Em Andamento';
    }

    if (valor === 'concluida') {
      return 'Concluida';
    }

    return 'Pendente';
  }
}
