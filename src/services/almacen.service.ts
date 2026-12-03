import { axiosClient } from '@/api/axiosClient'
import { isAxiosError } from 'axios'
import type {
  ApiArticulosDisponiblesResponse,
  ApiLotesResponse,
  ApiMatricesResponse,
  ApiReferencesResponse,
  ApiWarehousesResponse,
  ArticuloDisponible,
  Lote,
  Matrix,
  ReferenceDocument,
  Warehouse,
} from '@/interfaces/almacen.interface'
import type { ApiMovementTypesResponse, Movement, MovementTypeFilter } from '@/interfaces/movimiento.interface'
import { cleanText, toNumber } from '@/utils/format'

export interface ReferenceQuery {
  articleCode: string
  movementCode: string
  docNumber?: string
}

export const almacenService = {
  async getMovementTypes(tipoMov: MovementTypeFilter = ''): Promise<Movement[]> {
    const { data } = await axiosClient.get<ApiMovementTypesResponse>('/almacen/tipo-movimiento', {
      params: { tipoMov },
    })

    if (!data.success) throw new Error('No fue posible obtener los movimientos')

    return data.data
      .map((m): Movement => ({
        codigo: cleanText(m.codMov),
        tipo: m.tipoMov,
        nombre: cleanText(m.nomMov),
        clase: cleanText(m.claseMov),
        contabiliza: cleanText(m.fContabiliza) === '1',
        requiereReferencia: cleanText(m.fRef) === '1',
        solicitaPlan: cleanText(m.fSolcitaPlan) === '1',
      }))
      .sort((a, b) => a.codigo.localeCompare(b.codigo))
  },

  async getMatrices(movementCode: string, articleCode: string): Promise<Matrix[]> {
    try {
      const { data } = await axiosClient.get<ApiMatricesResponse>('/almacen/matriz', {
        params: { tipoMov: movementCode, codArt: articleCode },
      })
      if (!data.success) throw new Error('No fue posible obtener la matriz')
      return data.data.map((m): Matrix => ({
        codigo: cleanText(m.matriz),
        descripcion: cleanText(m.descripcion).replace(/\s+/g, ' '),
        grupoContable: cleanText(m.grpCntbl),
        subCategoria: cleanText(m.codSubCat),
      }))
    } catch (err) {
      if (isAxiosError(err) && err.response?.status === 404) return []
      throw err
    }
  },

  async getWarehouses(): Promise<Warehouse[]> {
    const { data } = await axiosClient.get<ApiWarehousesResponse>('/almacen')

    if (!data.success) throw new Error('No fue posible obtener los almacenes')

    return data.data.map((w): Warehouse => ({
      codigo: cleanText(w.almacen),
      descripcion: cleanText(w.descAlmacen),
      ubicaciones: cleanText(w.codUbicacion).split(',').map(cleanText).filter(Boolean),
      saldo: toNumber(w.saldo),
    }))
  },

  async getArticulosDisponibles(almacen: string): Promise<ArticuloDisponible[]> {
    const { data } = await axiosClient.get<ApiArticulosDisponiblesResponse>('/almacen/articulos-disponibles', {
      params: { almacen },
    })

    if (!data.success) throw new Error('No fue posible obtener los artículos disponibles')

    return data.data
      .map((a): ArticuloDisponible => ({
        codigo: cleanText(a.codArt),
        descripcion: cleanText(a.descArt),
        saldo: toNumber(a.sldoTotal),
        pesoUnidad: toNumber(a.pesoUnd),
        unidad: cleanText(a.und),
      }))
      .filter((a) => a.saldo > 0)
  },

  async getLotes(tmov: string, articulo: string, almacen: string): Promise<Lote[]> {
    const { data } = await axiosClient.get<ApiLotesResponse>('/lotes', { params: { tmov, articulo, almacen } })

    if (!data.success) throw new Error('No fue posible obtener los lotes')

    const lotes = new Map<string, Lote>()
    for (const l of data.data) {
      const codigo = cleanText(l.codTempla)
      if (codigo && !lotes.has(codigo)) lotes.set(codigo, { codigo, saldo: cleanText(l.saldo) === '' ? null : toNumber(l.saldo) })
    }
    return [...lotes.values()]
  },

  async getReferences({ articleCode, movementCode, docNumber = '' }: ReferenceQuery): Promise<ReferenceDocument[]> {
    const { data } = await axiosClient.get<ApiReferencesResponse>('/references', {
      params: { codArt: articleCode, movAlm: movementCode, nroDoc: docNumber },
    })

    if (!data.success) throw new Error('No fue posible obtener los documentos de referencia')

    return data.data.map((r): ReferenceDocument => ({
      nroOrden: cleanText(r.nroOrden),
      descripcion: cleanText(r.descripcion),
      tipoDoc: cleanText(r.tipoDoc),
      restante: toNumber(r.restante),
      almacen: cleanText(r.almacen),
      nroMov: cleanText(r.nroMov),
      codArticulo: cleanText(r.codArt),
      otPlan: cleanText(r.otPlan),
    }))
  },
}
