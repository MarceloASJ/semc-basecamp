import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { MembroService } from '../services/membro.service';

export const adminGuard: CanActivateFn = () => {
  const membroService = inject(MembroService);
  const router = inject(Router);

  if (membroService.ehAdmin()) {
    return true;
  }

  if (!membroService.obterMembroLogado()) {
    return router.createUrlTree(['/login']);
  }

  return router.createUrlTree(['/catalogo']);
};
