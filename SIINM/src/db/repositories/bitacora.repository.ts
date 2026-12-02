import { db } from '../index'
import { supabase } from '@/services/supabase/client'
import { syncQueueRepository } from './syncQueue.repository'
import type { BitacoraMovement, TipoMovimiento } from '@/types/inventory.types'
import { v4 as uuidv4 } from 'uuid'

export interface RecordBitacoraDTO {
  id_clinica: number
  id_inventario: number | string
  tipo_movimiento: TipoMovimiento
  cantidad: number
  folio_receta?: string | null
  fecha_hora?: string
  lookup?: {
    id_clinica: number
    id_medicamento: number | string
    lote: string
  }
}

function isMissingTableError(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false
  const msg = (error.message || '').toLowerCase()
  return (
    error.code === '42P01' ||
    error.code === 'PGRST205' ||
    msg.includes('could not find the table') ||
    msg.includes('does not exist')
  )
}

/**
 * Repositorio Local-First para la tabla Bitacora (Bitacora / bitacora) en Supabase y Dexie.
 * Registra cada Entrada, Salida, Receta o Ajuste de medicamentos sin bloquear la UI.
 */
export const bitacoraRepository = {
  /**
   * Registra un movimiento en Dexie local y lo encola en syncQueue para sincronizar con Supabase.
   */
  async recordMovement(data: RecordBitacoraDTO): Promise<BitacoraMovement> {
    const now = data.fecha_hora || new Date().toISOString()
    const localId = uuidv4()
    const cleanFolio = data.folio_receta?.trim() || null
    const parsedInvId: number | string =
      typeof data.id_inventario === 'number' ||
      (!isNaN(Number(data.id_inventario)) && !String(data.id_inventario).includes('-'))
        ? Number(data.id_inventario)
        : String(data.id_inventario)

    const movement: BitacoraMovement = {
      id: localId,
      created_at: now,
      id_clinica: Number(data.id_clinica),
      id_inventario: parsedInvId,
      tipo_movimiento: data.tipo_movimiento,
      folio_receta: cleanFolio,
      cantidad: Number(data.cantidad) || 0,
      fecha_hora: now,
    }

    // 1. Guardar localmente en Dexie (si existe la tabla)
    try {
      if (db.bitacora) {
        await db.bitacora.put(movement)
      }
    } catch (err) {
      console.warn('[bitacoraRepository] Error guardando movimiento en Dexie:', err)
    }

    // 2. Encolar para sincronización asíncrona con Supabase
    const queuePayload: Record<string, unknown> = {
      id_clinica: movement.id_clinica,
      id_inventario: movement.id_inventario,
      tipo_movimiento: movement.tipo_movimiento,
      folio_receta: movement.folio_receta,
      cantidad: movement.cantidad,
      fecha_hora: movement.fecha_hora,
      ...(data.lookup ? { _lookup: data.lookup } : {}),
    }

    await syncQueueRepository.enqueue('Bitacora', 'insert', localId, queuePayload)

    return movement
  },

  /**
   * Obtiene los movimientos locales almacenados en Dexie (más recientes primero).
   */
  async getAll(idClinica?: number): Promise<BitacoraMovement[]> {
    try {
      if (!db.bitacora) return []
      const items = idClinica
        ? await db.bitacora.where('id_clinica').equals(Number(idClinica)).toArray()
        : await db.bitacora.toArray()

      return items.sort((a, b) =>
        String(b.fecha_hora || b.created_at || '').localeCompare(
          String(a.fecha_hora || a.created_at || '')
        )
      )
    } catch {
      return []
    }
  },

  /**
   * Descarga los registros recientes de la tabla Bitacora (o bitacora) desde Supabase hacia Dexie.
   */
  async pullFromRemote(idClinica?: number, limit = 200): Promise<number> {
    const fetchFromTable = async (tableName: 'Bitacora' | 'bitacora') => {
      let query = supabase
        .from(tableName)
        .select('*')
        .order('id', { ascending: false })
        .limit(limit)

      if (idClinica) {
        query = query.eq('id_clinica', Number(idClinica))
      }

      return await query
    }

    try {
      let { data, error } = await fetchFromTable('Bitacora')
      if (error && isMissingTableError(error)) {
        const retry = await fetchFromTable('bitacora')
        data = retry.data
        error = retry.error
      }

      if (error || !data) return 0

      const formatted: BitacoraMovement[] = (data as Array<Record<string, unknown>>).map((row) => ({
        id: row.id as number | string,
        created_at: String(row.created_at || row.fecha_hora || new Date().toISOString()),
        id_clinica: Number(row.id_clinica) || 0,
        id_inventario: (row.id_inventario as number | string) ?? 0,
        tipo_movimiento: (row.tipo_movimiento as TipoMovimiento) || 'Ajuste',
        folio_receta: (row.folio_receta as string | null) ?? null,
        cantidad: Number(row.cantidad) || 0,
        fecha_hora: String(row.fecha_hora || row.created_at || new Date().toISOString()),
      }))

      if (formatted.length > 0 && db.bitacora) {
        await db.bitacora.bulkPut(formatted)
      }

      return formatted.length
    } catch (err) {
      console.warn('[bitacoraRepository] Error al descargar bitácora desde Supabase:', err)
      return 0
    }
  },
}
