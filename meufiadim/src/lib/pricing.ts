export interface CommissionTier {
  id: string;
  rangeLabel: string;
  rateLabel: string;
  ratePercent: number;
  note: string;
}

export const MONTHLY_FEE_CAP = 299;

export const COMMISSION_TIERS: CommissionTier[] = [
  {
    id: "gratis",
    rangeLabel: "Até R$ 1.000 / mês",
    rateLabel: "0%",
    ratePercent: 0,
    note: "Grátis para começar",
  },
  {
    id: "inicio",
    rangeLabel: "De R$ 1.001 a R$ 3.000",
    rateLabel: "5%",
    ratePercent: 5,
    note: "Para lojas em crescimento",
  },
  {
    id: "expansao",
    rangeLabel: "De R$ 3.001 a R$ 7.000",
    rateLabel: "3,5%",
    ratePercent: 3.5,
    note: "Taxa reduzida automática",
  },
  {
    id: "escala",
    rangeLabel: "Acima de R$ 7.000",
    rateLabel: "2%",
    ratePercent: 2,
    note: `Teto máximo de R$ ${MONTHLY_FEE_CAP}/mês`,
  },
];

export interface ProgressiveCommissionResult {
  ratePercent: number;
  rateLabel: string;
  feeAmount: number;
  hitCap: boolean;
  tierLabel: string;
}

/**
 * Calcula a taxa progressiva mensal (Opção 1) com teto máximo.
 * Quanto mais o lojista vende, menor a porcentagem efetiva.
 */
export function calculateProgressiveCommission(
  monthlySales: number
): ProgressiveCommissionResult {
  const safeSales = Math.max(0, Number(monthlySales) || 0);

  if (safeSales <= 1000) {
    return {
      ratePercent: 0,
      rateLabel: "0%",
      feeAmount: 0,
      hitCap: false,
      tierLabel: "Faixa Grátis (até R$ 1.000)",
    };
  }

  let ratePercent = 2;
  let rateLabel = "2%";
  let tierLabel = "Faixa Escala (acima de R$ 7.000)";

  if (safeSales <= 3000) {
    ratePercent = 5;
    rateLabel = "5%";
    tierLabel = "Faixa Início (R$ 1.001 a R$ 3.000)";
  } else if (safeSales <= 7000) {
    ratePercent = 3.5;
    rateLabel = "3,5%";
    tierLabel = "Faixa Expansão (R$ 3.001 a R$ 7.000)";
  }

  const rawFee = Math.round((safeSales * ratePercent) / 100);
  const hitCap = rawFee >= MONTHLY_FEE_CAP;
  const feeAmount = hitCap ? MONTHLY_FEE_CAP : rawFee;

  return {
    ratePercent,
    rateLabel,
    feeAmount,
    hitCap,
    tierLabel,
  };
}
