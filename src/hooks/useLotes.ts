import { isAxiosError } from 'axios'
import { almacenService } from '@/services/almacen.service'
import { useAsync } from './useAsync'

/** Sin `tmov` no consulta: así los lotes se piden solo al abrir la ventana de elección. */
export function useLotes(tmov: string, articulo: string, almacen: string) {
  const { data, ...rest } = useAsync(
    async () => {
      if (!tmov) return []
      try {
        return await almacenService.getLotes(tmov, articulo, almacen)
      } catch (err) {
        if (isAxiosError(err) && err.response?.status === 404) return []
        throw err
      }
    },
    [tmov, articulo, almacen],
    'No fue posible cargar los lotes',
  )
  return { lotes: data ?? [], ...rest }
}
