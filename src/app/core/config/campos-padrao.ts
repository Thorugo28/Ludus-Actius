import { Provider } from '@angular/core';
import { MAT_FORM_FIELD_DEFAULT_OPTIONS } from '@angular/material/form-field';

/**
 * Padrão dos `mat-form-field` (outline, mensagens sem reservar espaço).
 * Entra nos `providers` de quem usa campos do Material, e não no app.config: importar o
 * token lá puxava o módulo inteiro do form-field (e o @angular/forms) para o bundle inicial.
 */
export const CAMPOS_PADRAO: Provider = {
  provide: MAT_FORM_FIELD_DEFAULT_OPTIONS,
  useValue: { appearance: 'outline', subscriptSizing: 'dynamic' },
};
