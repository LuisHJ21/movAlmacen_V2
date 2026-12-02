import { useId, useRef, useState, type FormEvent } from 'react'
import { flushSync } from 'react-dom'
import { AlertCircle, ArrowDownToLine, ArrowUpFromLine, Check, Package, PackageCheck, Search, Weight, type LucideIcon } from 'lucide-react'
import { StepFooter } from '@/components/generar-vale/StepFooter'
import { DecimalInput } from '@/components/ui/DecimalInput'
import { NumberStepper } from '@/components/ui/NumberStepper'
import { OptionList } from '@/components/ui/OptionList'
import type { ArticuloDisponible } from '@/interfaces/almacen.interface'
import { formatCount, formatQuantity, formatWeight, toSentenceCase } from '@/utils/format'
import {
  cantidadInicial,
  erroresArticulo,
  lineaArticulo,
  LOTES_EJEMPLO,
  type CantidadArticulo,
} from '@/utils/transferencia'
import { lineWeight } from '@/utils/vale'

interface ArticulosStepProps {
  almacen: string
  articulos: ArticuloDisponible[]
  cantidades: Record<string, CantidadArticulo>
  onCantidadChange: (codigo: string, cantidad?: CantidadArticulo) => void
  isLoading: boolean
  error?: string
  onRetry: () => void
  onContinue: () => void
}

interface LoteSelectProps {
  id: string
  Icon: LucideIcon
  label: string
  value: string
  invalid: boolean
  describedBy?: string
  onChange: (lote: string) => void
}

function LoteSelect({ id, Icon, label, value, invalid, describedBy, onChange }: LoteSelectProps) {
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="mb-1 flex items-center gap-1.5 text-xs text-muted-foreground">
        <Icon aria-hidden className="size-4 text-primary" />
        {label}
      </label>
      <select
        id={id}
        value={value}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        onChange={(e) => onChange(e.target.value)}
        className={`h-touch w-full rounded-lg border-2 bg-card px-2.5 font-mono text-base font-semibold focus:border-primary focus:outline-none ${
          invalid ? 'border-destructive' : 'border-border-strong'
        } ${value ? 'text-foreground' : 'text-stone-400'}`}
      >
        <option value="">Elegir</option>
        {LOTES_EJEMPLO.map((lote) => (
          <option key={lote} value={lote} className="text-foreground">
            {lote}
          </option>
        ))}
      </select>
    </div>
  )
}

export function ArticulosStep({
  almacen,
  articulos,
  cantidades,
  onCantidadChange,
  isLoading,
  error,
  onRetry,
  onContinue,
}: ArticulosStepProps) {
  const id = useId()
  const listRef = useRef<HTMLUListElement>(null)
  const [query, setQuery] = useState('')
  // Los lotes vacíos se marcan solo después de intentar continuar, para no mostrar errores al marcar un artículo.
  const [intentado, setIntentado] = useState(false)

  if (isLoading || error || articulos.length === 0) {
    return (
      <div className="flex min-h-0 flex-1 flex-col px-4 pt-4 pb-4">
        <OptionList
          legend="Artículos disponibles"
          name="articulos"
          items={[]}
          selectedKey={null}
          onSelect={() => undefined}
          isLoading={isLoading}
          error={error}
          onRetry={onRetry}
          emptyMessage={`No hay artículos disponibles en ${almacen}.`}
        />
      </div>
    )
  }

  const q = query.trim().toLowerCase()
  const visibles = articulos.filter((a) => `${a.codigo} ${a.descripcion}`.toLowerCase().includes(q))
  const seleccionados = articulos.filter((a) => a.codigo in cantidades)
  const total = seleccionados.reduce((sum, a) => sum + (lineWeight(lineaArticulo(a, cantidades[a.codigo])) || 0), 0)

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (seleccionados.some((a) => Object.keys(erroresArticulo(a, cantidades[a.codigo])).length > 0)) {
      // El artículo con error puede estar oculto por la búsqueda: hay que mostrarlo antes de enfocarlo.
      flushSync(() => {
        setIntentado(true)
        setQuery('')
      })
      listRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
      return
    }
    onContinue()
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="space-y-2 px-4 pt-4 pb-2">
        <search>
          <label htmlFor={`${id}-buscar`} className="mb-1.5 block text-sm font-semibold">
            Buscar artículo
          </label>
          <div className="relative">
            <Search
              aria-hidden
              className="pointer-events-none absolute top-1/2 left-3 size-5 -translate-y-1/2 text-muted-foreground"
            />
            <input
              id={`${id}-buscar`}
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Código o descripción"
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              enterKeyHint="search"
              className="h-touch w-full rounded-lg border-2 border-border-strong bg-card pr-3 pl-10 text-base transition-colors duration-150 placeholder:text-stone-400 focus:border-primary focus:outline-none"
            />
          </div>
        </search>
        <p className="flex justify-between gap-3 text-sm text-muted-foreground">
          <span>
            {seleccionados.length} de {articulos.length} seleccionados
          </span>
          <span className="font-mono font-semibold text-foreground">{formatWeight(total)}</span>
        </p>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pt-1 pb-2">
        {visibles.length === 0 && (
          <p role="status" className="py-6 text-center text-muted-foreground">
            Sin resultados para “{query}”.
          </p>
        )}
        <ul ref={listRef} aria-label={`Artículos disponibles en ${almacen}`} className="space-y-2">
          {visibles.map((a) => {
            const cantidad = cantidades[a.codigo]
            const isSelected = !!cantidad
            const linea = cantidad && lineaArticulo(a, cantidad)
            const todos = cantidad ? erroresArticulo(a, cantidad) : {}
            const errores = intentado ? todos : { ...todos, loteSalida: undefined, loteIngreso: undefined }
            const errorText = errores.bultos ?? errores.kgAdicional ?? errores.peso ?? errores.loteSalida ?? errores.loteIngreso
            const errorId = `${id}-${a.codigo}-error`
            const describedBy = errorText ? errorId : undefined
            const cambiar = (cambios: Partial<CantidadArticulo>) => onCantidadChange(a.codigo, { ...cantidad, ...cambios })

            return (
              <li
                key={a.codigo}
                className={`overflow-hidden rounded-xl border-2 bg-card transition-colors duration-150 ${
                  errorText ? 'border-destructive' : isSelected ? 'border-primary' : 'border-border'
                }`}
              >
                <label
                  className={`relative flex min-h-touch cursor-pointer items-center gap-3 px-3 py-2.5 has-focus-visible:outline-2 has-focus-visible:-outline-offset-2 has-focus-visible:outline-ring ${
                    isSelected ? 'bg-primary-soft' : ''
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={isSelected}
                    onChange={() => onCantidadChange(a.codigo, isSelected ? undefined : cantidadInicial(a))}
                    className="sr-only"
                  />
                  <span
                    aria-hidden
                    className={`grid size-6 shrink-0 place-items-center rounded-md border-2 ${
                      isSelected ? 'border-primary bg-primary text-on-primary' : 'border-border-strong bg-card'
                    }`}
                  >
                    {isSelected && <Check className="size-4" strokeWidth={3} />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-baseline justify-between gap-2">
                      <span className="font-mono text-sm font-bold">{a.codigo}</span>
                      <span className="font-mono text-sm font-bold whitespace-nowrap">{formatWeight(a.saldo)}</span>
                    </span>
                    <span className="block text-sm leading-snug text-muted-foreground">
                      {toSentenceCase(a.descripcion)}
                    </span>
                  </span>
                </label>

                {cantidad && linea && (
                  <div className="divide-y divide-border border-t border-primary-border px-3">
                    <p className="flex items-center gap-2.5 py-2.5 text-sm">
                      <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-lg bg-success-soft text-success">
                        <PackageCheck className="size-5" />
                      </span>
                      <span className="min-w-0">
                        <span className="block text-xs text-muted-foreground">Disponible para transferir</span>
                        <span className="font-mono font-semibold">
                          {formatCount(linea.bultosDisponibles)} bultos · {formatWeight(a.saldo)}
                        </span>
                      </span>
                    </p>

                    <div className="grid grid-cols-2 gap-2.5 py-2.5">
                      <div className="min-w-0">
                        <p className="mb-1 flex items-center gap-1.5 text-xs text-muted-foreground">
                          <Package aria-hidden className="size-4 text-primary" />
                          Bultos <span className="text-stone-400">/ {linea.bultosDisponibles}</span>
                        </p>
                        <NumberStepper
                          label={`Bultos de ${a.codigo}`}
                          value={cantidad.bultos}
                          min={0}
                          max={linea.bultosDisponibles}
                          invalid={!!errores.bultos || !!errores.peso}
                          describedBy={describedBy}
                          onChange={(bultos) => cambiar({ bultos })}
                        />
                      </div>
                      <div className="min-w-0">
                        <p className="mb-1 flex items-center gap-1.5 text-xs text-muted-foreground">
                          <Weight aria-hidden className="size-4 text-success" />
                          KG adicional <span className="text-stone-400">/ {formatQuantity(a.pesoUnidad)}</span>
                        </p>
                        <DecimalInput
                          label={`KG adicional de ${a.codigo}`}
                          value={cantidad.kgAdicional}
                          suffix="kg"
                          invalid={!!errores.kgAdicional || !!errores.peso}
                          describedBy={describedBy}
                          onChange={(kgAdicional) => cambiar({ kgAdicional })}
                        />
                      </div>
                    </div>

                    <p className="flex items-baseline justify-between gap-3 py-2.5">
                      <span className="text-sm font-semibold text-muted-foreground">Total a transferir</span>
                      <span className="font-mono text-lg font-bold text-primary-hover">
                        {formatWeight(lineWeight(linea) || 0)}
                      </span>
                    </p>

                    <div className="py-2.5">
                      <div className="grid grid-cols-2 gap-2.5">
                        <LoteSelect
                          id={`${id}-${a.codigo}-salida`}
                          Icon={ArrowUpFromLine}
                          label="Lote de salida"
                          value={cantidad.loteSalida}
                          invalid={!!errores.loteSalida}
                          describedBy={describedBy}
                          onChange={(loteSalida) => cambiar({ loteSalida })}
                        />
                        <LoteSelect
                          id={`${id}-${a.codigo}-ingreso`}
                          Icon={ArrowDownToLine}
                          label="Lote de ingreso"
                          value={cantidad.loteIngreso}
                          invalid={!!errores.loteIngreso}
                          describedBy={describedBy}
                          onChange={(loteIngreso) => cambiar({ loteIngreso })}
                        />
                      </div>
                      <p className="mt-1.5 text-xs text-muted-foreground">Lotes de ejemplo hasta conectar el endpoint.</p>
                    </div>
                  </div>
                )}

                {errorText && (
                  <p
                    id={errorId}
                    role="alert"
                    className="mx-3 mb-3 flex items-center gap-2 rounded-lg bg-destructive-soft px-3 py-2 text-sm font-medium text-destructive"
                  >
                    <AlertCircle aria-hidden className="size-4 shrink-0" />
                    {errorText}
                  </p>
                )}
              </li>
            )
          })}
        </ul>
      </div>

      <form onSubmit={handleSubmit}>
        <StepFooter disabled={seleccionados.length === 0} />
      </form>
    </div>
  )
}
