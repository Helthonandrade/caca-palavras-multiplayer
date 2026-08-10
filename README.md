# 🔎 Caça-Palavras Multiplayer

Jogo de caça-palavras (word search) em português, para jogar em tempo real com amigos pelo navegador. Gratuito, open source, sem necessidade de instalar nada além do Node.js para rodar o servidor.

## Como funciona

- **Sala pública**: entre e jogue com pessoas aleatórias, de forma anônima — sem configuração, a partida começa sozinha em ~15s. Um painel na home lista as salas públicas abertas em tempo real, com contagem de jogadores e botão de entrar (desabilitado quando a sala está cheia ou em andamento).
- Cada jogador recebe uma cor própria (de uma paleta de 10 tons), usada em transparência para marcar as palavras que ele encontrou na grade — assim várias pessoas marcando ao mesmo tempo continuam distinguíveis sem tapar as letras.
- **Sala privada**: escolha categoria (10 disponíveis), tamanho da grade (10×10 até 40×40), quantidade de palavras (8 a 32, limitada ao que cabe na grade) e tempo de partida; um código de 5 caracteres é gerado para convidar amigos.
- Todos os jogadores veem a **mesma grade** e competem para encontrar as palavras primeiro. No computador, seleciona-se por arraste do mouse; no celular, tocando na primeira e na última letra (para não brigar com o gesto de rolar a tela em grades grandes).
- Cada palavra encontrada é validada pelo servidor e marcada para todos em tempo real, com pontuação e placar ao vivo.
- Ao final: tela de resultado com o vencedor em destaque, ranking e o detalhamento de quem encontrou cada palavra.
- Efeitos sonoros simples (sintetizados, sem arquivos externos) com botão de mudo no cabeçalho.
- Funciona em celular e computador, incluindo grades grandes com rolagem dentro da própria grade.

## Rodando localmente

Pré-requisito: [Node.js](https://nodejs.org) 18+.

```bash
npm install
npm start
```

Acesse `http://localhost:3000`. Para jogar com outras pessoas na mesma rede, compartilhe seu IP local (ex: `http://192.168.0.10:3000`).

## Publicando gratuitamente na internet

Para jogar com amigos fora da sua rede, publique o servidor em alguma hospedagem gratuita, por exemplo:

### Render.com (recomendado)
1. Suba este repositório no GitHub.
2. Em [render.com](https://render.com), crie um **Web Service** novo apontando para o repositório.
3. Build command: `npm install` — Start command: `npm start`.
4. Pronto, você recebe uma URL pública gratuita.

### Railway.app / Fly.io / Glitch
Qualquer serviço que rode Node.js com WebSockets funciona. Basta configurar o comando de start (`npm start`) e a porta via variável de ambiente `PORT` (já suportado pelo `server.js`).

## SEO

O `public/index.html` já vem com `<title>`/`<meta description>` otimizados, Open Graph, `robots.txt` e `sitemap.xml`. Antes de publicar de verdade:

1. Troque todas as ocorrências de `https://SEU-DOMINIO-AQUI.com` (em `index.html`, `robots.txt` e `sitemap.xml`) pela URL final do site.
2. Cadastre o site no [Google Search Console](https://search.google.com/search-console) e envie o `sitemap.xml`.

## Anúncios (Google AdSense)

Já existem dois espaços reservados, prontos para receber anúncios: `#ad-slot-home` (na tela inicial) e `#ad-slot-result` (na tela de resultado), em `public/index.html`. Ambos começam com `display: none` em `public/style.css` — depois de aprovado no AdSense, cole o código do seu bloco de anúncio dentro da div e remova essa regra (ou ajuste o CSS).

Existe também uma página `public/privacidade.html`, exigida pelo AdSense, já linkada no rodapé.

## Estrutura do projeto

```
├── server.js       # Servidor Express + Socket.IO (salas públicas/privadas, jogo, accounting final)
├── wordbank.js      # Bancos de palavras por categoria (10 categorias, 32+ palavras cada)
├── gridgen.js       # Geração da grade de letras
└── public/
    ├── index.html   # Telas: início (pública/privada), lobby, jogo, resultado
    ├── style.css
    ├── sounds.js    # Efeitos sonoros sintetizados via Web Audio API
    └── game.js      # Cliente: sockets, seleção de letras (mouse/toque), timer, chat
```

## Personalizando

- **Novas categorias/palavras**: edite `wordbank.js`.
- **Regras de pontuação**: em `server.js`, na função que trata `submit_word` (por padrão, pontos = tamanho da palavra).
- **Aparência**: `public/style.css`.

## Licença

MIT — sinta-se livre para usar, modificar e distribuir.
