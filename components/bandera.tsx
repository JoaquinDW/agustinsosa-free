import type { PaisTransferencia } from "@/lib/supabase"

// Banderas dibujadas en SVG: Windows no tiene emojis de banderas y muestra
// "AR" / "PY" en su lugar. Miden 1em de alto, así que siguen el tamaño de
// letra del contenedor igual que el emoji.
export function Bandera({
  pais,
  className,
}: {
  pais: PaisTransferencia
  className?: string
}) {
  return (
    <svg
      viewBox="0 0 30 20"
      width="1.4em"
      height="1em"
      aria-hidden="true"
      className={className}
      style={{ display: "inline-block", verticalAlign: "-0.125em", borderRadius: "0.12em" }}
    >
      {pais === "AR" ? (
        <>
          <rect width="30" height="20" fill="#74ACDF" />
          <rect y="6.67" width="30" height="6.66" fill="#fff" />
          <circle cx="15" cy="10" r="2.3" fill="#F6B40E" stroke="#85340A" strokeWidth="0.35" />
        </>
      ) : (
        <>
          <rect width="30" height="20" fill="#0038A8" />
          <rect width="30" height="13.33" fill="#fff" />
          <rect width="30" height="6.67" fill="#D52B1E" />
          <circle cx="15" cy="10" r="2.4" fill="#fff" stroke="#1C7A3A" strokeWidth="0.5" />
          <circle cx="15" cy="10" r="0.9" fill="#F6B40E" />
        </>
      )}
      <rect width="30" height="20" fill="none" stroke="rgba(0,0,0,.25)" strokeWidth="0.6" />
    </svg>
  )
}
