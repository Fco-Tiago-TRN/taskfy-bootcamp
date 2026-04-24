import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { environment } from '../environments/environment';
import { TarefaListaComponent } from './components/tarefa-lista/tarefa-lista.component';
import { AuthService, UsuarioSessao } from './services/auth.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, FormsModule, TarefaListaComponent],
  templateUrl: './app.component.html',
  styleUrl: './app.component.css',
})
export class AppComponent {
  readonly swaggerUrl = environment.swaggerUrl;
  readonly anoAtual = new Date().getFullYear();

  credenciais = {
    email: '',
    senha: '',
    lembrar: true,
  };

  erroLogin = '';
  mostrarSenha = false;

  constructor(private readonly authService: AuthService) {
    this.credenciais = {
      ...this.credenciais,
      email: this.acessosDemo[0]?.email ?? '',
      senha: this.acessosDemo[0]?.senha ?? '',
    };
  }

  get acessosDemo(): ReadonlyArray<{ nome: string; email: string; senha: string; cargo: string }> {
    return this.authService.usuariosDisponiveis;
  }

  get autenticado(): boolean {
    return this.authService.estaAutenticado;
  }

  get usuarioAtual(): UsuarioSessao | null {
    return this.authService.usuarioAtual;
  }

  entrar(): void {
    this.erroLogin = '';

    const resultado = this.authService.login(
      this.credenciais.email,
      this.credenciais.senha,
      this.credenciais.lembrar,
    );

    if (!resultado.sucesso) {
      this.erroLogin = resultado.mensagem ?? 'Nao foi possivel entrar.';
    }
  }

  sair(): void {
    this.authService.logout();
  }

  usarAcessoDemo(email: string, senha: string): void {
    this.credenciais = {
      ...this.credenciais,
      email,
      senha,
    };
    this.erroLogin = '';
  }
}
