// Bancos de palavras por categoria (sem acentos/espaços, formato de grade tradicional)
const WORD_BANKS = {
  animais: [
    'CACHORRO', 'GATO', 'ELEFANTE', 'GIRAFA', 'LEAO', 'TIGRE', 'MACACO',
    'CAVALO', 'COELHO', 'RAPOSA', 'URSO', 'ZEBRA', 'JACARE', 'TARTARUGA',
    'BORBOLETA', 'GOLFINHO', 'TUBARAO', 'PINGUIM', 'CORUJA', 'ARARA'
  ],
  frutas: [
    'BANANA', 'MACA', 'UVA', 'MANGA', 'ABACAXI', 'MORANGO', 'LARANJA',
    'LIMAO', 'MELANCIA', 'MAMAO', 'GOIABA', 'PERA', 'CEREJA', 'KIWI',
    'ABACATE', 'CAJU', 'JABUTICABA', 'MARACUJA', 'PESSEGO', 'AMEIXA'
  ],
  paises: [
    'BRASIL', 'PORTUGAL', 'FRANCA', 'ESPANHA', 'ITALIA', 'ALEMANHA',
    'JAPAO', 'CANADA', 'EGITO', 'ARGENTINA', 'CHILE', 'MEXICO', 'CHINA',
    'INDIA', 'RUSSIA', 'GRECIA', 'CUBA', 'PERU', 'ANGOLA', 'HOLANDA'
  ],
  cores: [
    'AZUL', 'VERDE', 'AMARELO', 'VERMELHO', 'ROXO', 'LARANJA', 'ROSA',
    'PRETO', 'BRANCO', 'CINZA', 'MARROM', 'DOURADO', 'PRATA', 'BEGE',
    'TURQUESA', 'VIOLETA', 'BORDO', 'SALMAO'
  ],
  profissoes: [
    'MEDICO', 'PROFESSOR', 'ENGENHEIRO', 'ADVOGADO', 'DENTISTA', 'PILOTO',
    'BOMBEIRO', 'POLICIAL', 'COZINHEIRO', 'MUSICO', 'ATOR', 'PINTOR',
    'ESCRITOR', 'JORNALISTA', 'VETERINARIO', 'ENFERMEIRO', 'MARCENEIRO'
  ],
  esportes: [
    'FUTEBOL', 'VOLEIBOL', 'BASQUETE', 'NATACAO', 'TENIS', 'ATLETISMO',
    'CICLISMO', 'SURFE', 'JUDO', 'BOXE', 'GINASTICA', 'HANDEBOL',
    'CAPOEIRA', 'REMO', 'GOLFE', 'SKATE', 'XADREZ'
  ],
  musica: [
    'VIOLAO', 'GUITARRA', 'BATERIA', 'PIANO', 'FLAUTA', 'BAIXO', 'SAXOFONE',
    'TROMPETE', 'VIOLINO', 'SAMBA', 'FORRO', 'PAGODE', 'SERTANEJO',
    'FUNK', 'REGGAE', 'JAZZ', 'MELODIA', 'RITMO', 'CANTOR', 'PALCO'
  ]
};

const CATEGORY_LABELS = {
  animais: 'Animais',
  frutas: 'Frutas',
  paises: 'Países',
  cores: 'Cores',
  profissoes: 'Profissões',
  esportes: 'Esportes',
  musica: 'Música'
};

function pickWords(category, count) {
  const bank = WORD_BANKS[category] || WORD_BANKS.animais;
  const shuffled = [...bank].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, Math.min(count, shuffled.length));
}

module.exports = { WORD_BANKS, CATEGORY_LABELS, pickWords };
