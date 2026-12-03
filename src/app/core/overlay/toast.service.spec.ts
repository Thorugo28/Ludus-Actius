import { TestBed } from '@angular/core/testing';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ToastService } from './toast.service';

describe('ToastService', () => {
  const open = vi.fn();

  beforeEach(() => {
    open.mockReset();
    TestBed.configureTestingModule({ providers: [{ provide: MatSnackBar, useValue: { open } }] });
  });

  it('mostra sucesso sem ação e com aviso educado', () => {
    TestBed.inject(ToastService).sucesso('Feedback enviado');
    expect(open).toHaveBeenCalledWith('Feedback enviado', undefined, {
      duration: 3000,
      panelClass: 'la-toast-sucesso',
      politeness: 'polite',
    });
  });

  it('mostra erro com botão Fechar e aviso assertivo', () => {
    TestBed.inject(ToastService).erro('Falhou');
    expect(open).toHaveBeenCalledWith(
      'Falhou',
      'Fechar',
      expect.objectContaining({ politeness: 'assertive', duration: 6000 }),
    );
  });

  it('mostra informação', () => {
    TestBed.inject(ToastService).info('Oi');
    expect(open).toHaveBeenCalledWith('Oi', undefined, expect.objectContaining({ duration: 4000 }));
  });
});
