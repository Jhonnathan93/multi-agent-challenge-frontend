# Frontend – Pipeline de agentes (Human-in-the-loop)

## 1. Visión general

Esta aplicación es un **frontend Vue 3** que implementa un **pipeline de 6 agentes** con flujo **human-in-the-loop**: el usuario escribe un mensaje inicial, se ejecutan los agentes en secuencia y tras cada respuesta puede **aprobar**, **rechazar** (con feedback) o **ver logs**. Además puede **listar artifacts** por etapa y **descargar** cada artifact como JSON.

### Flujo resumido

1. El usuario escribe un mensaje en el textarea y pulsa **Enviar**.
2. Se genera un **UUID** para la ejecución y se llama al **agente 1** (POST step).
3. Aparece la respuesta del agente 1 y la sección de **Aprobar / Rechazar / Ver logs**.
4. Si **aprueba**: se ejecuta automáticamente el siguiente agente (2, 3, … hasta 6).
5. Si **rechaza**: se pide feedback, se reenvía al mismo agente con `is_feedback: true`.
6. En cada cuadro de etapa **completada** hay botones **Ver logs** y **Ver artifacts**; se pueden abrir varios a la vez. Los artifacts se pueden **descargar** como JSON.

### Tecnologías

- **Vue 3** (Composition API, `<script setup>`)
- **Vue Router**
- **TypeScript**
- **Vite**

---

## 2. Disposición de archivos

```
frontend/
├── index.html                    # Entrada HTML; carga /src/app/main.ts
├── package.json
├── README.md                     # Este archivo
├── src/
│   ├── app/                      # Punto de entrada de la aplicación
│   │   ├── main.ts               # Crea app Vue, usa router
│   │   ├── App.vue               # Raíz (router-view)
│   │   └── router.ts             # Router principal (importa rutas del chat)
│   │
│   ├── assets/
│   │   └── css/
│   │       └── main.css          # Estilos globales y variables CSS
│   │
│   ├── shared/                   # Código reutilizable (no depende de features)
│   │   ├── interfaces/
│   │   │   └── chat/
│   │   │       ├── ChatMessageInterface.ts   # Tipos de mensajes
│   │   │       ├── ChatApiInterface.ts       # Tipos de la API (step, logs, artifacts)
│   │   │       └── index.ts                  # Reexporta tipos del dominio chat
│   │   ├── services/
│   │   │   └── BaseService.ts    # Clase base HTTP (makeRequest)
│   │   └── utils/
│   │       ├── ApiRoutesUtil.ts   # Rutas del API y apiUrl()
│   │       ├── UuidUtil.ts        # generate(), isUuid()
│   │       └── ExceptionHandlerUtil.ts
│   │
│   └── features/
│       └── chat/
│           ├── composables/
│           │   └── useChat.ts     # Lógica del flujo (mensajes, aprobación, logs, artifacts)
│           ├── components/       # Componentes del chat (MessageBubble, AgentApproval, etc.)
│           ├── routes/
│           │   └── router.ts      # Rutas del feature (/, ChatView)
│           ├── services/
│           │   └── ChatService.ts # Llamadas al backend (step, logs, artifacts, download)
│           └── views/
│               └── ChatView.vue  # Vista principal: pipeline, aprobación, logs, artifacts
```

---

## 3. Qué hay en cada archivo y cómo funciona

### 3.1 App y entrada

| Archivo | Qué hace |
|---------|----------|
| `index.html` | Carga la app con `<script type="module" src="/src/app/main.ts">`. |
| `src/app/main.ts` | Crea la app Vue, registra el router y monta en `#app`. |
| `src/app/App.vue` | Contenedor raíz con `<router-view />`. |
| `src/app/router.ts` | Crea el router con `createWebHistory` y **concatena las rutas del feature chat** (`...chatRouter`). |

### 3.2 Rutas

| Archivo | Qué hace |
|---------|----------|
| `src/features/chat/routes/router.ts` | Define la ruta `/` con nombre `chat` y componente `ChatView.vue`. Cualquier ruta nueva del chat se añade aquí. |

### 3.3 Shared

| Archivo | Qué hace |
|---------|----------|
| `shared/interfaces/chat/ChatMessageInterface.ts` | Define `ChatMessageInterface`: id, text, createdAt, senderId, requiresApproval, feedbackPending, agentLogs. |
| `shared/interfaces/chat/ChatApiInterface.ts` | Tipos de la API: `PostStepRequestInterface`, `PostStepResponseInterface`, `GetLogsResponseInterface`, `ChatArtifactInterface`, `GetArtifactsResponseInterface`. |
| `shared/interfaces/chat/index.ts` | Reexporta los tipos del dominio chat para imports desde `@/shared/interfaces/chat`. |
| `shared/services/BaseService.ts` | Clase base con `makeRequest<T>(url, useJsonParser, method, body?, headers?)`. Usa `fetch`, envía JSON, parsea respuesta JSON si `useJsonParser` es true, lanza si `!response.ok`. |
| `shared/utils/ApiRoutesUtil.ts` | `CHAT_ROUTES` (step, logs, artifacts, artifactDownload) y clase con `getBaseUrl()` (desde `VITE_API_BASE_URL` o `VITE_API_URL`) y `apiUrl(path)` que devuelve base + path. |
| `shared/utils/UuidUtil.ts` | `UuidUtil.generate()` (UUID v4) y `UuidUtil.isUuid(value)`. |

### 3.4 Feature chat

| Archivo | Qué hace |
|---------|----------|
| `useChat.ts` | **Estado global del flujo**: messages, currentMessageUuid, currentAgentIndex, agentStatuses, pendingApprovalMessage. **Acciones**: addMessage (genera UUID, llama agente 1, push mensaje bot con requiresApproval), approveAgent (quita requiresApproval, llama processNextAgent), rejectAgent (POST con is_feedback, push nuevo mensaje bot), processNextAgent (siguiente step 2–6, postStep, pushBotMessage). **Helpers**: fetchLogs, fetchArtifacts, fetchArtifactDownload. Usa flag isProcessingNext para evitar doble ejecución y mantiene currentAgentIndex=1 tras el primer agente para no repetir agente 1. |
| `ChatService.ts` | Extiende BaseService. **postStep(step, uuid, context, is_feedback)**: POST a CHAT_ROUTES.step; si no hay API real, simula. **getLogs(step, uuid)**: GET logs. **getArtifacts(step, uuid)**: GET lista de artifacts. **getArtifactDownload(step, uuid, artifactId)**: GET artifact por id, devuelve JSON. En todos, si no hay `VITE_API_URL`/`VITE_API_BASE_URL` usa respuestas simuladas. |
| `ChatView.vue` | **Vista principal**: textarea + Enviar, grid de 6 cajas (estado PENDING/RUNNING/COMPLETED), por caja completada botones Ver logs / Ver artifacts y paneles (varios abiertos a la vez). Tabla de artifacts con nombre y botón Descargar (llama fetchArtifactDownload y descarga .json). Sección de aprobación (Aprobar, Rechazar, Ver logs) cuando hay pendingApprovalMessage. Estado local: openLogsBoxIndices, boxLogsByIndex, boxArtifactsByIndex, etc. |
| `MessageBubble.vue` | Renderiza un mensaje (texto, hora) y, si aplica, el componente AgentApproval. |
| `AgentApproval.vue` | Botones Aprobar, Rechazar, Ver logs para el mensaje que requiere aprobación. |
| `MessageList.vue` / `MessageInput.vue` | Componentes de lista e input de mensajes (si se usan en alguna vista de chat clásico; la vista principal es tipo pipeline). |

---

## 4. Cómo conectarlo con el backend

### 4.1 Variables de entorno

El frontend usa **Vite**, así que las variables deben tener el prefijo `VITE_`. Crea en la raíz del frontend (junto a `package.json`) un archivo `.env` o `.env.local`:

```env
# Una de las dos (o ambas; se usa la que esté definida)
VITE_API_BASE_URL=http://localhost:8000
# o
VITE_API_URL=http://localhost:8000
```

Sustituye `http://localhost:8000` por la URL base de tu API (sin barra final). Si **ninguna** de estas variables está definida, el frontend **no llama al backend** y usa solo la lógica de simulación interna.

### 4.2 Endpoints que debe implementar el backend

Todos bajo la **misma base** que configures en `VITE_API_BASE_URL` / `VITE_API_URL`. El frontend añade el prefijo `/api` en las rutas (ver `ApiRoutesUtil.ts`).

| Método | Ruta (path) | Query / Body | Descripción |
|--------|-------------|--------------|-------------|
| **POST** | `/api/chat/step` | Body: `{ step, uuid, context, is_feedback }` | Ejecuta el agente del paso indicado (1–6). Si `is_feedback` es true, es un reenvío tras rechazo. Respuesta: `{ message: string }`. |
| **GET** | `/api/chat/logs` | `?step=1&uuid=...` | Devuelve los logs del agente para ese step y uuid. Respuesta: `{ logs: string[] }`. |
| **GET** | `/api/chat/artifacts` | `?step=1&uuid=...` | Lista de artifacts de esa etapa. Respuesta: `{ artifacts: [ { id, name }, ... ] }`. |
| **GET** | `/api/chat/artifacts/download` | `?step=1&uuid=...&id=<id_artifact>` | Contenido del artifact en JSON. El frontend lo recibe y genera un archivo `.json` para descargar. |

Resumen de contratos:

- **POST /api/chat/step**  
  - Request: `PostStepRequestInterface` (step, uuid, context, is_feedback).  
  - Response: `PostStepResponseInterface` (message).

- **GET /api/chat/logs**  
  - Response: `GetLogsResponseInterface` (logs: string[]).

- **GET /api/chat/artifacts**  
  - Response: `GetArtifactsResponseInterface` (artifacts: array de { id, name }).

- **GET /api/chat/artifacts/download**  
  - Response: cuerpo JSON arbitrario (el frontend lo guarda tal cual en el .json descargado).

---

## 5. Código a revisar al conectar con el backend

### 5.1 Dónde se decide si se usa API real o simulación

En **`ChatService.ts`** todas las funciones tienen este patrón:

```ts
const useRealApi = !!(import.meta.env.VITE_API_URL ?? import.meta.env.VITE_API_BASE_URL)
if (useRealApi) {
  // llamada real
} else {
  // simulación
}
```

- Revisa que en tu entorno de desarrollo/producción exista `.env` (o `.env.production`) con `VITE_API_BASE_URL` o `VITE_API_URL` para que `useRealApi` sea true cuando quieras usar el backend.

### 5.2 Formato de las respuestas del backend

- **`ChatApiInterface.ts`**: si el backend devuelve otros nombres de campos o estructuras distintas, hay que ajustar estas interfaces y, si hace falta, **mapear** en `ChatService` (por ejemplo transformar `data.result` a `data.message` antes de devolver).
- **PostStepResponseInterface**: el frontend espera `{ message: string }`. Si el backend devuelve algo distinto (p. ej. `{ text: string }`), hay que cambiar la interfaz y en `ChatService.postStep` devolver `{ message: data.text }` (o el campo que corresponda).

### 5.3 CORS

El navegador hará peticiones a otro origen (tu API). El backend debe permitir CORS para ese origen (ej. `http://localhost:5173` en dev). Si no, verás errores de CORS en la consola y las peticiones fallarán.

### 5.4 Delay artificial en POST step

En `ChatService.ts` hay un delay fijo antes de la llamada real:

```ts
await new Promise((r) => setTimeout(r, REST_ROUND_TRIP_DELAY_MS))
```

Puedes **eliminarlo** o reducirlo cuando el backend responda en tiempo real, para no retrasar la UI sin necesidad.

### 5.5 Descarga de artifact

La descarga se hace en **ChatView.vue** en `handleDownloadArtifact`: se llama a `fetchArtifactDownload(step, uuid, art.id)`, se obtiene un objeto JSON y se genera un blob + enlace de descarga con nombre derivado de `art.name`. Si el backend devuelve el JSON con otra estructura (p. ej. envuelto en `{ data: ... }`), habría que ajustar en el servicio o en el handler para pasar a `JSON.stringify` el objeto que quieras guardar en el .json.

---

## 6. Cómo ejecutar el proyecto

```bash
cd frontend
npm install
npm run dev
```

Abre la URL que indique Vite (por ejemplo `http://localhost:5173`). Para probar con backend, configura `VITE_API_BASE_URL` o `VITE_API_URL` en `.env` y reinicia `npm run dev`.

Salida en `dist/`. Revisa que en el entorno de producción las variables `VITE_*` estén definidas en el proceso de build (no solo en el servidor).
