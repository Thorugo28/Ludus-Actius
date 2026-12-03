/**
 * Regra 7 do CLAUDE.md: no CSS de componente, nada de hex, px avulso ou fonte fora dos tokens.
 * Os arquivos globais em src/styles/ (tokens, tema, base) são a exceção, porque definem os tokens.
 */
export default {
  ignoreFiles: ['src/styles/**', 'dist/**', 'coverage/**'],
  rules: {
    'color-no-hex': [true, { message: 'Use um token de cor (var(--color-…)).' }],
    'color-named': ['never', { message: 'Use um token de cor (var(--color-…)).' }],
    'function-disallowed-list': [
      ['rgb', 'rgba', 'hsl', 'hsla', 'hwb', 'lab', 'lch', 'oklab', 'oklch'],
      { message: 'Use um token de cor (var(--color-…)).' },
    ],
    'unit-disallowed-list': [
      ['px'],
      { message: 'Use um token de espaço/tamanho (var(--space-…)) ou rem/em.' },
    ],
    'declaration-property-value-allowed-list': [
      {
        'font-family': ['/^var[(]--font-/', 'inherit'],
        font: ['/^var[(]--/', 'inherit'],
        'z-index': ['/^var[(]--z-/', '0', '1', 'auto'],
        'box-shadow': ['/var[(]--/', 'none'],
      },
      { message: 'Use os tokens de fonte, camada e sombra.' },
    ],
    'declaration-no-important': true,
    'selector-pseudo-element-disallowed-list': [
      ['ng-deep'],
      { message: 'Ajustes de Material vão em styles/material-overrides.scss.' },
    ],
  },
};
