import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

interface UsuarioDemo {
  nome: string;
  email: string;
  senha: string;
  cargo: string;
  iniciais: string;
}

export interface UsuarioSessao {
  nome: string;
  email: string;
  cargo: string;
  iniciais: string;
}

export interface ResultadoLogin {
  sucesso: boolean;
  mensagem?: string;
}

const USUARIOS_DEMO: UsuarioDemo[] = [
  {
    nome: 'Francisco Tiago',
    email: 'francisco.tiago@taskfy.local',
    senha: 'Taskfy123',
    cargo: 'Gestor de produto',
    iniciais: 'FT',
  },
  {
    nome: 'Time Operacoes',
    email: 'operacoes@taskfy.local',
    senha: 'Kanban456',
    cargo: 'Squad operacional',
    iniciais: 'OP',
  },
];

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private readonly storageKey = 'taskfy.session';
  private readonly usuarioAtualSubject = new BehaviorSubject<UsuarioSessao | null>(this.restaurarSessao());

  readonly usuarioAtual$ = this.usuarioAtualSubject.asObservable();
  readonly usuariosDisponiveis = USUARIOS_DEMO.map((usuario) => ({
    nome: usuario.nome,
    email: usuario.email,
    senha: usuario.senha,
    cargo: usuario.cargo,
  }));

  get usuarioAtual(): UsuarioSessao | null {
    return this.usuarioAtualSubject.value;
  }

  get estaAutenticado(): boolean {
    return this.usuarioAtualSubject.value !== null;
  }

  login(email: string, senha: string, lembrar: boolean): ResultadoLogin {
    const emailNormalizado = email.trim().toLowerCase();
    const senhaNormalizada = senha.trim();

    const usuario = USUARIOS_DEMO.find(
      (item) => item.email.toLowerCase() === emailNormalizado && item.senha === senhaNormalizada,
    );

    if (!usuario) {
      return {
        sucesso: false,
        mensagem: 'Credenciais invalidas. Use um dos acessos sugeridos ao lado.',
      };
    }

    const sessao: UsuarioSessao = {
      nome: usuario.nome,
      email: usuario.email,
      cargo: usuario.cargo,
      iniciais: usuario.iniciais,
    };

    this.persistirSessao(sessao, lembrar);
    this.usuarioAtualSubject.next(sessao);

    return { sucesso: true };
  }

  logout(): void {
    if (!this.storageDisponivel()) {
      this.usuarioAtualSubject.next(null);
      return;
    }

    window.localStorage.removeItem(this.storageKey);
    window.sessionStorage.removeItem(this.storageKey);
    this.usuarioAtualSubject.next(null);
  }

  private restaurarSessao(): UsuarioSessao | null {
    if (!this.storageDisponivel()) {
      return null;
    }

    const sessaoPersistida =
      window.localStorage.getItem(this.storageKey) ?? window.sessionStorage.getItem(this.storageKey);

    if (!sessaoPersistida) {
      return null;
    }

    try {
      return JSON.parse(sessaoPersistida) as UsuarioSessao;
    } catch {
      window.localStorage.removeItem(this.storageKey);
      window.sessionStorage.removeItem(this.storageKey);
      return null;
    }
  }

  private persistirSessao(sessao: UsuarioSessao, lembrar: boolean): void {
    if (!this.storageDisponivel()) {
      return;
    }

    window.localStorage.removeItem(this.storageKey);
    window.sessionStorage.removeItem(this.storageKey);

    const conteudo = JSON.stringify(sessao);

    if (lembrar) {
      window.localStorage.setItem(this.storageKey, conteudo);
      return;
    }

    window.sessionStorage.setItem(this.storageKey, conteudo);
  }

  private storageDisponivel(): boolean {
    return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
  }
}
