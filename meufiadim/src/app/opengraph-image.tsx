import { ImageResponse } from "next/og";

export const runtime = "edge";

export const alt =
  "meufiadim — Vitrine online, caderninho de fiado e cobrança automática no WhatsApp com Pix direto na sua conta";

export const size = {
  width: 1200,
  height: 630,
};

export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "56px 64px",
          background:
            "linear-gradient(135deg, #020617 0%, #0F172A 58%, #064E3B 100%)",
          color: "#F8FAFC",
          fontFamily: "sans-serif",
          position: "relative",
        }}
      >
        {/* Top bar */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            width: "100%",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
            <div
              style={{
                width: "56px",
                height: "56px",
                borderRadius: "16px",
                background: "linear-gradient(135deg, #10B981 0%, #059669 100%)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "30px",
                fontWeight: 900,
                color: "#FFFFFF",
              }}
            >
              mf
            </div>
            <div
              style={{
                display: "flex",
                flexDirection: "column",
              }}
            >
              <span
                style={{
                  fontSize: "30px",
                  fontWeight: 900,
                  letterSpacing: "-0.03em",
                  color: "#FFFFFF",
                }}
              >
                meufiadim
              </span>
              <span
                style={{
                  fontSize: "16px",
                  color: "#6EE7B7",
                  fontWeight: 600,
                }}
              >
                Comércio local mais inteligente
              </span>
            </div>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              background: "rgba(245, 158, 11, 0.16)",
              border: "1px solid rgba(245, 158, 11, 0.45)",
              color: "#FCD34D",
              padding: "10px 20px",
              borderRadius: "999px",
              fontSize: "18px",
              fontWeight: 700,
            }}
          >
            R$ 0/mês · Sem CNPJ
          </div>
        </div>

        {/* Main headline */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "20px",
            maxWidth: "960px",
          }}
        >
          <div
            style={{
              fontSize: "62px",
              fontWeight: 900,
              lineHeight: 1.06,
              letterSpacing: "-0.03em",
              color: "#FFFFFF",
            }}
          >
            Sua vitrine, fiado digital e cobrança no WhatsApp em um só lugar.
          </div>
          <div
            style={{
              fontSize: "26px",
              lineHeight: 1.35,
              color: "#CBD5E1",
              fontWeight: 500,
            }}
          >
            Pedidos ao vivo, Vendedor IA 24h e Pix Copia e Cola caindo 100%
            direto na sua conta.
          </div>
        </div>

        {/* Bottom feature pills */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            width: "100%",
          }}
        >
          <div style={{ display: "flex", gap: "14px" }}>
            {[
              "Caderninho sem calote",
              "Pedidos ao vivo",
              "Vendedor IA 24h",
              "Pix direto na conta",
            ].map((label) => (
              <div
                key={label}
                style={{
                  display: "flex",
                  alignItems: "center",
                  background: "rgba(16, 185, 129, 0.14)",
                  border: "1px solid rgba(16, 185, 129, 0.35)",
                  color: "#A7F3D0",
                  padding: "10px 18px",
                  borderRadius: "12px",
                  fontSize: "18px",
                  fontWeight: 700,
                }}
              >
                {label}
              </div>
            ))}
          </div>
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
