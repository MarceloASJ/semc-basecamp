import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable, map, tap } from 'rxjs';
import { MembroSemc, ViaCepResponse } from '../models/membro-semc.model';

@Injectable({
  providedIn: 'root'
})
export class MembroService {
  private readonly apiUrl = 'http://localhost:3000/membros';
  private readonly storageKey = 'semc_membro_logado';
  private membroLogadoSubject = new BehaviorSubject<MembroSemc | null>(this.carregarSessaoSalva());

  membroLogado$ = this.membroLogadoSubject.asObservable();

  constructor(private http: HttpClient) {}

  private carregarSessaoSalva(): MembroSemc | null {
    try {
      const salvo = localStorage.getItem(this.storageKey);
      return salvo ? (JSON.parse(salvo) as MembroSemc) : null;
    } catch {
      return null;
    }
  }

  private definirSessao(membro: MembroSemc | null): void {
    if (membro) {
      localStorage.setItem(this.storageKey, JSON.stringify(membro));
    } else {
      localStorage.removeItem(this.storageKey);
    }
    this.membroLogadoSubject.next(membro);
  }

  obterMembroLogado(): MembroSemc | null {
    return this.membroLogadoSubject.value;
  }

  ehAdmin(): boolean {
    return this.membroLogadoSubject.value?.perfil === 'Administrador';
  }

  listarTodos(): Observable<MembroSemc[]> {
    return this.http.get<MembroSemc[]>(this.apiUrl);
  }

  buscarCep(cep: string): Observable<ViaCepResponse> {
    const cepLimpo = (cep || '').replace(/\D/g, '');
    return this.http.get<ViaCepResponse>(`https://viacep.com.br/ws/${cepLimpo}/json/`);
  }

  cadastrar(membro: Omit<MembroSemc, 'id'>): Observable<MembroSemc> {
    return this.http.post<MembroSemc>(this.apiUrl, membro);
  }

  atualizar(id: number | string, membro: MembroSemc): Observable<MembroSemc> {
    return this.http.put<MembroSemc>(`${this.apiUrl}/${id}`, membro).pipe(
      tap((salvo: MembroSemc) => {
        const atual = this.membroLogadoSubject.value;
        if (atual && String(atual.id) === String(salvo.id)) {
          this.definirSessao(salvo);
        }
      })
    );
  }

  excluir(id: number | string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`).pipe(
      tap(() => {
        const atual = this.membroLogadoSubject.value;
        if (atual && String(atual.id) === String(id)) {
          this.definirSessao(null);
        }
      })
    );
  }

  login(email: string, senha: string): Observable<MembroSemc | null> {
    const emailNormalizado = (email || '').trim().toLowerCase();
    return this.http.get<MembroSemc[]>(this.apiUrl).pipe(
      map((membros: MembroSemc[]) => {
        const encontrado =
          membros.find(
            m => (m.email || '').trim().toLowerCase() === emailNormalizado && m.senha === senha
          ) || null;
        if (encontrado) {
          this.definirSessao(encontrado);
        }
        return encontrado;
      })
    );
  }

  autenticar(email: string, senha: string): Observable<MembroSemc | null> {
    return this.login(email, senha);
  }

  logout(): void {
    this.definirSessao(null);
  }
}
