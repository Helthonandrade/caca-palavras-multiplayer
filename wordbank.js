// Bancos de palavras por categoria (sem acentos/espaços, formato de grade tradicional)
const WORD_BANKS = {
  animais: [
    'CACHORRO', 'GATO', 'ELEFANTE', 'GIRAFA', 'LEAO', 'TIGRE', 'MACACO',
    'CAVALO', 'COELHO', 'RAPOSA', 'URSO', 'ZEBRA', 'JACARE', 'TARTARUGA',
    'BORBOLETA', 'GOLFINHO', 'TUBARAO', 'PINGUIM', 'CORUJA', 'ARARA',
    'CANGURU', 'PANDA', 'LOBO', 'ONCA', 'JACARE', 'HIPOPOTAMO', 'RINOCERONTE',
    'CROCODILO', 'FLAMINGO', 'PAPAGAIO', 'MORCEGO', 'ESQUILO', 'CAMELO',
    'AVESTRUZ', 'GORILA'
  ],
  frutas: [
    'BANANA', 'MACA', 'UVA', 'MANGA', 'ABACAXI', 'MORANGO', 'LARANJA',
    'LIMAO', 'MELANCIA', 'MAMAO', 'GOIABA', 'PERA', 'CEREJA', 'KIWI',
    'ABACATE', 'CAJU', 'JABUTICABA', 'MARACUJA', 'PESSEGO', 'AMEIXA',
    'FRAMBOESA', 'AMORA', 'COCO', 'MELAO', 'TANGERINA', 'ROMA', 'FIGO',
    'CARAMBOLA', 'JACA', 'PINHA', 'GRAVIOLA', 'ACEROLA', 'CAQUI',
    'NECTARINA', 'PITANGA'
  ],
  paises: [
    'BRASIL', 'PORTUGAL', 'FRANCA', 'ESPANHA', 'ITALIA', 'ALEMANHA',
    'JAPAO', 'CANADA', 'EGITO', 'ARGENTINA', 'CHILE', 'MEXICO', 'CHINA',
    'INDIA', 'RUSSIA', 'GRECIA', 'CUBA', 'PERU', 'ANGOLA', 'HOLANDA',
    'SUECIA', 'NORUEGA', 'POLONIA', 'TURQUIA', 'MARROCOS', 'NIGERIA',
    'QUENIA', 'AUSTRALIA', 'COLOMBIA', 'URUGUAI', 'PARAGUAI', 'BOLIVIA',
    'EQUADOR', 'VENEZUELA', 'PANAMA', 'TAILANDIA'
  ],
  cores: [
    'AZUL', 'VERDE', 'AMARELO', 'VERMELHO', 'ROXO', 'LARANJA', 'ROSA',
    'PRETO', 'BRANCO', 'CINZA', 'MARROM', 'DOURADO', 'PRATA', 'BEGE',
    'TURQUESA', 'VIOLETA', 'BORDO', 'SALMAO', 'LILAS', 'VINHO', 'CREME',
    'CARAMELO', 'OLIVA', 'CORAL', 'CIANO', 'MAGENTA', 'AMBAR', 'JADE',
    'COBRE', 'BRONZE', 'PEROLA', 'MARFIM', 'ESMERALDA', 'RUBI', 'GRAFITE'
  ],
  profissoes: [
    'MEDICO', 'PROFESSOR', 'ENGENHEIRO', 'ADVOGADO', 'DENTISTA', 'PILOTO',
    'BOMBEIRO', 'POLICIAL', 'COZINHEIRO', 'MUSICO', 'ATOR', 'PINTOR',
    'ESCRITOR', 'JORNALISTA', 'VETERINARIO', 'ENFERMEIRO', 'MARCENEIRO',
    'ELETRICISTA', 'ENCANADOR', 'ARQUITETO', 'CONTADOR', 'FARMACEUTICO',
    'PSICOLOGO', 'NUTRICIONISTA', 'PROGRAMADOR', 'DESIGNER', 'FOTOGRAFO',
    'TRADUTOR', 'GARCOM', 'MOTORISTA', 'CABELEIREIRO', 'ALFAIATE',
    'PADEIRO', 'ACOUGUEIRO', 'AGRICULTOR'
  ],
  esportes: [
    'FUTEBOL', 'VOLEIBOL', 'BASQUETE', 'NATACAO', 'TENIS', 'ATLETISMO',
    'CICLISMO', 'SURFE', 'JUDO', 'BOXE', 'GINASTICA', 'HANDEBOL',
    'CAPOEIRA', 'REMO', 'GOLFE', 'SKATE', 'XADREZ', 'RUGBY', 'FUTSAL',
    'BADMINTON', 'ESGRIMA', 'HIPISMO', 'TRIATLO', 'MARATONA', 'CANOAGEM',
    'ESCALADA', 'PATINACAO', 'TAEKWONDO', 'KARATE', 'SQUASH', 'POLO',
    'MOTOCROSS', 'VELA', 'ARCO'
  ],
  musica: [
    'VIOLAO', 'GUITARRA', 'BATERIA', 'PIANO', 'FLAUTA', 'BAIXO', 'SAXOFONE',
    'TROMPETE', 'VIOLINO', 'SAMBA', 'FORRO', 'PAGODE', 'SERTANEJO',
    'FUNK', 'REGGAE', 'JAZZ', 'MELODIA', 'RITMO', 'CANTOR', 'PALCO',
    'ORQUESTRA', 'BANDA', 'MICROFONE', 'ACORDE', 'HARMONIA', 'BLUES',
    'ROCK', 'OPERA', 'CORAL', 'UKULELE', 'HARPA', 'GAITA', 'PANDEIRO',
    'TAMBOR', 'BANDOLIM'
  ],
  natureza: [
    'MONTANHA', 'FLORESTA', 'CACHOEIRA', 'DESERTO', 'OCEANO', 'RIO',
    'LAGO', 'VULCAO', 'CAVERNA', 'PRAIA', 'ILHA', 'VALE', 'PLANICIE',
    'GELEIRA', 'SAVANA', 'PANTANO', 'RECIFE', 'DUNA', 'PENHASCO',
    'NASCENTE', 'RIACHO', 'COLINA', 'PLANALTO', 'LITORAL', 'MANGUE',
    'GRUTA', 'ATOL', 'TUNDRA', 'ESTEPE', 'CHUVA', 'TEMPESTADE',
    'NEVASCA', 'FURACAO', 'TERREMOTO'
  ],
  tecnologia: [
    'COMPUTADOR', 'INTERNET', 'CELULAR', 'SOFTWARE', 'APLICATIVO',
    'TECLADO', 'MONITOR', 'IMPRESSORA', 'ROBOTICA', 'ALGORITMO',
    'PROGRAMACAO', 'SERVIDOR', 'SATELITE', 'BATERIA', 'BLUETOOTH',
    'DRONE', 'HOLOGRAMA', 'CRIPTOGRAFIA', 'REDE', 'SENSOR',
    'PROCESSADOR', 'MEMORIA', 'STREAMING', 'DOWNLOAD', 'UPLOAD', 'WIFI',
    'CHIP', 'CIRCUITO', 'HARDWARE', 'FIRMWARE', 'GIGABYTE', 'PIXEL',
    'MOUSE', 'CABO'
  ],
  comidas: [
    'FEIJOADA', 'PIZZA', 'HAMBURGUER', 'LASANHA', 'CHURRASCO', 'SUSHI',
    'TACO', 'PAELLA', 'RISOTO', 'QUEIJO', 'PRESUNTO', 'SALADA', 'SOPA',
    'MACARRAO', 'ARROZ', 'FEIJAO', 'FAROFA', 'COXINHA', 'PASTEL',
    'BRIGADEIRO', 'PUDIM', 'TORTA', 'BOLO', 'SORVETE', 'CHOCOLATE',
    'CANJICA', 'TAPIOCA', 'OMELETE', 'PANQUECA', 'CROISSANT', 'WAFFLE',
    'BISCOITO', 'PIPOCA', 'CHURROS'
  ]
};

const CATEGORY_LABELS = {
  animais: 'Animais',
  frutas: 'Frutas',
  paises: 'Países',
  cores: 'Cores',
  profissoes: 'Profissões',
  esportes: 'Esportes',
  musica: 'Música',
  natureza: 'Natureza',
  tecnologia: 'Tecnologia',
  comidas: 'Comidas'
};

const CATEGORY_KEYS = Object.keys(WORD_BANKS);

function pickWords(category, count, maxLength) {
  const bank = WORD_BANKS[category] || WORD_BANKS.animais;
  const unique = [...new Set(bank)];
  const pool = maxLength ? unique.filter(w => w.length <= maxLength) : unique;
  const source = pool.length >= count ? pool : unique;
  const shuffled = [...source].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, Math.min(count, shuffled.length));
}

function randomCategory() {
  return CATEGORY_KEYS[Math.floor(Math.random() * CATEGORY_KEYS.length)];
}

module.exports = { WORD_BANKS, CATEGORY_LABELS, CATEGORY_KEYS, pickWords, randomCategory };
