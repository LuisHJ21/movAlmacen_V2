export interface ApiWarehousesResponse {
  success: boolean
  data: Array<{
    almacen: string
    descAlmacen: string
    codUbicacion: string
    saldo: string
  }>
}

export interface Warehouse {
  codigo: string
  descripcion: string
  ubicaciones: string[]
  saldo: number
}

export interface ApiArticulosDisponiblesResponse {
  success: boolean
  data: Array<{
    codArt: string
    descArt: string
    sldoTotal: string
    pesoUnd: string
    und: string
  }>
}

export interface ArticuloDisponible {
  codigo: string
  descripcion: string
  saldo: number
  pesoUnidad: number
  unidad: string
}

export interface ApiLotesResponse {
  success: boolean
  data: Array<{ codTempla: string; saldo: string }>
}

export interface Lote {
  codigo: string
  /** null cuando la API devuelve el saldo vacío. */
  saldo: number | null
}

export interface ApiReferencesResponse {
  success: boolean
  data: Array<{
    nroOrden: string
    descripcion: string
    tipoDoc: string
    restante: string
    almacen: string
    nroMov: string
    codArt: string
    otPlan: string
  }>
}

export interface ReferenceDocument {
  nroOrden: string
  descripcion: string
  tipoDoc: string
  restante: number | null
  almacen: string
  nroMov: string
  codArticulo: string
  otPlan: string
}

export interface ApiMatricesResponse {
  success: boolean
  data: Array<{
    grpCntbl: string
    codSubCat: string
    matriz: string
    descripcion: string
  }>
}

export interface Matrix {
  codigo: string
  descripcion: string
  grupoContable: string
  subCategoria: string
}
