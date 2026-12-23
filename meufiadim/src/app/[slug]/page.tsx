"use client";

import { useEffect, useState, useRef, useMemo } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Clock,
  Sun,
  Moon,
  User,
  Bike,
  Calendar,
  Flame,
  Star,
  Beer,
  CupSoda,
  Wine,
  Utensils,
  Cake,
  Package,
  Search,
  Plus,
  Minus,
  ShoppingBag,
  X,
  Store as StoreIcon,
  ChevronRight,
  MapPin,
  MessageCircle,
  ShieldCheck,
  QrCode,
  Banknote,
  CreditCard,
  BookOpen,
  Sparkles,
  Check,
  AlertCircle,
  Truck,
  Lock,
  Loader2,
  Tag,
  Award,
  Copy,
  BellRing,
  Gift,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import { formatBRL } from "@/lib/whatsapp";
import {
  formatCep,
  cleanCep,
  fetchViaCep,
  calculateDeliveryFee,
  type FreightCalculationResult,
} from "@/lib/viacep";
import {
  StoreCustomerAuthModal,
  type CustomerUser,
} from "@/components/store/StoreCustomerAuthModal";
import { StoreCustomerOrdersModal } from "@/components/store/StoreCustomerOrdersModal";
import { StoreSellerChatWidget } from "@/components/store/StoreSellerChatWidget";
import { StoreShowcaseHero } from "@/components/store/StoreShowcaseHero";
import { StoreEditorialShowcase } from "@/components/store/StoreEditorialShowcase";
import { StoreProductCard } from "@/components/store/StoreProductCard";
import { StoreProductModal } from "@/components/store/StoreProductModal";
import { StoreImpactFooter } from "@/components/store/StoreImpactFooter";
import { formatPhoneBR } from "@/lib/customer-auth";
import {
  DEFAULT_FIADO_CREDIT_POLICY,
  calculateAutoComboDiscounts,
  computeComboUnitPricing,
  parseMagicCartParam,
  validateFiadoPurchase,
  type FiadoCreditPolicy,
  type LoyaltyConfig,
  type StoreCombo,
} from "@/lib/store-features";
import { isBrowserPushSupported, subscribeBrowserPush } from "@/lib/push-client";

interface Store {
  id: string;
  name: string;
  slug: string;
  whatsapp: string;
  status: "active" | "blocked";
  logo_url?: string | null;
  primary_color?: string | null;
  delivery_time?: string | null;
  min_order?: number | null;
}

interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  category: string;
  stock: number;
  image_url?: string;
  is_featured?: boolean;
}

interface Neighborhood {
  id: string;
  name: string;
  fee: number;
  min_order?: number;
  estimate?: string;
  active: boolean;
}

interface CepRange {
  id: string;
  start_cep: string;
  end_cep: string;
  fee: number;
  estimate?: string;
  active: boolean;
}

const PAYMENT_OPTIONS = [
  { id: "Fiado", label: "Fiado", desc: "Pendurar na conta", icon: BookOpen, highlight: true },
  { id: "Pix", label: "Pix", desc: "Aprovação na hora", icon: QrCode },
  { id: "Cartão", label: "Cartão", desc: "Crédito ou débito", icon: CreditCard },
  { id: "Dinheiro", label: "Dinheiro", desc: "Pagar na entrega", icon: Banknote },
];

// Mapeamento dinâmico e inteligente de ícones para categorias populares
function getCategoryIcon(categoryName: string, iconKey?: string) {
  const norm = (iconKey || categoryName).toLowerCase().trim();
  if (norm.includes("cervej") || norm.includes("chopp") || norm.includes("beer")) {
    return { icon: Beer, color: "text-amber-500", bg: "bg-amber-50", emoji: "🍺" };
  }
  if (norm.includes("refri") || norm.includes("refrigerante") || norm.includes("suco") || norm.includes("soda") || norm.includes("água") || norm.includes("agua")) {
    return { icon: CupSoda, color: "text-rose-500", bg: "bg-rose-50", emoji: "🥤" };
  }
  if (norm.includes("drink") || norm.includes("coquetel") || norm.includes("vinho") || norm.includes("dose") || norm.includes("destilad")) {
    return { icon: Wine, color: "text-purple-500", bg: "bg-purple-50", emoji: "🍸" };
  }
  if (norm.includes("prato") || norm.includes("refei") || norm.includes("tira") || norm.includes("gosto") || norm.includes("porç") || norm.includes("porc") || norm.includes("lanche") || norm.includes("burger") || norm.includes("pizza") || norm.includes("petisco")) {
    return { icon: Utensils, color: "text-emerald-500", bg: "bg-emerald-50", emoji: "🍽️" };
  }
  if (norm.includes("doce") || norm.includes("sobremesa") || norm.includes("pudim") || norm.includes("açaí") || norm.includes("sorvete") || norm.includes("cake")) {
    return { icon: Cake, color: "text-pink-500", bg: "bg-pink-50", emoji: "🍮" };
  }
  return { icon: Package, color: "text-blue-500", bg: "bg-blue-50", emoji: "📦" };
}

export default function TenantStorePage() {
  const router = useRouter();
  const { slug } = useParams<{ slug: string }>();

  const [store, setStore] = useState<Store | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  // Tema Claro / Escuro
  const [isDark, setIsDark] = useState(false);

  // Status e Entrega
  const [isOpen, setIsOpen] = useState(true);
  const [deliveryType, setDeliveryType] = useState<"entrega" | "retirada">("entrega");
  const [deliveryTime, setDeliveryTime] = useState("30min");
  const [minOrder, setMinOrder] = useState(25.0);
  const [startingDeliveryFee, setStartingDeliveryFee] = useState<number | null>(5.0);

  // Regras de frete cadastradas
  const [neighborhoods, setNeighborhoods] = useState<Neighborhood[]>([]);
  const [cepRanges, setCepRanges] = useState<CepRange[]>([]);
  const [categoryIconsMap, setCategoryIconsMap] = useState<Record<string, string>>({});
  const [featuredProductIds, setFeaturedProductIds] = useState<string[]>([]);

  // Busca e Categoria ativa (Scroll Spy)
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState<string>("Todos");

  // Carrinho e Checkout
  const [cart, setCart] = useState<{ product: Product; qty: number }[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [repeatWarnings, setRepeatWarnings] = useState<string[]>([]);
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [selectedNeighborhood, setSelectedNeighborhood] = useState<string>("");
  const [cepInput, setCepInput] = useState("");
  const [addressStreet, setAddressStreet] = useState("");
  const [addressNumber, setAddressNumber] = useState("");
  const [addressComp, setAddressComp] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("Fiado");
  const [notes, setNotes] = useState("");
  const [calculatedFreight, setCalculatedFreight] = useState<number>(5.0);

  // Autenticação do Cliente & Histórico de Compras na Vitrine
  const [customerUser, setCustomerUser] = useState<CustomerUser | null>(null);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<"login" | "register">("login");
  const [authPromptMessage, setAuthPromptMessage] = useState<string | undefined>(undefined);
  const [showOrdersModal, setShowOrdersModal] = useState(false);
  const [submittingOrder, setSubmittingOrder] = useState(false);
  const [orderSuccessInfo, setOrderSuccessInfo] = useState<{
    total: number;
    paymentMethod: string;
    merchantNotified: boolean;
    customerNotified: boolean;
    whatsappFallbackUrl?: string;
    pixCopiaECola?: string | null;
  } | null>(null);
  const [copiedSuccessPix, setCopiedSuccessPix] = useState(false);
  const [successPushEnabled, setSuccessPushEnabled] = useState(false);
  const [enablingSuccessPush, setEnablingSuccessPush] = useState(false);
  const magicCartAppliedRef = useRef(false);

  // Cupons e Fidelidade
  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<{
    code: string;
    discountType: "percent" | "fixed";
    discountValue: number;
    discountAmount: number;
  } | null>(null);
  const [couponError, setCouponError] = useState<string | null>(null);
  const [validatingCoupon, setValidatingCoupon] = useState(false);
  const [loyaltyConfig, setLoyaltyConfig] = useState<LoyaltyConfig | null>(null);
  const [combos, setCombos] = useState<StoreCombo[]>([]);
  const [creditPolicy, setCreditPolicy] = useState<FiadoCreditPolicy>(
    DEFAULT_FIADO_CREDIT_POLICY
  );
  const [customerPoints, setCustomerPoints] = useState(0);
  const [redeemLoyalty, setRedeemLoyalty] = useState(false);

  // Modal de Detalhes do Produto
  const [selectedProductDetails, setSelectedProductDetails] = useState<Product | null>(null);
  const [modalQty, setModalQty] = useState(1);

  // Modal de Consulta de Frete por CEP no Cabeçalho
  const [freightModalOpen, setFreightModalOpen] = useState(false);
  const [modalCepInput, setModalCepInput] = useState("");
  const [modalFreightResult, setModalFreightResult] = useState<FreightCalculationResult | null>(null);
  const [loadingFreight, setLoadingFreight] = useState(false);

  // Consulta de Frete por CEP no Checkout
  const [checkoutFreightResult, setCheckoutFreightResult] = useState<FreightCalculationResult | null>(null);
  const [loadingCheckoutCep, setLoadingCheckoutCep] = useState(false);
  const [freightError, setFreightError] = useState<string | null>(null);

  // Notificação Toast rápida
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const showToast = (msg: string) => {
    if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
    setToastMessage(msg);
    toastTimeoutRef.current = setTimeout(() => {
      setToastMessage(null);
    }, 2200);
  };

  const handleLookupCep = async (cepToTest: string, isFromModal = false) => {
    const digits = cleanCep(cepToTest);
    if (digits.length !== 8) {
      if (isFromModal) alert("Digite um CEP válido com 8 dígitos.");
      return;
    }

    if (isFromModal) {
      setLoadingFreight(true);
      setModalFreightResult(null);
    } else {
      setLoadingCheckoutCep(true);
      setFreightError(null);
    }

    const viaCep = await fetchViaCep(digits);
    if (!viaCep) {
      if (isFromModal) {
        setModalFreightResult({
          found: false,
          fee: 0,
          message: "CEP não encontrado ou inválido.",
        });
        setLoadingFreight(false);
      } else {
        setFreightError("CEP não encontrado. Verifique os números digitados.");
        setLoadingCheckoutCep(false);
      }
      return;
    }

    if (!isFromModal) {
      if (viaCep.logradouro) setAddressStreet(viaCep.logradouro);
      if (viaCep.bairro) setSelectedNeighborhood(viaCep.bairro);
    }

    // Calcula de acordo com a regra de prioridade: 1º Bairro -> 2º Faixa de CEP
    const result = calculateDeliveryFee({
      neighborhoodName: viaCep.bairro,
      cep: digits,
      neighborhoods,
      cepRanges,
    });

    if (isFromModal) {
      setModalFreightResult({
        ...result,
        matchedName: result.matchedName || viaCep.bairro || `${viaCep.localidade} - ${viaCep.uf}`,
      });
      setLoadingFreight(false);
    } else {
      setCheckoutFreightResult(result);
      setLoadingCheckoutCep(false);
      if (result.found) {
        setCalculatedFreight(result.fee);
        setFreightError(null);
      } else {
        setFreightError(result.message || "Não entregamos nesse endereço ou região.");
      }
    }
  };

  useEffect(() => {
    async function loadStore() {
      if (!slug) return;
      const { data: storeData } = await supabase
        .from("stores")
        .select("*")
        .eq("slug", slug)
        .single();

      if (storeData) {
        setStore(storeData);

        const { data: prodData } = await supabase
          .from("products")
          .select("*")
          .eq("store_id", storeData.id)
          .order("created_at", { ascending: false });

        setProducts(prodData || []);

        // Busca status de expediente e configurações de entrega
        try {
          const res = await fetch(`/api/store/status?slug=${slug}`);
          const data = await res.json();
          if (data && typeof data.is_open === "boolean") {
            setIsOpen(data.is_open);
          }
        } catch {
          // ignore
        }

        try {
          const resDeliv = await fetch(`/api/store/delivery?slug=${slug}`);
          const dataDeliv = await resDeliv.json();
          if (dataDeliv?.ok) {
            if (dataDeliv.neighborhoods) setNeighborhoods(dataDeliv.neighborhoods);
            if (dataDeliv.cep_ranges) setCepRanges(dataDeliv.cep_ranges);
            if (dataDeliv.category_icons) setCategoryIconsMap(dataDeliv.category_icons);
            if (dataDeliv.featured_ids) setFeaturedProductIds(dataDeliv.featured_ids);
            if (dataDeliv.delivery_time) setDeliveryTime(dataDeliv.delivery_time);
            if (dataDeliv.min_order !== undefined) setMinOrder(dataDeliv.min_order);

            // Calcula menor frete ativo
            const activeFees = (dataDeliv.neighborhoods || [])
              .filter((n: Neighborhood) => n.active)
              .map((n: Neighborhood) => Number(n.fee));

            if (activeFees.length > 0) {
              setStartingDeliveryFee(Math.min(...activeFees));
            }
          }
        } catch {
          // fallback padrão
        }
      }
      setLoading(false);
    }

    loadStore();
  }, [slug]);

  // Restaurar e sincronizar sessão do cliente para esta loja
  useEffect(() => {
    if (!store?.id) return;
    try {
      const saved = localStorage.getItem(`meufiadim_customer_${store.id}`);
      if (saved) {
        const parsed = JSON.parse(saved) as CustomerUser;
        if (parsed && parsed.id) {
          setCustomerUser(parsed);
          setCustomerName(parsed.name || "");
          setCustomerPhone(parsed.phone || "");

          // Validar e atualizar saldo/dados em background
          fetch("/api/store/customer/auth", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              action: "session",
              storeId: store.id,
              customerId: parsed.id,
              phone: parsed.phone,
            }),
          })
            .then((res) => res.json())
            .then((data) => {
              if (data.success && data.customer) {
                setCustomerUser(data.customer);
                try {
                  localStorage.setItem(
                    `meufiadim_customer_${store.id}`,
                    JSON.stringify(data.customer)
                  );
                } catch {}
              }
            })
            .catch(() => {});
        }
      }
    } catch (e) {
      console.error("Erro ao carregar sessão local do cliente:", e);
    }
  }, [store?.id]);

  // Carrega configuração de fidelidade e pontos do cliente
  useEffect(() => {
    if (!store?.id) return;
    fetch(
      `/api/store/promotions?storeId=${store.id}&customerId=${customerUser?.id || ""}`
    )
      .then((res) => res.json())
      .then((data) => {
        if (data?.ok) {
          if (data.loyaltyConfig) setLoyaltyConfig(data.loyaltyConfig);
          if (Array.isArray(data.combos)) setCombos(data.combos);
          if (data.creditPolicy) setCreditPolicy(data.creditPolicy);
          if (data.customerPoints !== undefined) {
            setCustomerPoints(Number(data.customerPoints || 0));
          }
        }
      })
      .catch(() => {});
  }, [store?.id, customerUser?.id]);

  // Link Mágico (?cart=id:qty&coupon=CODE&delivery=retirada) preenchido pela IA / WhatsApp
  useEffect(() => {
    if (!store?.id || products.length === 0 || magicCartAppliedRef.current) return;
    if (typeof window === "undefined") return;

    const params = new URLSearchParams(window.location.search);
    const cartParam = params.get("cart");
    const couponParam = params.get("coupon");
    const deliveryParam = params.get("delivery");

    if (!cartParam && !couponParam) return;
    magicCartAppliedRef.current = true;

    const parsedItems = parseMagicCartParam(cartParam);
    const matchedCart: { product: Product; qty: number }[] = [];
    for (const item of parsedItems) {
      const prod = products.find((p) => p.id === item.productId);
      if (prod && Number(prod.stock || 0) > 0) {
        matchedCart.push({
          product: prod,
          qty: Math.min(item.qty, prod.stock || 99),
        });
      }
    }

    if (deliveryParam === "retirada" || deliveryParam === "entrega") {
      setDeliveryType(deliveryParam);
    }

    if (matchedCart.length > 0) {
      setCart(matchedCart);
      setCartOpen(true);
      showToast("Sacola preenchida pelo Vendedor IA!");
    }

    if (couponParam && couponParam.trim()) {
      const normCode = couponParam.trim().toUpperCase();
      setCouponInput(normCode);
      const subtotalForCoupon = matchedCart.reduce(
        (acc, i) => acc + i.product.price * i.qty,
        0
      );
      fetch(
        `/api/store/promotions?storeId=${store.id}&validateCode=${encodeURIComponent(
          normCode
        )}&subtotal=${subtotalForCoupon}`
      )
        .then((res) => res.json())
        .then((data) => {
          const val = data?.couponValidation;
          if (val?.valid) {
            setAppliedCoupon({
              code: val.code,
              discountType: val.discountType,
              discountValue: val.discountValue,
              discountAmount: val.discountAmount,
            });
          }
        })
        .catch(() => {});
    }

    try {
      const cleanUrl = `${window.location.pathname}${window.location.hash || ""}`;
      window.history.replaceState({}, "", cleanUrl);
    } catch {}
  }, [store?.id, products]);

  // Lista de categorias únicas derivadas dos produtos e categorias configuradas
  const categories = useMemo(() => {
    const fromProds = products.map((p) => p.category?.trim() || "Geral");
    const fromIcons = Object.keys(categoryIconsMap).filter(Boolean);
    const list = Array.from(new Set([...fromProds, ...fromIcons]));
    return list.filter(Boolean);
  }, [products, categoryIconsMap]);

  // Produtos destacados
  const featuredProducts = useMemo(() => {
    return products.filter((p) => {
      if (featuredProductIds.includes(p.id)) return true;
      if (p.is_featured) return true;
      return false;
    });
  }, [products, featuredProductIds]);

  // Produtos filtrados por busca e categoria
  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const matchSearch =
        search.trim() === "" ||
        p.name.toLowerCase().includes(search.toLowerCase()) ||
        (p.description && p.description.toLowerCase().includes(search.toLowerCase()));
      return matchSearch;
    });
  }, [products, search]);

  // Agrupamento por categoria
  const groupedProducts = useMemo(() => {
    const map = new Map<string, Product[]>();
    for (const cat of categories) {
      map.set(cat, []);
    }
    for (const p of filteredProducts) {
      const c = p.category?.trim() || "Geral";
      if (!map.has(c)) {
        map.set(c, []);
      }
      map.get(c)!.push(p);
    }
    return map;
  }, [categories, filteredProducts]);

  // Quantidade no carrinho
  const getQty = (id: string) => cart.find((i) => i.product.id === id)?.qty || 0;

  const addToCart = (product: Product, quantityToAdd: number = 1) => {
    if (!isOpen) {
      showToast("Esta loja está fechada no momento para novos pedidos.");
      return;
    }
    setCart((prev) => {
      const exists = prev.find((i) => i.product.id === product.id);
      if (exists) {
        return prev.map((i) =>
          i.product.id === product.id
            ? { ...i, qty: Math.min(i.qty + quantityToAdd, product.stock || 99) }
            : i
        );
      }
      return [...prev, { product, qty: Math.min(quantityToAdd, product.stock || 99) }];
    });
    showToast(`"${product.name}" adicionado à sacola!`);
  };

  const updateQty = (id: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((i) => (i.product.id === id ? { ...i, qty: i.qty + delta } : i))
        .filter((i) => i.qty > 0)
    );
  };

  const productsById = useMemo(
    () => new Map(products.map((p) => [p.id, p])),
    [products]
  );

  const activeCatalogCombos = useMemo(() => {
    return combos
      .filter((c) => c.active)
      .map((combo) => ({
        combo,
        pricing: computeComboUnitPricing(combo, productsById),
      }))
      .filter((entry) => entry.pricing.isCompleteInCatalog && entry.pricing.savings > 0);
  }, [combos, productsById]);

  const handleAddComboToCart = (combo: StoreCombo) => {
    const pricing = computeComboUnitPricing(combo, productsById);
    if (!pricing.isCompleteInCatalog) return;
    if (!pricing.allInStock) {
      showToast("Um ou mais itens deste combo estão sem estoque suficiente.");
      return;
    }

    setCart((prev) => {
      const next = [...prev];
      for (const ci of combo.items) {
        const prod = productsById.get(ci.productId);
        if (!prod) continue;
        const idx = next.findIndex((i) => i.product.id === prod.id);
        const addQty = Math.max(1, Math.round(Number(ci.qty || 1)));
        if (idx >= 0) {
          const desired = next[idx].qty + addQty;
          if (prod.stock > 0 && desired > prod.stock) {
            showToast(`Estoque máximo de ${prod.name}: ${prod.stock}`);
            next[idx] = { ...next[idx], qty: prod.stock };
          } else {
            next[idx] = { ...next[idx], qty: desired };
          }
        } else {
          next.push({ product: prod, qty: Math.min(addQty, prod.stock || addQty) });
        }
      }
      return next;
    });
    showToast(`🎁 ${combo.name} adicionado! Economia de ${formatBRL(pricing.savings)}`);
  };

  const totalItems = cart.reduce((acc, i) => acc + i.qty, 0);
  const subtotalPrice = cart.reduce((acc, i) => acc + i.product.price * i.qty, 0);
  const comboCalc = useMemo(
    () =>
      calculateAutoComboDiscounts({
        items: cart.map((i) => ({ productId: i.product.id, qty: i.qty, price: i.product.price })),
        combos,
        productsById,
      }),
    [cart, combos, productsById]
  );
  const comboDiscountAmount = comboCalc.comboDiscount;
  const subtotalAfterCombo = Math.max(0, subtotalPrice - comboDiscountAmount);
  const deliveryCost = deliveryType === "retirada" ? 0 : calculatedFreight;
  const couponDiscountAmount = appliedCoupon
    ? Math.min(
        subtotalAfterCombo,
        appliedCoupon.discountType === "percent"
          ? Number(((subtotalAfterCombo * appliedCoupon.discountValue) / 100).toFixed(2))
          : appliedCoupon.discountValue
      )
    : 0;
  const loyaltyDiscountAmount =
    redeemLoyalty &&
    loyaltyConfig?.enabled &&
    customerPoints >= loyaltyConfig.targetOrders
      ? Math.min(
          Math.max(0, subtotalAfterCombo - couponDiscountAmount),
          loyaltyConfig.rewardAmount
        )
      : 0;
  const finalTotalPrice = Number(
    Math.max(
      0,
      subtotalAfterCombo - couponDiscountAmount - loyaltyDiscountAmount + deliveryCost
    ).toFixed(2)
  );

  const fiadoCreditCheck = useMemo(() => {
    if (!customerUser) return null;
    return validateFiadoPurchase({
      balance: Number(customerUser.balance || 0),
      creditLimit: Number(customerUser.credit_limit || 0),
      dueDate: customerUser.due_date || null,
      purchaseAmount: finalTotalPrice,
      policy: creditPolicy,
    });
  }, [customerUser, finalTotalPrice, creditPolicy]);

  const handleApplyCoupon = async () => {
    const code = couponInput.trim().toUpperCase();
    if (!code || !store?.id) return;
    setValidatingCoupon(true);
    setCouponError(null);
    try {
      const res = await fetch(
        `/api/store/promotions?storeId=${store.id}&validateCode=${encodeURIComponent(
          code
        )}&subtotal=${subtotalPrice}`
      );
      const data = await res.json();
      const val = data?.couponValidation;
      if (!val?.valid) {
        setAppliedCoupon(null);
        setCouponError(val?.error || "Cupom inválido ou expirado.");
        return;
      }
      setAppliedCoupon({
        code: val.code,
        discountType: val.discountType,
        discountValue: val.discountValue,
        discountAmount: val.discountAmount,
      });
      showToast(`Cupom ${val.code} aplicado!`);
    } catch {
      setCouponError("Erro ao validar cupom.");
    } finally {
      setValidatingCoupon(false);
    }
  };

  const brandColor = store?.primary_color || "#059669";

  const initials = store?.name
    ? store.name
        .split(" ")
        .slice(0, 2)
        .map((w) => w[0])
        .join("")
        .toUpperCase()
    : "LF";

  // Rolar suavemente até a categoria clicada
  const scrollToCategory = (categoryName: string) => {
    setActiveCategory(categoryName);
    const element = document.getElementById(`cat-section-${categoryName}`);
    if (element) {
      const offset = 90;
      const bodyRect = document.body.getBoundingClientRect().top;
      const elementRect = element.getBoundingClientRect().top;
      const elementPosition = elementRect - bodyRect;
      const offsetPosition = elementPosition - offset;

      window.scrollTo({
        top: offsetPosition,
        behavior: "smooth",
      });
    }
  };

  // Enviar pedido no WhatsApp com gravação no banco e verificação obrigatória de login
  const handleWhatsAppCheckout = async () => {
    if (!isOpen) {
      alert("Esta loja está fechada no momento e não está aceitando novos pedidos.");
      return;
    }

    // REGRA FUNDAMENTAL: SÓ CONSEGUE COMPRAR SE ESTIVER LOGADO!
    if (!customerUser) {
      setAuthPromptMessage(
        "Para finalizar o seu pedido e acompanhar suas compras, entre com seu celular e senha ou crie sua conta em 10 segundos!"
      );
      setAuthModalMode("login");
      setShowAuthModal(true);
      return;
    }

    if (cart.length === 0) {
      alert("Sua sacola está vazia!");
      return;
    }

    if (deliveryType === "entrega") {
      if (freightError) {
        alert(
          "Atenção: Não atendemos este endereço para entrega. Por favor, ajuste o CEP/bairro ou selecione a opção Retirada na Loja."
        );
        return;
      }
      if (!selectedNeighborhood && !addressStreet) {
        alert("Por favor, informe seu CEP, selecione seu bairro ou digite o endereço de entrega.");
        return;
      }
    }
    if (deliveryType === "entrega" && minOrder && subtotalPrice < minOrder) {
      alert(`O pedido mínimo para entrega é de ${formatBRL(minOrder)}.`);
      return;
    }

    if (paymentMethod === "Fiado" && fiadoCreditCheck && !fiadoCreditCheck.allowed) {
      alert(fiadoCreditCheck.reason || "Limite de fiado excedido. Escolha outra forma de pagamento.");
      return;
    }

    setSubmittingOrder(true);

    const itemsText = cart
      .map(
        (i) =>
          `• ${i.qty}x ${i.product.name} — ${formatBRL(i.product.price * i.qty)}`
      )
      .join("\n");

    const destinationAddress =
      deliveryType === "retirada"
        ? "🏬 Retirada no balcão da loja"
        : `📍 Entrega: ${addressStreet || "Endereço"} ${addressNumber ? "nº " + addressNumber : ""} ${addressComp ? "(" + addressComp + ")" : ""} - Bairro: ${selectedNeighborhood || "Informado"} ${cepInput ? "(CEP " + cepInput + ")" : ""}`;

    try {
      // 1. Gravar venda no banco de dados vinculada ao cliente autenticado
      const res = await fetch("/api/store/customer/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          storeId: store?.id,
          customerId: customerUser.id,
          totalAmount: finalTotalPrice,
          paymentMethod,
          deliveryType,
          freightFee: deliveryCost,
          address: destinationAddress,
          notes: notes.trim(),
          couponCode: appliedCoupon?.code || null,
          redeemLoyalty,
          description: cart.map((i) => `${i.qty}x ${i.product.name}`).join(" • "),
          items: cart.map((i) => ({
            id: i.product.id,
            name: i.product.name,
            price: i.product.price,
            qty: i.qty,
          })),
        }),
      });

      const orderData = await res.json();
      if (!res.ok) {
        throw new Error(orderData.error || "Não foi possível registrar o pedido no sistema.");
      }

      // Se pagou no Fiado, atualiza o saldo localmente do cliente
      if (paymentMethod === "Fiado") {
        setCustomerUser((prev) =>
          prev
            ? {
                ...prev,
                balance: Number(((prev.balance || 0) + finalTotalPrice).toFixed(2)),
              }
            : null
        );
      }

      // 2. Montar link de fallback apenas se o robô Baileys estiver offline no momento
      const phone = (store?.whatsapp || "").replace(/\D/g, "");
      const formattedPhone = phone.startsWith("55") ? phone : `55${phone}`;
      const fallbackLines = [
        `NOVO PEDIDO - ${store?.name || "Cardápio"}`,
        ``,
        `Cliente: ${customerUser.name} (${formatPhoneBR(customerUser.phone)})`,
        `Modalidade: ${deliveryType === "retirada" ? "RETIRADA NA LOJA" : "ENTREGA EM DOMICÍLIO"}`,
        destinationAddress,
        `Pagamento: ${paymentMethod}`,
        ``,
        `ITENS:`,
        itemsText,
        ``,
        `VALOR TOTAL: ${formatBRL(finalTotalPrice)}`,
      ];
      if (notes.trim()) {
        fallbackLines.push(`Observações: ${notes.trim()}`);
      }
      const whatsappFallbackUrl = `https://wa.me/${formattedPhone}?text=${encodeURIComponent(fallbackLines.join("\n"))}`;

      setCart([]);
      setCartOpen(false);
      setAppliedCoupon(null);
      setCouponInput("");
      setRedeemLoyalty(false);
      if (orderData.loyaltyPoints !== undefined) {
        setCustomerPoints(Number(orderData.loyaltyPoints));
      }
      setOrderSuccessInfo({
        total: orderData.finalTotal !== undefined ? Number(orderData.finalTotal) : finalTotalPrice,
        paymentMethod,
        merchantNotified: Boolean(orderData.merchantNotified),
        customerNotified: Boolean(orderData.customerNotified),
        whatsappFallbackUrl,
        pixCopiaECola: orderData.pixCopiaECola || null,
      });
      setCopiedSuccessPix(false);
      setSuccessPushEnabled(false);
      showToast("Pedido confirmado e enviado automaticamente!");
    } catch (err: any) {
      alert("Atenção: " + (err.message || "Não foi possível salvar seu pedido. Tente novamente."));
    } finally {
      setSubmittingOrder(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] pb-24">
        <div className="h-44 bg-slate-200 animate-pulse rounded-b-[2.5rem]" />
        <div className="max-w-2xl mx-auto px-4 -mt-10 space-y-4">
          <div className="h-40 bg-white rounded-3xl shadow-sm animate-pulse" />
          <div className="h-12 bg-white rounded-2xl shadow-sm animate-pulse" />
          <div className="grid grid-cols-2 gap-3">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="h-40 bg-white rounded-3xl animate-pulse" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (!store) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex flex-col items-center justify-center p-6 text-center">
        <div className="w-16 h-16 bg-slate-100 rounded-2xl flex items-center justify-center mb-4 text-slate-400">
          <StoreIcon className="w-8 h-8 stroke-[1.75]" />
        </div>
        <h1 className="text-xl font-black text-slate-900">Loja não encontrada</h1>
        <p className="text-sm text-slate-500 mt-1">
          Verifique o link ou entre em contato com o comerciante.
        </p>
      </div>
    );
  }

  return (
    <div
      className={`min-h-screen transition-colors duration-300 ${
        isDark ? "dark bg-[#0B0D12] text-slate-100" : "bg-[#F5F3EE] text-slate-900"
      } font-sans`}
    >
      {/* Toast flutuante de confirmação */}
      {toastMessage && (
        <div className="fixed top-5 inset-x-4 z-50 flex justify-center pointer-events-none">
          <div className="bg-slate-900 text-white text-xs sm:text-sm font-bold px-4 py-2.5 rounded-full shadow-2xl flex items-center gap-2 border border-slate-700/80 animate-in fade-in slide-in-from-top-4 duration-200 pointer-events-auto">
            <Sparkles className="w-4 h-4 text-amber-400" />
            <span>{toastMessage}</span>
          </div>
        </div>
      )}

      {/* 1. BARRA SUPERIOR (Botões Circulares + Tema + Conta) */}
      <header className="sticky top-0 z-30 pt-3 pb-2.5 px-4 sm:px-6 backdrop-blur-xl bg-[#F5F3EE]/80 dark:bg-[#0B0D12]/80 border-b border-slate-200/70 dark:border-white/10 transition-colors">
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-2">
          {/* Botão circular de voltar à esquerda */}
          <button
            onClick={() => {
              if (window.history.length > 1) {
                router.back();
              } else {
                router.push("/");
              }
            }}
            aria-label="Voltar"
            className="w-10 h-10 rounded-full bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 active:scale-95 transition-all"
          >
            <ArrowLeft className="w-5 h-5 stroke-[2]" />
          </button>

          {/* Ações à direita: Tema e Perfil */}
          <div className="flex items-center gap-2">
            {/* Alternador de tema Claro / Escuro */}
            <button
              onClick={() => setIsDark((prev) => !prev)}
              aria-label="Alternar tema"
              className="w-10 h-10 rounded-full bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 active:scale-95 transition-all"
            >
              {isDark ? (
                <Sun className="w-4 h-4 text-amber-400 stroke-[2]" />
              ) : (
                <Moon className="w-4 h-4 text-slate-600 stroke-[2]" />
              )}
            </button>

            {/* Botão de Perfil / Minha Conta & Histórico de Compras */}
            {customerUser ? (
              <button
                onClick={() => setShowOrdersModal(true)}
                aria-label="Minha Conta e Histórico"
                title={`Conectado como ${customerUser.name} - Ver Histórico`}
                className="h-10 px-3 rounded-full bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 active:scale-95 transition-all"
              >
                <div
                  style={{ backgroundColor: `${brandColor}20`, color: brandColor }}
                  className="w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-black shrink-0"
                >
                  {customerUser.name.slice(0, 1).toUpperCase()}
                </div>
                <span className="max-w-[70px] sm:max-w-[110px] truncate text-slate-900 dark:text-white font-extrabold">
                  {customerUser.name.split(" ")[0]}
                </span>
              </button>
            ) : (
              <button
                onClick={() => {
                  setAuthPromptMessage(undefined);
                  setAuthModalMode("login");
                  setShowAuthModal(true);
                }}
                aria-label="Entrar ou Cadastrar"
                title="Entrar ou Criar Conta"
                className="h-10 px-3.5 rounded-full bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs flex items-center gap-1.5 text-xs font-black text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 active:scale-95 transition-all"
              >
                <User className="w-4 h-4 stroke-[2.2]" />
                <span className="hidden sm:inline">Entrar</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* 2. HERO VITRINE CINEMATOGRÁFICO (cor dinâmica, watermark e seletor circular) */}
      <StoreShowcaseHero
        storeName={store.name}
        storeLogoUrl={store.logo_url}
        initials={initials}
        brandColor={brandColor}
        isDark={isDark}
        isOpen={isOpen}
        deliveryTime={deliveryTime}
        minOrder={minOrder}
        startingDeliveryFee={startingDeliveryFee}
        deliveryType={deliveryType}
        onChangeDeliveryType={setDeliveryType}
        onOpenFreightModal={() => {
          setFreightModalOpen(true);
          setModalFreightResult(null);
          setModalCepInput("");
        }}
        featuredProducts={featuredProducts}
        allProducts={products}
        onAddToCart={(p) => addToCart(p)}
        onInspectProduct={(p) => {
          setSelectedProductDetails(p);
          setModalQty(1);
        }}
      />

      {/* 3. BARRA DE BUSCA */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 mt-6">
        <div className="max-w-xl relative bg-white dark:bg-slate-900 rounded-full shadow-sm shadow-slate-300/40 dark:shadow-none border border-slate-200/80 dark:border-slate-800 focus-within:ring-4 focus-within:ring-emerald-500/10 focus-within:border-emerald-500 transition-all flex items-center">
          <Search className="w-4 h-4 text-slate-400 absolute left-4 pointer-events-none stroke-[2]" />
          <input
            type="text"
            placeholder="O que você procura hoje?"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-11 pr-10 py-3.5 bg-transparent rounded-full text-xs sm:text-sm font-semibold text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none"
          />
          {search && (
            <button
              onClick={() => setSearch("")}
              className="absolute right-3 p-1 rounded-full text-slate-400 hover:text-slate-600"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </section>

      {/* 4. "EXPLORE O CARDÁPIO" (Carrossel Horizontal de Categorias) */}
      {categories.length > 0 && (
        <section className="max-w-6xl mx-auto px-4 sm:px-6 mt-7">
          <h2 className="font-display font-black text-xl sm:text-2xl text-slate-900 dark:text-white uppercase tracking-tight mb-3">
            Explore o cardápio
          </h2>

          <div className="flex gap-2.5 overflow-x-auto pb-2 -mx-4 px-4 sm:mx-0 sm:px-0 scrollbar-none snap-x">
            {categories.map((cat) => {
              const iconInfo = getCategoryIcon(cat, categoryIconsMap[cat]);
              const IconComponent = iconInfo.icon;
              const isSelected = activeCategory === cat;

              return (
                <button
                  key={cat}
                  onClick={() => scrollToCategory(cat)}
                  className={`snap-start min-w-[88px] sm:min-w-[100px] bg-white dark:bg-slate-900 rounded-2xl p-2.5 flex flex-col items-center justify-center border transition-all duration-150 active:scale-95 shadow-xs ${
                    isSelected
                      ? "border-emerald-500 ring-2 ring-emerald-500/20 shadow-md -translate-y-0.5"
                      : "border-slate-200/70 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 hover:shadow-sm"
                  }`}
                >
                  <div
                    className={`w-11 h-11 rounded-xl ${iconInfo.bg} dark:bg-slate-800 flex items-center justify-center mb-1.5 shadow-xs`}
                  >
                    <IconComponent className={`w-5 h-5 ${iconInfo.color} stroke-[2]`} />
                  </div>
                  <span className="text-[10px] font-extrabold text-slate-700 dark:text-slate-300 uppercase tracking-tight truncate w-full text-center">
                    {cat}
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* 5. SEÇÃO "DESTAQUES" EDITORIAL */}
      <StoreEditorialShowcase
        products={featuredProducts}
        isDark={isDark}
        onInspectProduct={(p) => {
          setSelectedProductDetails(p);
          setModalQty(1);
        }}
        onAddToCart={(p) => addToCart(p)}
      />

      {/* 5.5 KITS & COMBOS PROMOCIONAIS */}
      {activeCatalogCombos.length > 0 && (
        <section className="max-w-6xl mx-auto px-4 sm:px-6 mt-10 space-y-4">
          <div className="flex items-end justify-between pb-3 border-b border-slate-300/60 dark:border-slate-800">
            <div className="flex items-center gap-2.5">
              <Gift className="w-6 h-6 text-purple-600 dark:text-purple-400" />
              <h2 className="font-display font-black text-2xl sm:text-3xl text-slate-900 dark:text-white uppercase tracking-tight leading-none">
                Kits &amp; Combos
              </h2>
            </div>
            <span className="text-[11px] font-black text-purple-600 dark:text-purple-400 uppercase tracking-widest">
              Desconto Automático
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {activeCatalogCombos.map(({ combo, pricing }) => {
              const itemsLabel = combo.items
                .map((ci) => `${ci.qty}x ${productsById.get(ci.productId)?.name || "Item"}`)
                .join(" + ");

              return (
                <div
                  key={combo.id}
                  className="bg-white dark:bg-slate-900 rounded-[26px] p-4 sm:p-5 border border-purple-200/80 dark:border-purple-900/60 shadow-sm hover:shadow-xl hover:-translate-y-0.5 transition-all flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300">
                        <Sparkles className="w-3 h-3" />
                        Economize {formatBRL(pricing.savings)}
                      </span>
                      <span className="text-[11px] font-black text-emerald-600 dark:text-emerald-400">
                        -{pricing.savingsPercent}%
                      </span>
                    </div>

                    <h3 className="font-extrabold text-base text-slate-900 dark:text-white leading-snug">
                      {combo.name}
                    </h3>
                    {combo.description && (
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {combo.description}
                      </p>
                    )}
                    <p className="text-xs font-semibold text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/70 px-3 py-2 rounded-xl border border-slate-100 dark:border-slate-800">
                      {itemsLabel}
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-3 pt-1">
                    <div>
                      <span className="text-[11px] text-slate-400 line-through block">
                        De {formatBRL(pricing.originalPrice)}
                      </span>
                      <span className="font-display font-black text-2xl text-slate-900 dark:text-white leading-none">
                        {formatBRL(pricing.comboPrice)}
                      </span>
                    </div>
                    <button
                      type="button"
                      disabled={!pricing.allInStock}
                      onClick={() => handleAddComboToCart(combo)}
                      style={{ backgroundColor: pricing.allInStock ? brandColor : "#94A3B8" }}
                      className="px-4 py-2.5 rounded-2xl text-white font-extrabold text-xs inline-flex items-center gap-1.5 shadow-md active:scale-95 transition disabled:opacity-60 disabled:cursor-not-allowed"
                    >
                      <Plus className="w-4 h-4 stroke-[2.5]" />
                      <span>{pricing.allInStock ? "Adicionar Kit" : "Indisponível"}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* 6. LISTAS DE PRODUTOS POR CATEGORIA (Grid Responsivo Editorial) */}
      <main className="max-w-6xl mx-auto px-4 sm:px-6 mt-12 space-y-12">
        {filteredProducts.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 rounded-[28px] p-12 text-center border border-slate-200/70 dark:border-slate-800 shadow-sm">
            <div className="w-14 h-14 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center mx-auto mb-3 text-slate-400">
              <Package className="w-7 h-7 stroke-[1.75]" />
            </div>
            <p className="text-sm font-extrabold text-slate-800 dark:text-slate-200">
              Nenhum produto encontrado.
            </p>
            <p className="text-xs text-slate-400 mt-1">
              Verifique o termo buscado ou limpe os filtros.
            </p>
          </div>
        ) : (
          categories.map((categoryName) => {
            const categoryItems = groupedProducts.get(categoryName) || [];
            if (categoryItems.length === 0) return null;

            const catIcon = getCategoryIcon(categoryName, categoryIconsMap[categoryName]);

            return (
              <section
                key={categoryName}
                id={`cat-section-${categoryName}`}
                className="scroll-mt-24"
              >
                {/* Cabeçalho da categoria com tipografia display */}
                <div className="flex items-end justify-between pb-3 border-b border-slate-300/60 dark:border-slate-800 mb-5">
                  <div className="flex items-center gap-2.5">
                    <span className="text-xl">{catIcon.emoji}</span>
                    <h2 className="font-display font-black text-2xl sm:text-3xl text-slate-900 dark:text-white uppercase tracking-tight leading-none">
                      {categoryName}
                    </h2>
                  </div>
                  <span className="text-[11px] font-black text-slate-400 uppercase tracking-widest">
                    {categoryItems.length}{" "}
                    {categoryItems.length === 1 ? "ITEM" : "ITENS"}
                  </span>
                </div>

                {/* Grade responsiva: 2 cols no celular, 3 no tablet, 4 no desktop */}
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5">
                  {categoryItems.map((p, idx) => (
                    <StoreProductCard
                      key={p.id}
                      product={p}
                      index={idx}
                      brandColor={brandColor}
                      isDark={isDark}
                      onInspect={(item) => {
                        setSelectedProductDetails(item);
                        setModalQty(1);
                      }}
                      onAdd={(item) => addToCart(item)}
                    />
                  ))}
                </div>
              </section>
            );
          })
        )}
      </main>

      {/* 7. BOTÃO FLUTUANTE DE SACOLA (Dock Island) */}
      {totalItems > 0 && (
        <div className="fixed bottom-4 inset-x-4 z-40 max-w-lg mx-auto animate-in slide-in-from-bottom-4 duration-200">
          <button
            onClick={() => setCartOpen(true)}
            className="w-full bg-slate-900/95 dark:bg-slate-800/95 hover:bg-slate-900 backdrop-blur-xl border border-slate-800 text-white px-5 py-4 rounded-[26px] shadow-2xl shadow-slate-900/30 flex items-center justify-between hover:-translate-y-0.5 active:scale-[0.98] transition-all duration-150 ring-1 ring-white/10"
          >
            <div className="flex items-center gap-3.5">
              <div
                style={{ backgroundColor: brandColor }}
                className="relative text-white w-10 h-10 rounded-2xl flex items-center justify-center font-black text-sm shadow-md"
              >
                {totalItems}
              </div>
              <div className="text-left">
                <p className="text-sm font-black leading-none">Ver sacola</p>
                <p className="text-[11px] text-slate-400 mt-1 font-medium">
                  {deliveryType === "retirada" ? "Retirada no balcão" : "Entrega em domicílio"}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1.5 font-black text-base sm:text-lg">
              {formatBRL(finalTotalPrice)}
              <ChevronRight className="w-5 h-5 text-white/80" />
            </div>
          </button>
        </div>
      )}

      {/* 8. MODAL DE DETALHES DO PRODUTO (Estilo "MAKE IT YOURS") */}
      <StoreProductModal
        product={selectedProductDetails}
        qty={modalQty}
        isDark={isDark}
        onChangeQty={setModalQty}
        onClose={() => setSelectedProductDetails(null)}
        onAdd={(prod, q) => addToCart(prod, q)}
      />

      {/* MODAL DE CÁLCULO DE FRETE POR CEP NO CABEÇALHO */}
      {freightModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150">
          <div className="bg-white dark:bg-slate-900 w-full max-w-sm rounded-[28px] p-6 shadow-2xl border border-slate-100 dark:border-slate-800 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Truck className="w-5 h-5 text-emerald-600" />
                <h3 className="font-black text-lg text-slate-900 dark:text-white">
                  Calcular Frete
                </h3>
              </div>
              <button
                onClick={() => setFreightModalOpen(false)}
                className="p-1 rounded-full text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed font-medium">
              Informe seu CEP para calcular a taxa de entrega e o prazo estimado para o seu endereço:
            </p>

            <div className="flex gap-2">
              <input
                type="text"
                placeholder="00000-000"
                value={modalCepInput}
                maxLength={9}
                onChange={(e) => setModalCepInput(formatCep(e.target.value))}
                className="flex-1 px-4 py-3 bg-slate-50 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 rounded-2xl text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
              <button
                type="button"
                onClick={() => handleLookupCep(modalCepInput, true)}
                disabled={loadingFreight}
                style={{ backgroundColor: brandColor }}
                className="px-4 py-3 text-white rounded-2xl font-black text-xs shrink-0 active:scale-95 transition"
              >
                {loadingFreight ? "Buscando..." : "Calcular"}
              </button>
            </div>

            {modalFreightResult && (
              <div
                className={`p-4 rounded-2xl text-xs space-y-1.5 border ${
                  modalFreightResult.found
                    ? "bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200 text-emerald-900 dark:text-emerald-300"
                    : "bg-rose-50 dark:bg-rose-950/60 border-rose-200 text-rose-900 dark:text-rose-300"
                }`}
              >
                {modalFreightResult.found ? (
                  <>
                    <div className="flex items-center justify-between font-black text-sm">
                      <span>Taxa de Entrega:</span>
                      <span>{formatBRL(modalFreightResult.fee)}</span>
                    </div>
                    {modalFreightResult.estimate && (
                      <p className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                        ⏱️ Prazo estimado: {modalFreightResult.estimate}
                      </p>
                    )}
                    {modalFreightResult.matchedName && (
                      <p className="text-[11px] text-slate-600 dark:text-slate-400">
                        📍 Região: {modalFreightResult.matchedName}
                      </p>
                    )}
                  </>
                ) : (
                  <p className="font-bold flex items-center gap-1.5">
                    <AlertCircle className="w-4 h-4 shrink-0 text-rose-500" />
                    <span>{modalFreightResult.message || "Não entregamos nesse endereço ou região."}</span>
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      )}
      {cartOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-900 w-full sm:max-w-lg max-h-[92vh] rounded-t-[36px] sm:rounded-[36px] flex flex-col overflow-hidden shadow-2xl border border-slate-100 dark:border-slate-800 ring-1 ring-black/10">
            <div className="pt-3 pb-1 flex justify-center sm:hidden">
              <div className="w-12 h-1 bg-slate-200 dark:bg-slate-700 rounded-full" />
            </div>

            <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div
                  style={{ backgroundColor: `${brandColor}20`, color: brandColor }}
                  className="w-9 h-9 rounded-xl flex items-center justify-center"
                >
                  <ShoppingBag className="w-5 h-5 stroke-[2]" />
                </div>
                <div>
                  <h2 className="font-black text-lg text-slate-900 dark:text-white leading-none">
                    Sua Sacola
                  </h2>
                  <p className="text-xs text-slate-400 font-medium mt-1">
                    Revise seus itens e finalize o pedido
                  </p>
                </div>
              </div>
              <button
                onClick={() => setCartOpen(false)}
                className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-full transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5">
              {repeatWarnings.length > 0 && (
                <div className="p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-black flex items-center gap-1.5">
                      <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                      Revise seu pedido antes de enviar:
                    </span>
                    <button
                      type="button"
                      onClick={() => setRepeatWarnings([])}
                      className="text-[11px] font-bold underline"
                    >
                      Entendi
                    </button>
                  </div>
                  <ul className="list-disc list-inside space-y-0.5 text-[11px]">
                    {repeatWarnings.map((w, idx) => (
                      <li key={idx}>{w}</li>
                    ))}
                  </ul>
                </div>
              )}
              {/* Lista de Itens no Carrinho */}
              <div className="space-y-2.5">
                {cart.length === 0 ? (
                  <p className="text-center text-xs text-slate-400 py-6 font-semibold">
                    Sua sacola está vazia. Adicione itens para continuar!
                  </p>
                ) : (
                  cart.map(({ product, qty }) => (
                    <div
                      key={product.id}
                      className="flex items-center justify-between bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 p-3.5 rounded-2xl shadow-xs"
                    >
                      <div className="min-w-0 pr-3">
                        <p className="font-extrabold text-sm text-slate-900 dark:text-slate-100 truncate">
                          {product.name}
                        </p>
                        <p
                          style={{ color: brandColor }}
                          className="text-xs font-black mt-0.5"
                        >
                          {formatBRL(product.price * qty)}
                        </p>
                      </div>
                      <div className="flex items-center bg-white dark:bg-slate-700 border border-slate-200/80 dark:border-slate-600 rounded-xl p-0.5 gap-1 shadow-xs">
                        <button
                          onClick={() => updateQty(product.id, -1)}
                          className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-slate-100 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 active:scale-90 transition"
                        >
                          <Minus className="w-3.5 h-3.5 stroke-[2]" />
                        </button>
                        <span className="text-xs font-black w-5 text-center text-slate-900 dark:text-white">
                          {qty}
                        </span>
                        <button
                          onClick={() => addToCart(product)}
                          className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-slate-100 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 active:scale-90 transition"
                        >
                          <Plus className="w-3.5 h-3.5 stroke-[2]" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Seletor Entrega x Retirada no Checkout */}
              <div className="space-y-2">
                <label className="text-xs font-black uppercase tracking-wider text-slate-400">
                  Modalidade de Recebimento
                </label>
                <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 dark:bg-slate-800 rounded-2xl">
                  <button
                    onClick={() => setDeliveryType("entrega")}
                    className={`py-2.5 rounded-xl text-xs font-black uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all ${
                      deliveryType === "entrega"
                        ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm"
                        : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-300"
                    }`}
                  >
                    <Bike className="w-3.5 h-3.5" /> Entrega
                  </button>
                  <button
                    onClick={() => setDeliveryType("retirada")}
                    className={`py-2.5 rounded-xl text-xs font-black uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all ${
                      deliveryType === "retirada"
                        ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm"
                        : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-300"
                    }`}
                  >
                    <StoreIcon className="w-3.5 h-3.5" /> Retirar na loja
                  </button>
                </div>
              </div>

              {/* Identificação do Cliente (Login Obrigatório) */}
              <div className="space-y-2">
                <label className="text-xs font-black uppercase tracking-wider text-slate-400">
                  Identificação do Cliente
                </label>
                {customerUser ? (
                  <div className="p-3.5 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200/80 dark:border-emerald-800/60 rounded-2xl flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <div
                        style={{ backgroundColor: `${brandColor}20`, color: brandColor }}
                        className="w-9 h-9 rounded-xl flex items-center justify-center font-black text-xs"
                      >
                        {customerUser.name.slice(0, 1).toUpperCase()}
                      </div>
                      <div>
                        <p className="text-xs font-black text-slate-900 dark:text-white leading-tight">
                          {customerUser.name}
                        </p>
                        <p className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                          {formatPhoneBR(customerUser.phone)}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setAuthPromptMessage(undefined);
                        setAuthModalMode("login");
                        setShowAuthModal(true);
                      }}
                      className="text-[11px] font-bold text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 underline"
                    >
                      Trocar conta
                    </button>
                  </div>
                ) : (
                  <div className="p-4 bg-gradient-to-br from-amber-50 to-orange-50 dark:from-amber-950/40 dark:to-orange-950/40 border-2 border-amber-200/80 dark:border-amber-800/60 rounded-2xl space-y-2.5">
                    <div className="flex items-center gap-2 text-amber-800 dark:text-amber-200 font-black text-xs uppercase tracking-wide">
                      <Lock className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                      <span>Login Obrigatório para Comprar</span>
                    </div>
                    <p className="text-xs text-amber-900 dark:text-amber-300 leading-snug font-medium">
                      Para finalizar seu pedido e acompanhar suas compras, você precisa entrar ou se cadastrar com seu celular e senha.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setAuthPromptMessage(
                          "Para finalizar seu pedido, entre com seu celular e senha ou crie sua conta em 10 segundos!"
                        );
                        setAuthModalMode("login");
                        setShowAuthModal(true);
                      }}
                      style={{ backgroundColor: brandColor }}
                      className="w-full py-2.5 px-3 rounded-xl text-white font-black text-xs flex items-center justify-center gap-1.5 shadow-sm active:scale-95 transition"
                    >
                      <User className="w-3.5 h-3.5" />
                      <span>Entrar ou Cadastrar Agora</span>
                    </button>
                  </div>
                )}
              </div>

              {/* Endereço de Entrega (se for Entrega) */}
              {deliveryType === "entrega" && (
                <div className="space-y-3">
                  <label className="text-xs font-black uppercase tracking-wider text-slate-400">
                    Endereço para entrega
                  </label>

                  {/* Campo de CEP com máscara e busca automática */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold text-slate-500">
                        Calcular frete por CEP
                      </span>
                      {loadingCheckoutCep && (
                        <span className="text-[10px] text-emerald-600 font-bold animate-pulse">
                          Buscando endereço...
                        </span>
                      )}
                    </div>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        placeholder="00000-000"
                        value={cepInput}
                        maxLength={9}
                        onChange={(e) => {
                          const formatted = formatCep(e.target.value);
                          setCepInput(formatted);
                          if (cleanCep(formatted).length === 8) {
                            handleLookupCep(formatted, false);
                          }
                        }}
                        className="flex-1 px-4 py-3 bg-slate-50 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700 rounded-2xl text-xs sm:text-sm font-semibold text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                      <button
                        type="button"
                        onClick={() => handleLookupCep(cepInput, false)}
                        disabled={loadingCheckoutCep}
                        className="px-4 py-3 bg-slate-900 hover:bg-slate-800 text-white rounded-2xl font-bold text-xs shrink-0 active:scale-95 transition"
                      >
                        Buscar
                      </button>
                    </div>

                    {/* Feedback do Frete calculado ou erro */}
                    {checkoutFreightResult && checkoutFreightResult.found && (
                      <div className="p-2.5 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800/60 rounded-xl flex items-center justify-between text-xs text-emerald-800 dark:text-emerald-300">
                        <span className="font-semibold">
                          Frete: {formatBRL(checkoutFreightResult.fee)} ({checkoutFreightResult.estimate || "30-50 min"})
                        </span>
                        <span className="text-[10px] uppercase font-bold text-emerald-600 bg-white dark:bg-slate-900 px-2 py-0.5 rounded-md border border-emerald-200">
                          {checkoutFreightResult.ruleType === "neighborhood" ? "Bairro Atendido" : "Faixa CEP"}
                        </span>
                      </div>
                    )}

                    {freightError && (
                      <div className="p-2.5 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800/60 rounded-xl text-xs text-rose-700 dark:text-rose-300 flex items-center gap-1.5 font-medium">
                        <AlertCircle className="w-4 h-4 shrink-0 text-rose-500" />
                        <span>{freightError}</span>
                      </div>
                    )}
                  </div>

                  {/* Seleção de Bairro se houver bairros cadastrados */}
                  {neighborhoods.filter((n) => n.active).length > 0 && (
                    <div className="space-y-1">
                      <span className="text-[11px] font-bold text-slate-500">
                        Ou selecione seu bairro atendido:
                      </span>
                      <select
                        value={selectedNeighborhood}
                        onChange={(e) => {
                          const val = e.target.value;
                          setSelectedNeighborhood(val);
                          const found = neighborhoods.find((n) => n.name === val);
                          if (found) {
                            setCalculatedFreight(Number(found.fee));
                            setFreightError(null);
                            setCheckoutFreightResult({
                              found: true,
                              fee: Number(found.fee),
                              estimate: found.estimate,
                              ruleType: "neighborhood",
                            });
                          }
                        }}
                        className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700 rounded-2xl text-xs sm:text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      >
                        <option value="">Selecione seu bairro atendido *</option>
                        {neighborhoods
                          .filter((n) => n.active)
                          .map((n) => (
                            <option key={n.id} value={n.name}>
                              {n.name} — Frete {formatBRL(n.fee)} {n.estimate ? `(${n.estimate})` : ""}
                            </option>
                          ))}
                      </select>
                    </div>
                  )}

                  <input
                    type="text"
                    placeholder="Rua / Avenida *"
                    value={addressStreet}
                    onChange={(e) => setAddressStreet(e.target.value)}
                    className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700 rounded-2xl text-xs sm:text-sm font-semibold text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none"
                  />

                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      placeholder="Número *"
                      value={addressNumber}
                      onChange={(e) => setAddressNumber(e.target.value)}
                      className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700 rounded-2xl text-xs sm:text-sm font-semibold text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none"
                    />
                    <input
                      type="text"
                      placeholder="Complemento"
                      value={addressComp}
                      onChange={(e) => setAddressComp(e.target.value)}
                      className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700 rounded-2xl text-xs sm:text-sm font-semibold text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none"
                    />
                  </div>
                </div>
              )}

              {/* Forma de Pagamento */}
              <div className="space-y-2">
                <label className="text-xs font-black uppercase tracking-wider text-slate-400">
                  Como vai pagar?
                </label>
                <div className="grid grid-cols-2 gap-2.5">
                  {PAYMENT_OPTIONS.map((opt) => {
                    const Icon = opt.icon;
                    const selected = paymentMethod === opt.id;
                    const isFiadoOpt = opt.id === "Fiado";
                    const fiadoLocked = Boolean(
                      isFiadoOpt && fiadoCreditCheck && !fiadoCreditCheck.allowed
                    );
                    const hasLimitInfo = Boolean(
                      isFiadoOpt && customerUser && Number(customerUser.credit_limit || 0) > 0
                    );
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setPaymentMethod(opt.id)}
                        style={{
                          borderColor: selected
                            ? fiadoLocked
                              ? "#E11D48"
                              : brandColor
                            : undefined,
                        }}
                        className={`p-3 rounded-2xl border-2 text-left transition-all duration-150 active:scale-[0.98] ${
                          selected
                            ? "bg-slate-50 dark:bg-slate-800 shadow-sm"
                            : "border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40"
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <Icon
                            style={{
                              color: selected
                                ? fiadoLocked
                                  ? "#E11D48"
                                  : brandColor
                                : undefined,
                            }}
                            className={`w-5 h-5 stroke-[2] ${
                              selected ? "" : "text-slate-400"
                            }`}
                          />
                          {fiadoLocked ? (
                            <span className="text-[9px] font-black bg-rose-100 text-rose-700 px-2 py-0.5 rounded-full border border-rose-200 inline-flex items-center gap-0.5">
                              <Lock className="w-2.5 h-2.5" />
                              Travado
                            </span>
                          ) : opt.highlight ? (
                            <span className="text-[9px] font-black bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 px-2 py-0.5 rounded-full border border-amber-200">
                              Popular
                            </span>
                          ) : null}
                        </div>
                        <p className="font-black text-xs sm:text-sm text-slate-900 dark:text-white mt-1.5">
                          {opt.label}
                        </p>
                        <p className="text-[10px] text-slate-400 font-medium">
                          {hasLimitInfo
                            ? `Disp: ${formatBRL(
                                Math.max(
                                  0,
                                  Number(customerUser!.credit_limit) -
                                    Number(customerUser!.balance || 0)
                                )
                              )}`
                            : opt.desc}
                        </p>
                      </button>
                    );
                  })}
                </div>

                {paymentMethod === "Fiado" &&
                  fiadoCreditCheck &&
                  !fiadoCreditCheck.allowed && (
                    <div className="p-3 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300 space-y-1">
                      <p className="font-extrabold flex items-center gap-1.5">
                        <Lock className="w-3.5 h-3.5 shrink-0" />
                        <span>Fiado indisponível para este pedido</span>
                      </p>
                      <p className="text-[11px] leading-snug">{fiadoCreditCheck.reason}</p>
                    </div>
                  )}
              </div>

              {/* Cupom de Desconto & Fidelidade */}
              <div className="space-y-2.5">
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Tag className="w-3.5 h-3.5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      placeholder="Cupom de desconto (se tiver)"
                      value={couponInput}
                      onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                      className="w-full pl-9 pr-3 py-2.5 bg-slate-50 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700 rounded-2xl text-xs font-bold uppercase text-slate-900 dark:text-white placeholder:normal-case placeholder:font-medium placeholder:text-slate-400 focus:outline-none"
                    />
                  </div>
                  {appliedCoupon ? (
                    <button
                      type="button"
                      onClick={() => {
                        setAppliedCoupon(null);
                        setCouponInput("");
                        setCouponError(null);
                      }}
                      className="px-3.5 py-2.5 bg-rose-50 text-rose-700 border border-rose-200 rounded-2xl text-xs font-extrabold shrink-0"
                    >
                      Remover
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={validatingCoupon || !couponInput.trim()}
                      onClick={handleApplyCoupon}
                      className="px-4 py-2.5 bg-slate-900 dark:bg-slate-700 text-white rounded-2xl text-xs font-extrabold shrink-0 disabled:opacity-40"
                    >
                      {validatingCoupon ? "..." : "Aplicar"}
                    </button>
                  )}
                </div>

                {couponError && (
                  <p className="text-[11px] font-bold text-rose-600 px-1">{couponError}</p>
                )}

                {appliedCoupon && (
                  <p className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 px-1">
                    ✅ Cupom {appliedCoupon.code} aplicado (-{formatBRL(couponDiscountAmount)})
                  </p>
                )}

                {customerUser && loyaltyConfig?.enabled && (
                  <div className="p-3 rounded-2xl bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-800/60 flex items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2 min-w-0">
                      <Award className="w-4 h-4 text-amber-500 shrink-0" />
                      <span className="font-bold text-slate-800 dark:text-slate-200 truncate">
                        Fidelidade: {customerPoints}/{loyaltyConfig.targetOrders} carimbos
                      </span>
                    </div>
                    {customerPoints >= loyaltyConfig.targetOrders ? (
                      <button
                        type="button"
                        onClick={() => setRedeemLoyalty((prev) => !prev)}
                        className={`px-3 py-1.5 rounded-xl font-black text-[11px] shrink-0 transition ${
                          redeemLoyalty
                            ? "bg-emerald-600 text-white"
                            : "bg-amber-400 text-slate-950"
                        }`}
                      >
                        {redeemLoyalty
                          ? `Resgatado (-${formatBRL(loyaltyConfig.rewardAmount)})`
                          : `Usar Prêmio ${formatBRL(loyaltyConfig.rewardAmount)}`}
                      </button>
                    ) : (
                      <span className="text-[10px] font-bold text-amber-700 dark:text-amber-300 shrink-0">
                        +1 neste pedido
                      </span>
                    )}
                  </div>
                )}
              </div>

              {/* Observações */}
              <textarea
                placeholder="Observações do pedido (ex: sem cebola, ponto da carne, troco para 50...)"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={2}
                className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700 rounded-2xl text-xs sm:text-sm font-semibold text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none"
              />

              {/* Resumo de Valores */}
              <div className="bg-slate-50 dark:bg-slate-800/50 p-3.5 rounded-2xl border border-slate-100 dark:border-slate-800 space-y-1 text-xs">
                <div className="flex justify-between text-slate-500">
                  <span>Subtotal</span>
                  <span className="font-bold">{formatBRL(subtotalPrice)}</span>
                </div>
                <div className="flex justify-between text-slate-500">
                  <span>Frete</span>
                  <span className="font-bold">
                    {deliveryType === "retirada"
                      ? "Grátis (Retirada)"
                      : formatBRL(deliveryCost)}
                  </span>
                </div>
                {comboDiscountAmount > 0 && (
                  <div className="flex justify-between text-purple-600 dark:text-purple-400 font-bold">
                    <span>
                      Desconto Kit/Combo (
                      {comboCalc.appliedCombos
                        .map((c) => `${c.count > 1 ? `${c.count}x ` : ""}${c.comboName}`)
                        .join(", ")}
                      )
                    </span>
                    <span>-{formatBRL(comboDiscountAmount)}</span>
                  </div>
                )}
                {couponDiscountAmount > 0 && (
                  <div className="flex justify-between text-emerald-600 font-bold">
                    <span>Desconto Cupom ({appliedCoupon?.code})</span>
                    <span>-{formatBRL(couponDiscountAmount)}</span>
                  </div>
                )}
                {loyaltyDiscountAmount > 0 && (
                  <div className="flex justify-between text-amber-600 font-bold">
                    <span>Prêmio Fidelidade</span>
                    <span>-{formatBRL(loyaltyDiscountAmount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-sm font-black text-slate-900 dark:text-white pt-1 border-t border-slate-200 dark:border-slate-700">
                  <span>Total</span>
                  <span style={{ color: brandColor }}>{formatBRL(finalTotalPrice)}</span>
                </div>
              </div>
            </div>

            <div className="p-4 sm:p-5 border-t border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-lg">
              {customerUser ? (
                <button
                  onClick={handleWhatsAppCheckout}
                  disabled={
                    !isOpen ||
                    cart.length === 0 ||
                    submittingOrder ||
                    (paymentMethod === "Fiado" &&
                      Boolean(fiadoCreditCheck && !fiadoCreditCheck.allowed))
                  }
                  style={{
                    backgroundColor:
                      !isOpen ||
                      (paymentMethod === "Fiado" &&
                        Boolean(fiadoCreditCheck && !fiadoCreditCheck.allowed))
                        ? "#94A3B8"
                        : brandColor,
                  }}
                  className={`w-full hover:opacity-95 hover:shadow-xl active:scale-[0.98] text-white py-4 px-4 rounded-2xl font-black text-sm sm:text-base shadow-lg shadow-black/15 flex items-center justify-center gap-2.5 transition-all duration-150 ${
                    !isOpen || cart.length === 0 || submittingOrder ? "cursor-not-allowed opacity-60 shadow-none" : ""
                  }`}
                >
                  {submittingOrder ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" />
                      <span>Registrando Pedido...</span>
                    </>
                  ) : (
                    <>
                      <Check className="w-5 h-5 stroke-[2.5]" />
                      <span>
                        {isOpen
                          ? `Finalizar Pedido • ${formatBRL(finalTotalPrice)}`
                          : "Loja Fechada no Momento"}
                      </span>
                    </>
                  )}
                </button>
              ) : (
                <button
                  onClick={() => {
                    setAuthPromptMessage(
                      "Para finalizar seu pedido, entre com seu celular e senha ou crie sua conta em 10 segundos!"
                    );
                    setAuthModalMode("login");
                    setShowAuthModal(true);
                  }}
                  style={{ backgroundColor: brandColor }}
                  className="w-full hover:opacity-95 hover:shadow-xl active:scale-[0.98] text-white py-4 px-4 rounded-2xl font-black text-sm sm:text-base shadow-lg shadow-black/15 flex items-center justify-center gap-2.5 transition-all duration-150"
                >
                  <Lock className="w-5 h-5 stroke-[2]" />
                  <span>Entrar / Cadastrar para Pedir • {formatBRL(finalTotalPrice)}</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* MODAL DE LOGIN / CADASTRO DE CLIENTE */}
      {showAuthModal && store && (
        <StoreCustomerAuthModal
          isOpen={showAuthModal}
          onClose={() => setShowAuthModal(false)}
          storeId={store.id}
          storeName={store.name}
          brandColor={brandColor}
          initialMode={authModalMode}
          promptMessage={authPromptMessage}
          onSuccess={(cust) => {
            setCustomerUser(cust);
            setCustomerName(cust.name);
            setCustomerPhone(cust.phone);
            showToast(`Olá, ${cust.name.split(" ")[0]}! Você está conectado.`);
          }}
        />
      )}

      {/* MODAL DE HISTÓRICO DE COMPRAS DO CLIENTE */}
      {showOrdersModal && customerUser && store && (
        <StoreCustomerOrdersModal
          isOpen={showOrdersModal}
          onClose={() => setShowOrdersModal(false)}
          customer={customerUser}
          storeId={store.id}
          storeName={store.name}
          brandColor={brandColor}
          onLogout={() => {
            try {
              localStorage.removeItem(`meufiadim_customer_${store.id}`);
            } catch {}
            setCustomerUser(null);
            setShowOrdersModal(false);
            showToast("Você saiu da sua conta com sucesso.");
          }}
          onNewOrderClick={() => {
            setShowOrdersModal(false);
            const el = document.getElementById("search-input");
            if (el) el.focus();
          }}
          onRepeatOrder={(oldItems) => {
            if (!isOpen) {
              showToast("Esta loja está fechada no momento para novos pedidos.");
              return;
            }
            const nextCart: { product: Product; qty: number }[] = [];
            const warnings: string[] = [];
            for (const oldItem of oldItems || []) {
              const label = oldItem.name || "Produto";
              let found = oldItem.id
                ? products.find((p) => p.id === oldItem.id)
                : undefined;
              if (!found && oldItem.name) {
                const q = String(oldItem.name).toLowerCase().trim();
                found = products.find((p) => p.name.toLowerCase() === q);
              }
              if (!found) {
                warnings.push(`"${label}" não está mais disponível no cardápio.`);
                continue;
              }
              const currentStock = Number(found.stock || 0);
              if (currentStock <= 0) {
                warnings.push(`"${found.name}" está esgotado no momento.`);
                continue;
              }
              const requestedQty = Math.max(1, Number(oldItem.qty || 1));
              const finalQty = Math.min(requestedQty, currentStock);
              if (finalQty < requestedQty) {
                warnings.push(
                  `"${found.name}": ajustado de ${requestedQty}x para ${finalQty}x (estoque atual).`
                );
              }
              if (
                oldItem.price !== undefined &&
                Math.abs(Number(oldItem.price) - Number(found.price)) > 0.009
              ) {
                warnings.push(
                  `"${found.name}" mudou de ${formatBRL(Number(oldItem.price))} para ${formatBRL(
                    Number(found.price)
                  )}.`
                );
              }
              nextCart.push({ product: found, qty: finalQty });
            }
            if (nextCart.length === 0) {
              showToast("Os itens deste pedido estão indisponíveis no momento.");
              return;
            }
            setRepeatWarnings(warnings);
            setCart(nextCart);
            setCartOpen(true);
            showToast(
              warnings.length > 0
                ? "Pedido carregado — confira as alterações na sacola!"
                : "Itens do pedido anterior colocados na sacola!"
            );
          }}
        />
      )}

      {/* MODAL DE PEDIDO CONFIRMADO AUTOMATICAMENTE VIA BAILEYS */}
      {orderSuccessInfo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-100 dark:border-slate-800 p-6 text-center space-y-4 animate-in zoom-in-95 duration-200">
            <div className="w-16 h-16 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto shadow-inner">
              <Check className="w-8 h-8 stroke-[3]" />
            </div>

            <div className="space-y-1">
              <h2 className="text-xl font-black text-slate-900 dark:text-white">
                Pedido Confirmado!
              </h2>
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Valor total: <strong className="text-slate-800 dark:text-white">{formatBRL(orderSuccessInfo.total)}</strong> • {orderSuccessInfo.paymentMethod}
              </p>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 space-y-2 text-left text-xs">
              <div className="flex items-center gap-2">
                <span className={`w-2 h-2 rounded-full shrink-0 ${orderSuccessInfo.merchantNotified ? "bg-emerald-500" : "bg-amber-500"}`} />
                <span className="font-semibold text-slate-700 dark:text-slate-200">
                  {orderSuccessInfo.merchantNotified
                    ? "O lojista já foi notificado automaticamente no WhatsApp!"
                    : "Pedido salvo no sistema da loja!"}
                </span>
              </div>
              {orderSuccessInfo.customerNotified && (
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                  <span className="font-semibold text-slate-700 dark:text-slate-200">
                    Enviamos a confirmação e o resumo para o seu WhatsApp.
                  </span>
                </div>
              )}
            </div>

            {orderSuccessInfo.pixCopiaECola && (
              <div className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/70 text-left space-y-2">
                <div className="flex items-center justify-between text-xs font-black text-emerald-900 dark:text-emerald-200">
                  <span className="flex items-center gap-1.5">
                    <QrCode className="w-4 h-4 text-emerald-600" />
                    Pague agora via Pix Copia e Cola
                  </span>
                  <span>{formatBRL(orderSuccessInfo.total)}</span>
                </div>
                <p className="text-[10px] font-mono text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-900 p-2 rounded-xl border border-emerald-100 dark:border-emerald-900 break-all line-clamp-2">
                  {orderSuccessInfo.pixCopiaECola}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    try {
                      navigator.clipboard.writeText(orderSuccessInfo.pixCopiaECola!);
                      setCopiedSuccessPix(true);
                      setTimeout(() => setCopiedSuccessPix(false), 2500);
                    } catch {}
                  }}
                  className="w-full py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs flex items-center justify-center gap-1.5 transition active:scale-[0.98]"
                >
                  {copiedSuccessPix ? (
                    <>
                      <Check className="w-4 h-4" />
                      <span>Código Pix Copiado!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4" />
                      <span>Copiar Código Pix</span>
                    </>
                  )}
                </button>
              </div>
            )}

            {store && customerUser && isBrowserPushSupported() && (
              <button
                type="button"
                disabled={enablingSuccessPush || successPushEnabled}
                onClick={async () => {
                  setEnablingSuccessPush(true);
                  try {
                    const res = await subscribeBrowserPush({
                      storeId: store.id,
                      role: "customer",
                      customerId: customerUser.id,
                    });
                    if (res.ok) {
                      setSuccessPushEnabled(true);
                      try {
                        localStorage.setItem(
                          `meufiadim_cust_push_${store.id}_${customerUser.id}`,
                          "1"
                        );
                      } catch {}
                      showToast("Alertas em tempo real ativados neste aparelho!");
                    } else if (res.reason) {
                      showToast(res.reason);
                    }
                  } finally {
                    setEnablingSuccessPush(false);
                  }
                }}
                className="w-full py-2.5 px-3 rounded-2xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold text-xs flex items-center justify-center gap-1.5 transition active:scale-95"
              >
                <BellRing className="w-3.5 h-3.5 text-emerald-600" />
                <span>
                  {enablingSuccessPush
                    ? "Ativando avisos..."
                    : successPushEnabled
                    ? "Avisos push ativados! ✓"
                    : "Receber alerta push quando o pedido sair"}
                </span>
              </button>
            )}

            {!orderSuccessInfo.merchantNotified && orderSuccessInfo.whatsappFallbackUrl && (
              <a
                href={orderSuccessInfo.whatsappFallbackUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-3 px-4 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs flex items-center justify-center gap-2 shadow-md transition"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Enviar comprovante no WhatsApp da loja</span>
              </a>
            )}

            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => {
                  setOrderSuccessInfo(null);
                  setShowOrdersModal(true);
                }}
                className="py-3 px-4 rounded-2xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-white font-black text-xs transition active:scale-95"
              >
                Ver Meus Pedidos
              </button>
              <button
                type="button"
                onClick={() => setOrderSuccessInfo(null)}
                style={{ backgroundColor: brandColor }}
                className="py-3 px-4 rounded-2xl text-white font-black text-xs shadow-md hover:opacity-95 transition active:scale-95"
              >
                Continuar na Loja
              </button>
            </div>
          </div>
        </div>
      )}

      {store && store.status === "active" && (
        <StoreSellerChatWidget
          storeId={store.id}
          storeSlug={store.slug}
          storeName={store.name}
          brandColor={brandColor}
          customerId={customerUser?.id || null}
          hasFloatingCartBar={totalItems > 0}
          onCartActions={(actions) => {
            actions.forEach((act) => {
              if (act.type === "add_to_cart") {
                const found = products.find((p) => p.id === act.productId);
                if (found) {
                  addToCart(found, act.qty || 1);
                }
              }
            });
          }}
          onOrderCreated={() => {
            setCart([]);
            showToast("Pedido registrado pelo Vendedor IA!");
          }}
        />
      )}

      {/* RODAPÉ DE IMPACTO (Nome gigante colorido) */}
      <div className={totalItems > 0 ? "pb-24 bg-[#0A0B0F]" : ""}>
        <StoreImpactFooter
          storeName={store.name}
          whatsapp={store.whatsapp}
          isOpen={isOpen}
          deliveryTime={deliveryTime}
        />
      </div>
    </div>
  );
}
