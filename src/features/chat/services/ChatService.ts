import { BaseService } from '@/shared/services/BaseService'
import type {
  PostStepRequestInterface,
  PostStepResponseInterface,
  GetLogsResponseInterface,
  GetArtifactsResponseInterface,
} from '@/shared/interfaces/chat/ChatApiInterface'
import ApiRoutesUtil, { CHAT_ROUTES } from '@/shared/utils/ApiRoutesUtil'

const REST_ROUND_TRIP_DELAY_MS = 500

const AGENT_LABELS: Record<1 | 2 | 3 | 4 | 5 | 6, string> = {
  1: 'Agente 1',
  2: 'Agente 2',
  3: 'Agente 3',
  4: 'Agente 4',
  5: 'Agente 5',
  6: 'Agente 6',
}

class ChatService extends BaseService {
  /**
   * POST step: ejecuta el agente del paso indicado.
   * Parámetros: step, uuid, context, is_feedback.
   */
  async postStep(
    step: 1 | 2 | 3 | 4 | 5 | 6,
    uuid: string,
    context: string,
    is_feedback: boolean
  ): Promise<{ message: string }> {
    const useRealApi = !!(import.meta.env.VITE_API_URL ?? import.meta.env.VITE_API_BASE_URL)

    if (useRealApi) {
      await new Promise((r) => setTimeout(r, REST_ROUND_TRIP_DELAY_MS))
      const url = ApiRoutesUtil.apiUrl(CHAT_ROUTES.step)
      const body: PostStepRequestInterface = { step, uuid, context, is_feedback }
      try {
        const data = await this.makeRequest<PostStepResponseInterface>(url, true, 'POST', body)
        return { message: data.message }
      } catch (error) {
        return {
          message: `${AGENT_LABELS[step]}: error al procesar el paso`,
        }
      }
    }

    // Simulación
    await new Promise((r) => setTimeout(r, REST_ROUND_TRIP_DELAY_MS))
    const label = AGENT_LABELS[step]
    const feedbackText = is_feedback ? ` [Feedback: ${context}]` : ''
    return {
      message: `${label}: confirmación recibida. [Simulación REST ${step}/6]${feedbackText}`,
    }
  }

  /**
   * GET logs: obtiene los logs del agente para el step y uuid dados.
   * Se llama cuando el usuario pulsa "Ver logs".
   */
  async getLogs(step: number, uuid: string): Promise<string[]> {
    const useRealApi = !!(import.meta.env.VITE_API_URL ?? import.meta.env.VITE_API_BASE_URL)

    if (useRealApi) {
      const url = `${ApiRoutesUtil.apiUrl(CHAT_ROUTES.logs)}?step=${step}&uuid=${encodeURIComponent(uuid)}`
      try {
        const data = await this.makeRequest<GetLogsResponseInterface>(url, true, 'GET')
        return data.logs ?? []
      } catch (error) {
        return []
      }
    }

    // Simulación: logs de ejemplo
    const label = AGENT_LABELS[step as 1 | 2 | 3 | 4 | 5 | 6]
    return [
      `[${label}] Inicio de etapa`,
      `[${label}] uuid: ${uuid}`,
      `[${label}] Procesando...`,
      `[${label}] Fin de etapa`,
    ]
  }

  /**
   * GET artifacts: obtiene los artifacts del agente para el step y uuid dados.
   * Query: step, uuid. Respuesta: artifacts con id y name.
   */
  async getArtifacts(step: number, uuid: string): Promise<{ id: string; name: string }[]> {
    const useRealApi = !!(import.meta.env.VITE_API_URL ?? import.meta.env.VITE_API_BASE_URL)

    if (useRealApi) {
      const url = `${ApiRoutesUtil.apiUrl(CHAT_ROUTES.artifacts)}?step=${step}&uuid=${encodeURIComponent(uuid)}`
      try {
        const data = await this.makeRequest<GetArtifactsResponseInterface>(url, true, 'GET')
        return data.artifacts ?? []
      } catch (error) {
        return []
      }
    }

    // Simulación: artifacts de ejemplo
    const label = AGENT_LABELS[step as 1 | 2 | 3 | 4 | 5 | 6]
    return [
      { id: `art-${step}-1`, name: `${label} - artifact 1` },
      { id: `art-${step}-2`, name: `${label} - artifact 2` },
    ]
  }

  /**
   * GET artifact download: obtiene el contenido JSON del artifact por step, uuid e id.
   * Query: step, uuid, id (id_artifact). Respuesta: JSON del artifact.
   */
  async getArtifactDownload(
    step: number,
    uuid: string,
    artifactId: string
  ): Promise<Record<string, unknown>> {
    const useRealApi = !!(import.meta.env.VITE_API_URL ?? import.meta.env.VITE_API_BASE_URL)

    if (useRealApi) {
      const url = `${ApiRoutesUtil.apiUrl(CHAT_ROUTES.artifactDownload)}?step=${step}&uuid=${encodeURIComponent(uuid)}&id=${encodeURIComponent(artifactId)}`
      const data = await this.makeRequest<Record<string, unknown>>(url, true, 'GET')
      return data ?? {}
    }

    // Simulación: JSON de ejemplo
    return {
      artifactId,
      step,
      uuid,
      content: { example: true, label: AGENT_LABELS[step as 1 | 2 | 3 | 4 | 5 | 6] },
    }
  }
}

export default new ChatService()
