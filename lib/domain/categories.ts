/**
 * Groups the 130 global Pluggy categories into 16 visual groups (icon + color).
 * Icons are lucide-react names resolved in components/category-icon.tsx.
 */

export type CategoryGroupId =
  | "income"
  | "loans"
  | "investments"
  | "transfers"
  | "card_payment"
  | "services"
  | "education"
  | "health"
  | "leisure"
  | "shopping"
  | "digital"
  | "food"
  | "travel"
  | "taxes"
  | "home"
  | "transport"
  | "insurance"
  | "other";

export interface CategoryGroup {
  id: CategoryGroupId;
  label: string;
  icon: string;
  color: string;
}

export const CATEGORY_GROUPS: Record<CategoryGroupId, CategoryGroup> = {
  income: { id: "income", label: "Renda", icon: "Wallet", color: "#16a34a" },
  loans: { id: "loans", label: "Empréstimos e juros", icon: "Landmark", color: "#dc2626" },
  investments: { id: "investments", label: "Investimentos", icon: "TrendingUp", color: "#0d9488" },
  transfers: { id: "transfers", label: "Transferências", icon: "ArrowLeftRight", color: "#64748b" },
  card_payment: { id: "card_payment", label: "Pagamento de fatura", icon: "CreditCard", color: "#475569" },
  services: { id: "services", label: "Serviços", icon: "Wifi", color: "#0284c7" },
  education: { id: "education", label: "Educação", icon: "GraduationCap", color: "#2563eb" },
  health: { id: "health", label: "Saúde e bem-estar", icon: "HeartPulse", color: "#e11d48" },
  leisure: { id: "leisure", label: "Lazer", icon: "Ticket", color: "#9333ea" },
  shopping: { id: "shopping", label: "Compras", icon: "ShoppingBag", color: "#ea580c" },
  digital: { id: "digital", label: "Assinaturas e digital", icon: "MonitorPlay", color: "#7c3aed" },
  food: { id: "food", label: "Alimentação", icon: "UtensilsCrossed", color: "#f59e0b" },
  travel: { id: "travel", label: "Viagens", icon: "Plane", color: "#06b6d4" },
  taxes: { id: "taxes", label: "Impostos e taxas", icon: "Receipt", color: "#b91c1c" },
  home: { id: "home", label: "Moradia", icon: "Home", color: "#a16207" },
  transport: { id: "transport", label: "Transporte", icon: "Car", color: "#0891b2" },
  insurance: { id: "insurance", label: "Seguros", icon: "ShieldCheck", color: "#4f46e5" },
  other: { id: "other", label: "Outros", icon: "CircleDashed", color: "#94a3b8" },
};

const RANGES: Array<[number, number, CategoryGroupId]> = [
  [1, 6, "income"],
  [7, 14, "loans"],
  [15, 21, "investments"],
  [22, 22, "income"],
  [23, 41, "transfers"],
  [42, 42, "card_payment"],
  [43, 45, "taxes"],
  [46, 50, "services"],
  [51, 55, "education"],
  [56, 59, "health"],
  [60, 63, "leisure"],
  [64, 72, "shopping"],
  [73, 73, "income"],
  [74, 77, "digital"],
  [78, 81, "food"],
  [82, 86, "travel"],
  [87, 87, "other"],
  [88, 90, "leisure"],
  [91, 98, "taxes"],
  [99, 106, "home"],
  [107, 111, "health"],
  [112, 123, "transport"],
  [124, 128, "insurance"],
  [129, 129, "leisure"],
  [130, 130, "other"],
];

/** Pluggy catalog names (pt-BR) — embedded so the UI never needs a round-trip. */
export const CATEGORY_NAMES: Record<number, string> = {
  1: "Renda", 2: "Salário", 3: "Aposentadoria", 4: "Empreendedorismo", 5: "Auxílio do governo", 6: "Renda não-recorrente",
  7: "Empréstimos e financiamento", 8: "Atraso e cheque especial", 9: "Juros cobrados", 10: "Financiamento", 11: "Financiamento imobiliário",
  12: "Financiamento de veículos", 13: "Empréstimo estudantil", 14: "Empréstimos", 15: "Investimentos", 16: "Investimento automático",
  17: "Renda fixa", 18: "Fundos multimercado", 19: "Renda variável", 20: "Ajuste de margem", 21: "Dividendos e juros", 22: "Pensão",
  23: "Transferência mesma titularidade", 24: "Transf. mesma titularidade - Dinheiro", 25: "Transf. mesma titularidade - PIX",
  26: "Transf. mesma titularidade - TED", 27: "Transferências", 28: "Transferência - Boleto", 29: "Transferência - Dinheiro",
  30: "Transferência - Cheque", 31: "Transferência - DOC", 32: "Transferência - Câmbio", 33: "Transferência - Mesma instituição",
  34: "Transferência - PIX", 35: "Transferência - TED", 36: "Transferências para terceiros", 37: "Terceiros - Boleto",
  38: "Terceiros - Débito", 39: "Terceiros - DOC", 40: "Terceiros - PIX", 41: "Terceiros - TED", 42: "Pagamento de cartão",
  43: "Obrigações legais", 44: "Saldo bloqueado", 45: "Pensão alimentícia", 46: "Serviços", 47: "Telecomunicação", 48: "Internet",
  49: "Celular", 50: "TV", 51: "Educação", 52: "Cursos online", 53: "Universidade", 54: "Escola", 55: "Creche", 56: "Saúde e bem-estar",
  57: "Academia e lazer", 58: "Esportes", 59: "Bem-estar", 60: "Bilhetes", 61: "Estádios e arenas", 62: "Museus e turismo",
  63: "Cinema, teatro e shows", 64: "Compras", 65: "Compras online", 66: "Eletrônicos", 67: "Pet shop e veterinário", 68: "Vestuário",
  69: "Artigos infantis", 70: "Livraria", 71: "Artigos esportivos", 72: "Papelaria", 73: "Cashback", 74: "Serviços digitais",
  75: "Jogos e videogames", 76: "Streaming de vídeo", 77: "Streaming de música", 78: "Supermercado", 79: "Alimentos e bebidas",
  80: "Restaurantes e bares", 81: "Delivery de comida", 82: "Viagens", 83: "Aeroportos e cias. aéreas", 84: "Hospedagem",
  85: "Programas de milhagem", 86: "Passagem de ônibus", 87: "Doações", 88: "Apostas", 89: "Loteria", 90: "Apostas online",
  91: "Impostos", 92: "Imposto de renda", 93: "Imposto sobre investimentos", 94: "IOF e impostos financeiros", 95: "Taxas bancárias",
  96: "Taxas de conta corrente", 97: "Taxas de transferência e saque", 98: "Taxas de cartão", 99: "Moradia", 100: "Aluguel",
  101: "Utilidades públicas", 102: "Água", 103: "Eletricidade", 104: "Gás", 105: "Utensílios para casa", 106: "Impostos sobre moradia",
  107: "Saúde", 108: "Dentista", 109: "Farmácia", 110: "Ótica", 111: "Hospitais e laboratórios", 112: "Transporte",
  113: "Táxi e apps", 114: "Transporte público", 115: "Aluguel de veículos", 116: "Aluguel de bicicletas", 117: "Serviços automotivos",
  118: "Postos de gasolina", 119: "Estacionamentos", 120: "Pedágios", 121: "Taxas de veículos", 122: "Manutenção de veículos",
  123: "Multas de trânsito", 124: "Seguros", 125: "Seguro de vida", 126: "Seguro residencial", 127: "Seguro saúde",
  128: "Seguro de veículos", 129: "Lazer", 130: "Outros",
};

export function categoryGroupOf(categoryId: number | null | undefined): CategoryGroup {
  if (categoryId == null) return CATEGORY_GROUPS.other;
  for (const [a, b, g] of RANGES) if (categoryId >= a && categoryId <= b) return CATEGORY_GROUPS[g];
  return CATEGORY_GROUPS.other;
}

export function categoryName(categoryId: number | null | undefined): string {
  if (categoryId == null) return "Sem categoria";
  return CATEGORY_NAMES[categoryId] ?? `Categoria ${categoryId}`;
}
