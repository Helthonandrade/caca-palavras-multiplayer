# 🔎 Caça-Palavras Multiplayer

Jogo de caça-palavras (word search) em português, para jogar em tempo real com amigos pelo navegador. Gratuito, open source, sem necessidade de instalar nada além do Node.js para rodar o servidor.

## Como funciona

- Um jogador cria uma sala, escolhe categoria, tamanho da grade, quantidade de palavras e tempo de partida.
- A sala recebe um código de 5 caracteres para compartilhar com os amigos.
- Todos os jogadores veem a **mesma grade** e competem para encontrar as palavras primeiro, selecionando letras por arraste (mouse ou toque).
- Cada palavra encontrada é validada pelo servidor e marcada para todos em tempo real, com pontuação e placar ao vivo.
- Funciona em celular e computador.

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

## Estrutura do projeto

```
├── server.js       # Servidor Express + Socket.IO (lógica das salas e do jogo)
├── wordbank.js      # Bancos de palavras por categoria
├── gridgen.js       # Geração da grade de letras
└── public/
    ├── index.html   # Telas: início, lobby, jogo, resultado
    ├── style.css
    └── game.js      # Cliente: sockets, seleção de letras, timer, chat
```

## Personalizando

- **Novas categorias/palavras**: edite `wordbank.js`.
- **Regras de pontuação**: em `server.js`, na função que trata `submit_word` (por padrão, pontos = tamanho da palavra).
- **Aparência**: `public/style.css`.

## Licença

MIT — sinta-se livre para usar, modificar e distribuir.
