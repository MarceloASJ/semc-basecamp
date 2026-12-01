import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { MembroSemc, ViaCepResponse } from '../../models/membro-semc.model';
import { MembroService } from '../../services/membro.service';

@Component({
  selector: 'app-cadastro-membro',
  templateUrl: './cadastro-membro.component.html',
  styleUrls: ['./cadastro-membro.component.css']
})
export class CadastroMembroComponent implements OnInit {
  formMembro!: FormGroup;
  membros: MembroSemc[] = [];
  mensagemSucesso = '';
  mensagemErro = '';
  buscandoCep = false;

  membroEmEdicao: MembroSemc | null = null;
  membroParaExcluir: MembroSemc | null = null;
  excluindoMembro = false;

  constructor(
    private fb: FormBuilder,
    private membroService: MembroService
  ) {}

  get ehAdmin(): boolean {
    return this.membroService.ehAdmin();
  }

  ngOnInit(): void {
    this.formMembro = this.fb.group({
      nome: ['', [Validators.required, Validators.minLength(3)]],
      email: ['', [Validators.required, Validators.email]],
      senha: ['', [Validators.required, Validators.minLength(6)]],
      cep: ['', [Validators.required, Validators.pattern(/^\d{5}-?\d{3}$/)]],
      logradouro: ['', [Validators.required]],
      bairro: ['', [Validators.required]],
      cidade: ['', [Validators.required]],
      uf: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(2)]],
      ddd: ['', [Validators.required, Validators.pattern(/^\d{2}$/)]],
      telefone: ['', [Validators.required, Validators.minLength(8)]],
      nivelExperiencia: ['Intermediário', [Validators.required]],
      perfil: ['Membro', [Validators.required]]
    });

    this.carregarMembros();
  }

  carregarMembros(): void {
    this.membroService.listarTodos().subscribe({
      next: (lista: MembroSemc[]) => (this.membros = lista),
      error: () => (this.mensagemErro = 'Não foi possível carregar membros da API.')
    });
  }

  consultarCep(): void {
    const cepCtrl = this.formMembro.get('cep');
    if (!cepCtrl || cepCtrl.invalid) {
      cepCtrl?.markAsTouched();
      this.mensagemErro = 'Informe um CEP válido com 8 dígitos para consultar o ViaCEP.';
      return;
    }

    this.buscandoCep = true;
    this.mensagemErro = '';

    this.membroService.buscarCep(cepCtrl.value).subscribe({
      next: (res: ViaCepResponse) => {
        this.buscandoCep = false;
        if (res.erro) {
          this.mensagemErro = 'CEP não encontrado na base do ViaCEP.';
          return;
        }
        this.formMembro.patchValue({
          logradouro: res.logradouro || '',
          bairro: res.bairro || '',
          cidade: res.localidade || '',
          uf: res.uf || '',
          ddd: res.ddd || ''
        });
        this.mensagemSucesso = `Endereço e DDD (${res.ddd}) carregados via ViaCEP!`;
      },
      error: () => {
        this.buscandoCep = false;
        this.mensagemErro = 'Erro ao consultar a API ViaCEP.';
      }
    });
  }

  campoInvalido(campo: string): boolean {
    const ctrl = this.formMembro.get(campo);
    return !!(ctrl && ctrl.invalid && (ctrl.dirty || ctrl.touched));
  }

  iniciarEdicao(membro: MembroSemc): void {
    if (!this.ehAdmin) {
      return;
    }
    this.membroEmEdicao = membro;
    this.membroParaExcluir = null;
    this.mensagemErro = '';
    this.mensagemSucesso = '';

    this.formMembro.patchValue({
      nome: membro.nome,
      email: membro.email,
      senha: membro.senha,
      cep: membro.cep,
      logradouro: membro.logradouro,
      bairro: membro.bairro,
      cidade: membro.cidade,
      uf: membro.uf,
      ddd: membro.ddd,
      telefone: membro.telefone,
      nivelExperiencia: membro.nivelExperiencia,
      perfil: membro.perfil
    });

    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  cancelarEdicao(): void {
    this.membroEmEdicao = null;
    this.formMembro.reset({
      nivelExperiencia: 'Intermediário',
      perfil: 'Membro'
    });
  }

  salvarMembro(): void {
    if (this.formMembro.invalid) {
      this.formMembro.markAllAsTouched();
      return;
    }

    this.mensagemErro = '';
    this.mensagemSucesso = '';

    const dadosForm = {
      ...this.formMembro.value,
      perfil: this.ehAdmin ? this.formMembro.value.perfil : 'Membro'
    };

    if (this.membroEmEdicao && this.ehAdmin) {
      const membroAtualizado: MembroSemc = {
        ...this.membroEmEdicao,
        ...dadosForm
      };

      this.membroService.atualizar(membroAtualizado.id, membroAtualizado).subscribe({
        next: (salvo: MembroSemc) => {
          this.mensagemSucesso = `Membro "${salvo.nome}" atualizado com sucesso!`;
          this.membroEmEdicao = null;
          this.formMembro.reset({
            nivelExperiencia: 'Intermediário',
            perfil: 'Membro'
          });
          this.carregarMembros();
        },
        error: () => {
          this.mensagemErro = 'Erro ao atualizar o membro na Web API (json-server).';
        }
      });
      return;
    }

    this.membroService.cadastrar(dadosForm).subscribe({
      next: (novo: MembroSemc) => {
        this.mensagemSucesso = `Membro "${novo.nome}" cadastrado com sucesso!`;
        this.formMembro.reset({
          nivelExperiencia: 'Intermediário',
          perfil: 'Membro'
        });
        this.carregarMembros();
      },
      error: () => {
        this.mensagemErro = 'Erro ao salvar o membro na Web API (json-server).';
      }
    });
  }

  solicitarExclusao(membro: MembroSemc): void {
    if (!this.ehAdmin) {
      return;
    }
    this.membroParaExcluir = membro;
    this.mensagemErro = '';
    this.mensagemSucesso = '';
  }

  cancelarExclusao(): void {
    this.membroParaExcluir = null;
    this.excluindoMembro = false;
  }

  confirmarExclusao(): void {
    if (!this.membroParaExcluir || !this.ehAdmin) {
      return;
    }

    const alvo = this.membroParaExcluir;
    this.excluindoMembro = true;
    this.mensagemErro = '';

    this.membroService.excluir(alvo.id).subscribe({
      next: () => {
        if (this.membroEmEdicao?.id === alvo.id) {
          this.cancelarEdicao();
        }
        this.membroParaExcluir = null;
        this.excluindoMembro = false;
        this.mensagemSucesso = `Membro "${alvo.nome}" removido com sucesso.`;
        this.carregarMembros();
      },
      error: () => {
        this.excluindoMembro = false;
        this.mensagemErro = 'Erro ao remover membro.';
      }
    });
  }
}
