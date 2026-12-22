export interface EditorialPalette {
  id: string;
  name: string;
  // Hero background (rich luxury tint, adapts smoothly to dark mode)
  heroBgLight: string;
  heroBgDark: string;
  heroGlow: string;
  // Card editorial background
  cardBgLight: string;
  cardBgDark: string;
  // Subtle watermark color
  watermarkColor: string;
  // High-contrast electric CTA button
  ctaBg: string;
  ctaText: string;
  // Accent hue for footer letters & highlights
  vibrant: string;
}

export const EDITORIAL_PALETTES: EditorialPalette[] = [
  {
    id: "berry",
    name: "Berry",
    heroBgLight: "linear-gradient(135deg, #BE4D6E 0%, #8C2D4F 58%, #631B38 100%)",
    heroBgDark: "linear-gradient(135deg, #7B2844 0%, #4C172B 58%, #260B16 100%)",
    heroGlow: "rgba(244, 114, 182, 0.42)",
    cardBgLight: "linear-gradient(160deg, #D2587B 0%, #A9385A 100%)",
    cardBgDark: "linear-gradient(160deg, #8A2E4B 0%, #581A2E 100%)",
    watermarkColor: "rgba(255, 255, 255, 0.16)",
    ctaBg: "#DDF550",
    ctaText: "#141A07",
    vibrant: "#F472B6",
  },
  {
    id: "matcha",
    name: "Matcha",
    heroBgLight: "linear-gradient(135deg, #4E8A38 0%, #2F6022 58%, #1C3C14 100%)",
    heroBgDark: "linear-gradient(135deg, #2D5A20 0%, #1B3B13 58%, #0E210A 100%)",
    heroGlow: "rgba(163, 230, 53, 0.36)",
    cardBgLight: "linear-gradient(160deg, #5F9E42 0%, #3A6F26 100%)",
    cardBgDark: "linear-gradient(160deg, #356022 0%, #1E3B13 100%)",
    watermarkColor: "rgba(255, 255, 255, 0.15)",
    ctaBg: "#DDF550",
    ctaText: "#141A07",
    vibrant: "#A3E635",
  },
  {
    id: "mango",
    name: "Mango",
    heroBgLight: "linear-gradient(135deg, #DF8A1E 0%, #B8610E 58%, #7C3D06 100%)",
    heroBgDark: "linear-gradient(135deg, #9E560B 0%, #683606 58%, #341A03 100%)",
    heroGlow: "rgba(251, 191, 36, 0.42)",
    cardBgLight: "linear-gradient(160deg, #EA9825 0%, #C46A12 100%)",
    cardBgDark: "linear-gradient(160deg, #9F590B 0%, #653405 100%)",
    watermarkColor: "rgba(255, 255, 255, 0.18)",
    ctaBg: "#FEF08A",
    ctaText: "#231502",
    vibrant: "#FBBF24",
  },
  {
    id: "blueberry",
    name: "Blueberry",
    heroBgLight: "linear-gradient(135deg, #6E4998 0%, #4A2E6F 58%, #2E1A49 100%)",
    heroBgDark: "linear-gradient(135deg, #4B2E6E 0%, #2F1C49 58%, #180E27 100%)",
    heroGlow: "rgba(192, 132, 252, 0.38)",
    cardBgLight: "linear-gradient(160deg, #7C55AB 0%, #52337A 100%)",
    cardBgDark: "linear-gradient(160deg, #523479 0%, #311C4C 100%)",
    watermarkColor: "rgba(255, 255, 255, 0.15)",
    ctaBg: "#DDF550",
    ctaText: "#141A07",
    vibrant: "#C084FC",
  },
  {
    id: "cocoa",
    name: "Cocoa",
    heroBgLight: "linear-gradient(135deg, #6B4229 0%, #462918 58%, #2A160C 100%)",
    heroBgDark: "linear-gradient(135deg, #4B2C1A 0%, #2D190E 58%, #160B06 100%)",
    heroGlow: "rgba(251, 146, 60, 0.34)",
    cardBgLight: "linear-gradient(160deg, #7C4D31 0%, #4F2D19 100%)",
    cardBgDark: "linear-gradient(160deg, #51301D 0%, #301A0E 100%)",
    watermarkColor: "rgba(255, 255, 255, 0.15)",
    ctaBg: "#FDBA74",
    ctaText: "#231206",
    vibrant: "#FB923C",
  },
  {
    id: "ocean",
    name: "Ocean",
    heroBgLight: "linear-gradient(135deg, #1E7488 0%, #124E5E 58%, #0A2E39 100%)",
    heroBgDark: "linear-gradient(135deg, #144F5F 0%, #0C323E 58%, #061A21 100%)",
    heroGlow: "rgba(56, 189, 248, 0.35)",
    cardBgLight: "linear-gradient(160deg, #24849A 0%, #155667 100%)",
    cardBgDark: "linear-gradient(160deg, #175768 0%, #0D343F 100%)",
    watermarkColor: "rgba(255, 255, 255, 0.15)",
    ctaBg: "#DDF550",
    ctaText: "#141A07",
    vibrant: "#38BDF8",
  },
];

export const FOOTER_LETTER_COLORS = [
  "#F472B6", // berry pink
  "#C084FC", // lavender purple
  "#DDF550", // electric lime
  "#FB923C", // warm orange
  "#38BDF8", // sky blue
  "#A3E635", // matcha lime
  "#FBBF24", // mango yellow
  "#34D399", // emerald
];

function hashString(str: string): number {
  let h = 0;
  for (let i = 0; i < str.length; i++) {
    h = (h * 31 + str.charCodeAt(i)) | 0;
  }
  return Math.abs(h);
}

/**
 * Picks a rich luxury palette based on product/category keywords,
 * falling back cleanly to a deterministic rotation so adjacent items always contrast.
 */
export function getProductPalette(
  name: string,
  category?: string | null,
  fallbackIndex?: number
): EditorialPalette {
  const text = `${name || ""} ${category || ""}`.toLowerCase();

  if (/(a[çc]a[íi]|uva|blueberry|mirtilo|amora|vinho|roxo|drink|gin|caipirinha|coquetel)/.test(text)) {
    return EDITORIAL_PALETTES[3]; // blueberry
  }
  if (/(morango|lichi|litchi|framboesa|cereja|rosa|pink|hibisco|melancia|goiaba|pitaya|vermelh)/.test(text)) {
    return EDITORIAL_PALETTES[0]; // berry
  }
  if (/(matcha|lim[ãa]o|lima|hortel[ãa]|menta|verde|natural|detox|salada|abacate|suco verde|folha|fit)/.test(text)) {
    return EDITORIAL_PALETTES[1]; // matcha
  }
  if (/(manga|laranja|maracuj[áa]|abacaxi|p[êe]ssego|cerveja|chopp|beer|brahma|skol|heineken|ipa|pilsen|frango|batata|combo|pizza|salgad|pastel)/.test(text)) {
    return EDITORIAL_PALETTES[2]; // mango
  }
  if (/(chocolate|cacau|caf[ée]|brownie|brigadeiro|nutella|doce|bolo|torta|carne|picanha|burger|hamb[úu]rguer|bacon|churrasco|espetinho|costela|por[çc][ãa]o)/.test(text)) {
    return EDITORIAL_PALETTES[4]; // cocoa
  }
  if (/(coca|pepsi|cola|refri|soda|guaran[áa]|[áa]gua|energ[ée]tico|red bull|monster|gelo|t[ôo]nica|peixe|camar[ãa]o|sushi)/.test(text)) {
    return EDITORIAL_PALETTES[5]; // ocean
  }

  const idx =
    typeof fallbackIndex === "number"
      ? Math.abs(fallbackIndex) % EDITORIAL_PALETTES.length
      : hashString(text) % EDITORIAL_PALETTES.length;

  return EDITORIAL_PALETTES[idx];
}

/**
 * Extracts a bold 1-word watermark for the background behind the hero/card product image.
 */
export function getProductWatermark(name: string, category?: string | null): string {
  const cleaned = (name || category || "LOJA")
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .trim()
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !/^(com|sem|para|por|das|dos|the|and|uma|uns|kit)$/i.test(w));

  const picked = cleaned[0] || (category || "DESTAQUE").split(/\s+/)[0] || "TOP";
  return picked.slice(0, 9).toUpperCase();
}
