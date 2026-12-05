# Identidade visual — Ludus Actius

Levantamento feito em 02/12/2026 a partir das 9 imagens em `C:\Projetos\Ludus Actius\Imagens` e do logo embutido na planilha v2. As cores foram medidas nas imagens (JPEG do WhatsApp), então são aproximadas até chegar o arquivo vetorial oficial.

## Elementos

- **Símbolo:** capacete espartano/gladiador, dividido em duas metades (claro e escuro), com a "crista" em vermelho apontando para cima. Existe também a versão só do capacete, em preto chapado.
- **Logotipo:** "LUDUS ACTIUS" em serifada romana em caixa alta, com "MMXIV" (fundação em 2014) em vermelho, entre duas setas finas vermelhas.
- **Versões vistas:** fundo claro (capacete cinza/branco ou cinza/preto, texto cinza ou preto) e fundo escuro (texto claro com brilho metálico).
- **Peças:** banner escuro com o capacete grande ao fundo e faixas diagonais vermelhas; apresentação de 3 páginas ("Consultoria online de treinamento desportivo", "Conheça-nos", "Faça parte do Ludus!").

## Paleta (aproximada)

| Papel | Hex | Onde aparece |
| --- | --- | --- |
| Vermelho da marca | `#B32129` (medido entre `#AF2028` e `#BB2527`) | Crista do capacete, MMXIV, setas, faixas diagonais, títulos de destaque |
| Fundo escuro | `#1E1E20` a `#2E2E30` | Banner e páginas de apresentação |
| Cinza escuro | `#464646` | Metade escura do capacete |
| Cinza médio | `#656665` | Metade do capacete, texto do logo em fundo claro |
| Cinza claro | `#D9D9D9` | Metade clara do capacete |
| Branco | `#FFFFFF` | Texto sobre fundo escuro, fundo claro |

Tokens sugeridos para o front (Angular / CSS):

```css
:root {
  --la-red: #B32129;
  --la-bg-dark: #1E1E20;
  --la-surface-dark: #2E2E30;
  --la-gray-700: #464646;
  --la-gray-500: #656665;
  --la-gray-200: #D9D9D9;
  --la-white: #FFFFFF;
}
```

> **Atualização 03/12/2026.** Estes valores foram o ponto de partida. O portal agora é todo escuro e os tokens em uso estão em `src/styles/tokens.css` e em `docs/front/03-design-system.md` §2 (vermelho `#C62828` para preenchimento, `#F36B6F` para texto no escuro, fundo `#161618`). O símbolo foi redesenhado em vetor (`public/marca/`, origem em `C:\Projetos\Ludus Actius\Imagens\logo-vetor`) e aprovado pelo Miguel.

## Tipografia (estimada pelas imagens)

- **Títulos e logotipo:** serifada romana em versalete, no estilo Trajan. Alternativa gratuita no Google Fonts: **Cinzel**.
- **Texto corrido (apresentação):** serifada clássica, no estilo Garamond. Alternativa gratuita: **EB Garamond**.

## O que ainda falta pedir

- Logo em vetor (SVG, AI ou PDF), nas versões clara, escura e só o símbolo.
- Códigos de cor oficiais (se existir um manual da marca).
- Nome exato das fontes usadas no logo e na apresentação.

## Observação

A página "Conheça-nos" apresenta Guilherme Görtz como treinador e Miguel Pita como auxiliar. Esse texto pode ser aproveitado no site público mais tarde.
