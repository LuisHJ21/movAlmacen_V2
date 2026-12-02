import type { ArticuloDisponible } from '@/interfaces/almacen.interface'
import { formatCount, formatQuantity, formatWeight, toSentenceCase } from '@/utils/format'
import { lineaArticulo, type CantidadArticulo } from '@/utils/transferencia'
import { lineWeight } from '@/utils/vale'

interface ArticulosResumenProps {
  articulos: ArticuloDisponible[]
  cantidades: Record<string, CantidadArticulo>
}

export function ArticulosResumen({ articulos, cantidades }: ArticulosResumenProps) {
  const lineas = articulos.map((a) => ({ articulo: a, cantidad: cantidades[a.codigo], peso: lineWeight(lineaArticulo(a, cantidades[a.codigo])) }))
  const total = lineas.reduce((sum, l) => sum + l.peso, 0)
  const bultos = lineas.reduce((sum, l) => sum + l.cantidad.bultos, 0)

  return (
    <section aria-label="Artículos a transferir" className="space-y-2">
      <h2 className="flex items-baseline justify-between text-sm font-bold">
        Artículos a transferir
        <span className="text-xs font-semibold text-muted-foreground">{articulos.length}</span>
      </h2>
      <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card shadow-sm">
        {lineas.map(({ articulo: a, cantidad, peso }) => (
          <li key={a.codigo} className="px-3 py-2.5">
            <div className="flex items-baseline justify-between gap-3">
              <span className="font-mono text-sm font-bold">{a.codigo}</span>
              <span className="font-mono font-bold whitespace-nowrap">{formatWeight(peso)}</span>
            </div>
            <p className="text-sm leading-snug text-muted-foreground">{toSentenceCase(a.descripcion)}</p>
            <dl className="mt-1.5 grid grid-cols-2 gap-x-3 gap-y-0.5 text-xs">
              {[
                ['Bultos', formatCount(cantidad.bultos)],
                ['KG adicional', formatQuantity(cantidad.kgAdicional)],
                ['Lote salida', cantidad.loteSalida],
                ['Lote ingreso', cantidad.loteIngreso],
              ].map(([label, value]) => (
                <div key={label} className="flex justify-between gap-2">
                  <dt className="text-muted-foreground">{label}</dt>
                  <dd className="font-mono font-semibold">{value}</dd>
                </div>
              ))}
            </dl>
          </li>
        ))}
      </ul>
      <p className="flex items-baseline justify-between rounded-xl border border-primary-border bg-primary-soft px-3 py-2.5">
        <span className="text-sm font-bold text-primary-hover">Total · {formatCount(bultos)} bultos</span>
        <span className="font-mono text-xl font-bold text-primary-hover">{formatWeight(total)}</span>
      </p>
    </section>
  )
}
