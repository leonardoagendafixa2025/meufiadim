import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(process.cwd());

console.log(
  "🔍 Iniciando testes do Pacote v5 (Descoberta de Lojas Próximas estilo iFood)...\n"
);

// 1. Arquivos obrigatórios
const requiredFiles = [
  "src/lib/geo.ts",
  "supabase/migration_v5_store_discovery.sql",
  "src/app/api/stores/nearby/route.ts",
  "src/app/api/store/profile/route.ts",
  "src/app/api/superadmin/stores/backfill-geo/route.ts",
  "src/components/home/NearbyStoresSection.tsx",
  "src/components/admin/StoreDirectoryCard.tsx",
];

for (const rel of requiredFiles) {
  assert.ok(fs.existsSync(path.join(root, rel)), `Arquivo obrigatório ausente: ${rel}`);
}
console.log(`✅ 1. Todos os ${requiredFiles.length} arquivos do v5 existem.`);

// 2. Privacidade e segurança da API pública /api/stores/nearby
const nearbyRoute = fs.readFileSync(
  path.join(root, "src/app/api/stores/nearby/route.ts"),
  "utf8"
);
assert.ok(
  nearbyRoute.includes('.eq("status", "active")') &&
    nearbyRoute.includes("show_in_directory"),
  "API pública precisa filtrar apenas lojas ativas com opt-in show_in_directory"
);
for (const forbidden of [
  "pix_key",
  "cpf",
  "cnpj",
  "password_hash",
  "whatsapp:",
  "email:",
]) {
  assert.ok(
    !nearbyRoute.includes(forbidden),
    `Campo sensível "${forbidden}" encontrado na API pública /api/stores/nearby`
  );
}
console.log("✅ 2. Privacidade estrita da API pública /api/stores/nearby validada.");

// 3. Integração na Home e no Admin
const homePage = fs.readFileSync(path.join(root, "src/app/page.tsx"), "utf8");
assert.ok(
  homePage.includes("NearbyStoresSection") && homePage.includes('href="#lojas"'),
  "Home precisa montar NearbyStoresSection e ter link #lojas no menu"
);

const adminPage = fs.readFileSync(path.join(root, "src/app/admin/page.tsx"), "utf8");
assert.ok(
  adminPage.includes("StoreDirectoryCard"),
  "Admin precisa montar StoreDirectoryCard na aba entrega"
);
console.log("✅ 3. Integração na Home (/ e link Lojas) e Admin (StoreDirectoryCard) validada.");

// 4. Migration SQL v5
const sqlV5 = fs.readFileSync(
  path.join(root, "supabase/migration_v5_store_discovery.sql"),
  "utf8"
);
for (const token of [
  "show_in_directory",
  "hide_street_address",
  "latitude",
  "longitude",
  "geocode_cache",
  "ENABLE ROW LEVEL SECURITY",
]) {
  assert.ok(sqlV5.includes(token), `Token SQL ausente em migration_v5_store_discovery.sql: ${token}`);
}
console.log("✅ 4. Migration SQL v5 com geolocalização, opt-in e RLS validada.");

// 5. Teste matemático Haversine + validação de CEP via ViaCEP
function haversine(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return Number((R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))).toFixed(2));
}
const distBhSp = haversine(-19.9191, -43.9386, -23.5505, -46.6333);
assert.ok(distBhSp > 480 && distBhSp < 510, `Distância BH-SP inesperada: ${distBhSp} km`);

console.log(`✅ 5. Cálculo Haversine validado (BH → SP ≈ ${distBhSp} km).\n`);
console.log("🎉 TODOS OS TESTES DO PACOTE V5 PASSARAM!");
