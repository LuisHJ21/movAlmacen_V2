import { useEffect, useId, useRef, useState } from 'react'
import { Check, ChevronDown, ChevronLeft, ChevronRight, Inbox, Loader2, RotateCcw, Search, X, type LucideIcon } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { useLotes } from '@/hooks/useLotes'
import { formatWeight } from '@/utils/format'

const POR_PAGINA = 10

interface LoteFieldProps {
  id: string
  tmov: string
  articulo: string
  almacen: string
  Icon: LucideIcon
  label: string
  value: string
  invalid: boolean
  describedBy?: string
  onChange: (lote: string) => void
  /** Oculta los lotes con saldo 0 o vacío (lote de salida). */
  soloConSaldo?: boolean
}

/** Campo de lote: abre una ventana con búsqueda y páginas, porque un artículo puede tener cientos de lotes. */
export function LoteField({ id, tmov, articulo, almacen, Icon, label, value, invalid, describedBy, onChange, soloConSaldo = false }: LoteFieldProps) {
  const titleId = useId()
  const dialogRef = useRef<HTMLDialogElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const [abierto, setAbierto] = useState(false)
  const [query, setQuery] = useState('')
  const [pagina, setPagina] = useState(0)
  const { lotes: todos, isLoading, error, reload } = useLotes(abierto ? tmov : '', articulo, almacen)
  const lotes = soloConSaldo ? todos.filter((l) => l.saldo !== null && l.saldo > 0) : todos

  useEffect(() => {
    const dialog = dialogRef.current
    if (abierto && !dialog?.open) dialog?.showModal()
    if (!abierto && dialog?.open) dialog.close()
  }, [abierto])

  const abrir = () => {
    setQuery('')
    setPagina(0)
    setAbierto(true)
  }

  const elegir = (codigo: string) => {
    onChange(codigo)
    setAbierto(false)
  }

  const q = query.trim().toLowerCase()
  const filtrados = q ? lotes.filter((l) => l.codigo.toLowerCase().includes(q)) : lotes
  const paginas = Math.max(1, Math.ceil(filtrados.length / POR_PAGINA))
  const actual = Math.min(pagina, paginas - 1)
  const visibles = filtrados.slice(actual * POR_PAGINA, (actual + 1) * POR_PAGINA)

  return (
    <div className="min-w-0">
      <label htmlFor={id} className="mb-1 flex items-center gap-1.5 text-xs text-muted-foreground">
        <Icon aria-hidden className="size-4 text-primary" />
        {label}
      </label>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        aria-haspopup="dialog"
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        onClick={abrir}
        className={`flex h-touch w-full items-center gap-1 rounded-lg border-2 bg-card px-2.5 text-left font-mono text-base font-semibold focus:border-primary focus:outline-none ${
          invalid ? 'border-destructive' : 'border-border-strong'
        }`}
      >
        <span className={`min-w-0 flex-1 truncate ${value ? 'text-foreground' : 'text-stone-400'}`}>{value || 'Elegir'}</span>
        <ChevronDown aria-hidden className="size-4 shrink-0 text-muted-foreground" />
      </button>

      <dialog
        ref={dialogRef}
        aria-labelledby={titleId}
        onClose={() => {
          setAbierto(false)
          // El contenido se desmonta al cerrar y el navegador no siempre devuelve el foco: se lleva al campo.
          triggerRef.current?.focus()
        }}
        onClick={(e) => {
          if (e.target === e.currentTarget) setAbierto(false)
        }}
        className="m-auto w-[calc(100%-1.5rem)] max-w-md rounded-2xl bg-card p-0 text-foreground shadow-2xl backdrop:bg-stone-950/50"
      >
        {abierto && (
          <div className="flex h-[min(40rem,calc(100dvh-1.5rem))] flex-col">
            <header className="flex items-start gap-3 border-b border-border px-4 pt-3 pb-2.5">
              <div className="min-w-0 flex-1">
                <h2 id={titleId} className="text-lg leading-snug font-bold">
                  {label}
                </h2>
                <p className="truncate font-mono text-sm text-muted-foreground">
                  {articulo} · {almacen}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAbierto(false)}
                aria-label="Cerrar"
                className="-mr-2 grid size-touch shrink-0 place-items-center rounded-lg text-muted-foreground hover:bg-muted active:bg-muted"
              >
                <X aria-hidden className="size-5" />
              </button>
            </header>

            <search className="px-4 pt-3 pb-2">
              <div className="relative">
                <Search
                  aria-hidden
                  className="pointer-events-none absolute top-1/2 left-3 size-5 -translate-y-1/2 text-muted-foreground"
                />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value)
                    setPagina(0)
                  }}
                  placeholder="Buscar lote"
                  aria-label="Buscar lote"
                  autoComplete="off"
                  autoCapitalize="characters"
                  spellCheck={false}
                  enterKeyHint="search"
                  className="h-touch w-full rounded-lg border-2 border-border-strong bg-card pr-3 pl-10 text-base placeholder:text-stone-400 focus:border-primary focus:outline-none"
                />
              </div>
            </search>

            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-2">
              {isLoading ? (
                <p className="flex items-center justify-center gap-2 py-8 text-muted-foreground">
                  <Loader2 aria-hidden className="size-5 animate-spin" />
                  Cargando lotes…
                </p>
              ) : error ? (
                <div role="alert" className="flex flex-col items-center gap-3 py-8 text-center">
                  <p>{error}</p>
                  <Button variant="secondary" onClick={() => void reload()} icon={<RotateCcw aria-hidden className="size-5" />}>
                    Reintentar
                  </Button>
                </div>
              ) : visibles.length === 0 ? (
                <p className="flex flex-col items-center gap-2 py-8 text-center text-muted-foreground">
                  <Inbox aria-hidden className="size-8" />
                  {q ? `Sin resultados para “${query}”.` : soloConSaldo ? 'No hay lotes con saldo para este artículo.' : 'No hay lotes para este artículo.'}
                </p>
              ) : (
                <ul aria-label="Lotes" className="space-y-2">
                  {visibles.map((l) => {
                    const isSelected = l.codigo === value
                    return (
                      <li key={l.codigo}>
                        <button
                          type="button"
                          onClick={() => elegir(l.codigo)}
                          aria-current={isSelected || undefined}
                          className={`flex min-h-touch w-full items-center gap-3 rounded-lg border-2 px-3 py-2 text-left transition-colors duration-150 ${
                            isSelected ? 'border-primary bg-primary-soft' : 'border-border bg-card hover:bg-muted active:bg-muted'
                          }`}
                        >
                          <span className="min-w-0 flex-1">
                            <span className="block truncate font-mono font-bold">{l.codigo}</span>
                            <span className="block text-sm text-muted-foreground">
                              {l.saldo === null ? 'Sin saldo registrado' : `Saldo ${formatWeight(l.saldo)}`}
                            </span>
                          </span>
                          {isSelected && <Check aria-hidden className="size-5 shrink-0 text-primary" />}
                        </button>
                      </li>
                    )
                  })}
                </ul>
              )}
            </div>

            <footer className="flex items-center gap-2 border-t border-border px-4 py-3">
              <button
                type="button"
                onClick={() => setPagina(actual - 1)}
                disabled={actual === 0}
                aria-label="Página anterior"
                className="grid size-touch shrink-0 place-items-center rounded-lg border-2 border-border-strong bg-card hover:bg-muted active:bg-muted disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronLeft aria-hidden className="size-5" />
              </button>
              <p aria-live="polite" className="min-w-0 flex-1 text-center text-sm">
                <span className="font-semibold">
                  Página {actual + 1} de {paginas}
                </span>
                <span className="block text-xs text-muted-foreground">{filtrados.length} lotes</span>
              </p>
              <button
                type="button"
                onClick={() => setPagina(actual + 1)}
                disabled={actual >= paginas - 1}
                aria-label="Página siguiente"
                className="grid size-touch shrink-0 place-items-center rounded-lg border-2 border-border-strong bg-card hover:bg-muted active:bg-muted disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronRight aria-hidden className="size-5" />
              </button>
            </footer>
          </div>
        )}
      </dialog>
    </div>
  )
}
