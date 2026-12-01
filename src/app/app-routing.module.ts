import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { HomeComponent } from './pages/home/home.component';
import { SobreNosComponent } from './pages/sobre-nos/sobre-nos.component';
import { CatalogoComponent } from './pages/catalogo/catalogo.component';
import { CadastroItemComponent } from './pages/cadastro-item/cadastro-item.component';
import { CadastroMembroComponent } from './pages/cadastro-membro/cadastro-membro.component';
import { LoginComponent } from './pages/login/login.component';
import { DashboardComponent } from './pages/dashboard/dashboard.component';
import { adminGuard } from './guards/admin.guard';

const routes: Routes = [
  { path: '', redirectTo: 'home', pathMatch: 'full' },
  { path: 'home', component: HomeComponent },
  { path: 'sobre-nos', component: SobreNosComponent },
  { path: 'catalogo', component: CatalogoComponent },
  { path: 'gerenciar', component: CadastroItemComponent, canActivate: [adminGuard] },
  { path: 'gerenciar/:id', component: CadastroItemComponent, canActivate: [adminGuard] },
  { path: 'dashboard', component: DashboardComponent },
  { path: 'membros', component: CadastroMembroComponent },
  { path: 'login', component: LoginComponent },
  { path: '**', redirectTo: 'home' }
];

@NgModule({
  imports: [RouterModule.forRoot(routes)],
  exports: [RouterModule]
})
export class AppRoutingModule { }
