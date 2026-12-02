import { almacenService } from '@/services/almacen.service'
import { useAsync } from './useAsync'

export function useArticulosDisponibles(almacen: string) {
  const { data, ...rest } = useAsync(
    () => (almacen ? almacenService.getArticulosDisponibles(almacen) : Promise.resolve([])),
    [almacen],
    'No fue posible cargar los artículos disponibles',
  )
  return { articulos: data ?? [], ...rest }
}
