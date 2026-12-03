import type { ArticuloDisponible, Warehouse } from '@/interfaces/almacen.interface'
import type { Pallet, PalletItem, TipoTransferencia } from '@/interfaces/pallet.interface'
import type { TransferenciaRequest } from '@/interfaces/transferencia.interface'
import type { ValeLine, ValeLineErrors } from '@/interfaces/vale.interface'
import { calcExtraKg, lineWeight, roundKg, toApiDateTime, validateValeLine } from './vale'

/** Almacén origen cuyas transferencias se hacen por artículo, sin escanear un pallet. */
export const ALMACEN_SIN_PALLET = 'ALPRTE'

// Valores por defecto por si el config.js de un servidor es anterior a estas claves.
export const TMOV_TRANSFERENCIA = {
  salida: window.APP_CONFIG?.tmovSalida?.trim() || 'S04',
  ingreso: window.APP_CONFIG?.tmovIngreso?.trim() || 'I04',
}

export interface CantidadArticulo {
  bultos: number
  kgAdicional: number
  loteSalida: string
  loteIngreso: string
}

export type ErroresArticulo = ValeLineErrors & Partial<Record<'loteSalida' | 'loteIngreso', string>>

/** Línea equivalente a la del vale, para reutilizar su cálculo de peso y sus validaciones. */
// shortcut: asume saldos en KGR, adaptar las etiquetas y el total si la API devuelve otra unidad
export function lineaArticulo(articulo: ArticuloDisponible, { bultos, kgAdicional }: Pick<CantidadArticulo, 'bultos' | 'kgAdicional'>): ValeLine {
  return {
    item: articulo.codigo,
    codPallet: '',
    traza: '',
    lote: '',
    referencia: null,
    pesoUnidad: articulo.pesoUnidad,
    bultos,
    kgAdicional,
    bultosDisponibles: articulo.pesoUnidad > 0 ? Math.floor(roundKg(articulo.saldo / articulo.pesoUnidad)) : 0,
    pesoDisponible: articulo.saldo,
  }
}

/** Al elegir un artículo se propone todo su saldo, separado en bultos completos y kg adicional. */
export function cantidadInicial(articulo: ArticuloDisponible): CantidadArticulo {
  return {
    bultos: lineaArticulo(articulo, { bultos: 0, kgAdicional: 0 }).bultosDisponibles,
    kgAdicional: calcExtraKg(articulo.saldo, articulo.pesoUnidad),
    loteSalida: '',
    loteIngreso: '',
  }
}

export function erroresArticulo(articulo: ArticuloDisponible, cantidad: CantidadArticulo): ErroresArticulo {
  const linea = lineaArticulo(articulo, cantidad)
  const errores: ErroresArticulo = validateValeLine(linea, { editable: true })
  if (Object.keys(errores).length === 0 && lineWeight(linea) <= 0) errores.peso = 'Ingresa bultos o kg adicional'
  if (!cantidad.loteSalida) errores.loteSalida = 'Elige el lote de salida'
  if (!cantidad.loteIngreso) errores.loteIngreso = 'Elige el lote de ingreso'
  return errores
}

/**
 * tipo de /pallet/datatransfer: '1' si el almacén origen no tiene códigos de ubicación,
 * el destino es el almacén actual del pallet y el pallet tiene ubicación asignada; si no, '0'.
 * Es el pallet que se arma en varios días: los ítems nuevos pasan por el temporal (sin ubicaciones)
 * y se agregan al pallet en su almacén actual, manteniendo su ubicación.
 */
export function tipoTransferencia(origen: Warehouse, destino: Warehouse, pallet: Pallet): TipoTransferencia {
  return origen.ubicaciones.length === 0 && destino.codigo === pallet.almacen && !!pallet.ubicacion ? '1' : '0'
}

interface BuildTransferenciaRequestParams {
  date: Date
  formIdSalida: string
  formIdIngreso: string
  usuario: string
  pallet: Pick<Pallet, 'codigo'>
  origen: Warehouse
  destino: Warehouse
  items: PalletItem[]
  ubicacion: string
  observaciones?: string
  recepcionado?: string
}

export function buildTransferenciaRequest({
  date,
  formIdSalida,
  formIdIngreso,
  usuario,
  pallet,
  origen,
  destino,
  items,
  ubicacion,
  observaciones = '',
  recepcionado = '',
}: BuildTransferenciaRequestParams): TransferenciaRequest {
  return {
    usuario,
    pallet: pallet.codigo,
    detalles: items.map((item) => ({
      codArt: item.codArticulo,
      item: item.item,
      peso: String(roundKg(item.peso)),
      fecha: item.fecha,
      lote: item.lote,
      traza: item.traza,
      numPallet: pallet.codigo,
      pesoUnd: String(item.pesoUnidad),
      loteOrg: item.lote,
      loteDest: item.lote,
      matriz: '',
    })),
    fechaReg: toApiDateTime(date),
    almOrigen: origen.codigo,
    almDestino: destino.codigo,
    observaciones: observaciones.trim().toUpperCase(),
    recepcionado: recepcionado.trim().toUpperCase(),
    idFormI: formIdIngreso,
    idFormS: formIdSalida,
    ubicacion,
  }
}

interface BuildTransferenciaArticulosRequestParams extends Omit<BuildTransferenciaRequestParams, 'pallet' | 'items' | 'ubicacion'> {
  articulos: ArticuloDisponible[]
  cantidades: Record<string, CantidadArticulo>
}

/** Misma petición que la transferencia de un pallet, sin pallet: cada artículo lleva sus lotes de salida e ingreso. */
export function buildTransferenciaArticulosRequest({
  articulos,
  cantidades,
  ...cabecera
}: BuildTransferenciaArticulosRequestParams): TransferenciaRequest {
  const base = buildTransferenciaRequest({ ...cabecera, pallet: { codigo: '' }, items: [], ubicacion: '' })
  return {
    ...base,
    detalles: articulos.map((a) => {
      const cantidad = cantidades[a.codigo]
      return {
        codArt: a.codigo,
        item: '',
        peso: String(lineWeight(lineaArticulo(a, cantidad))),
        fecha: '',
        lote: cantidad.loteSalida,
        traza: '',
        numPallet: '',
        pesoUnd: String(a.pesoUnidad),
        loteOrg: cantidad.loteSalida,
        loteDest: cantidad.loteIngreso,
        matriz: '',
      }
    }),
  }
}
