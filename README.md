# Sistema de Gestión de Bares y Eventos (Tucumán)

Este proyecto fue desarrollado para cumplir con la consigna de la pasantía. Implementa las 4 partes requeridas:

1. **Obtención de Datos (Parte 1)**: Se utiliza un dataset de prueba (`data/mock_data.json`) que simula la respuesta sucia de una web o API pública (simulando scraping o APIs externas). Extrae datos de manera controlada y sin bloqueos.
2. **CRUD Completo (Parte 2)**: Interfaz en Next.js conectada a SQLite (`better-sqlite3`) para Listar, Crear, Editar, Eliminar y Desactivar Bares y Eventos vinculados a esos bares.
3. **Automatización (Parte 3)**: Un script (`scripts/sync.ts`) que emula herramientas como n8n/Make. Ejecuta la carga masiva de datos y registra el proceso en consola (logs).
4. **Inteligencia Artificial (Parte 4)**: Se utiliza la API de Google Gemini en dos flujos diferentes:
   - *Modo Automático*: Durante la sincronización, clasifica lugares, normaliza direcciones y detecta duplicados léxicos cruzando con la base de datos.
   - *Modo Manual (Tiempo Real)*: Si el usuario intenta agregar un lugar por la interfaz, Gemini evalúa la base de datos en milisegundos y bloquea la operación si determina que es un duplicado.

## Bonus Implementados
- ✅ Dashboard visual premium con Glassmorphism y CSS moderno.
- ✅ Gestión avanzada de relaciones (Eventos asociados a cada Bar).
- ✅ Detección de duplicados en tiempo real (Frontend + AI).
- ✅ Historial de cambios (Log de auditoría integrado en el Dashboard).
- ✅ Sistema de notificaciones (Simulación in-app y logs de backend listos para Webhooks de Slack/Email).

## Requisitos
- Node.js (v18 o superior recomendado)
- Una API Key de Google Gemini (Gratuita)

## Instrucciones para ejecutar

### 1. Configuración Inicial
Abre una terminal en esta carpeta (`tucuman-events-admin`) y ejecuta:
\`\`\`bash
npm install
\`\`\`

### 2. Configurar Inteligencia Artificial
Copia el archivo \`.env.example\` a \`.env\` y pega tu clave de API:
\`\`\`bash
cp .env.example .env
\`\`\`
Abre \`.env\` y reemplaza \`"pega_tu_api_key_aqui"\` con tu clave de Google Gemini.

### 3. Iniciar la Interfaz Web (CRUD)
Para abrir el Dashboard y ver la base de datos:
\`\`\`bash
npm run dev
\`\`\`
Luego, abre tu navegador en [http://localhost:3000](http://localhost:3000)

*(Notarás que al principio estará vacío, o puedes agregar cosas manualmente).*

### 4. Ejecutar el Flujo de Automatización e IA
Para probar el proceso que obtiene datos, usa IA para limpiarlos y los guarda en la base de datos, ejecuta en otra terminal:
\`\`\`bash
npm run sync
\`\`\`
Verás en la consola (logs) cómo la IA procesa cada lugar y detecta los duplicados.
Una vez que finalice, actualiza el Dashboard (http://localhost:3000) para ver los datos limpios.

## Tecnologías Utilizadas
- **Frontend / Backend**: Next.js (App Router), React, TypeScript.
- **Base de Datos**: SQLite (`better-sqlite3`).
- **IA**: Google Gemini (`@google/genai`).
- **Estilos**: Vanilla CSS moderno.

---

## Parte 5: Criterio Técnico (Respuestas a la Consigna)

### ¿Cómo evitás duplicados?
Los duplicados se evitan combinando la validación del backend y la capacidad semántica de la Inteligencia Artificial (Gemini). Cuando entra un nuevo registro (ya sea en carga masiva o creación manual), el sistema lee la base de datos actual y se la pasa a la IA como "contexto". La IA evalúa y decide si "Bar Irlanda" e "Irlanda Bar" son lo mismo basándose en reglas semánticas y proximidad de dirección. Si hay coincidencia, la inserción se descarta o bloquea, devolviendo un error HTTP `409 Conflict`.

### ¿Cómo escalarías este sistema?
1. **Base de Datos:** Migraría de SQLite local a PostgreSQL (ej. Supabase) para soportar múltiples conexiones concurrentes reales.
2. **Arquitectura:** Separaría el job de sincronización en una arquitectura de colas (RabbitMQ o AWS SQS) o usaría n8n/Make real conectado vía Webhooks al endpoint.
3. **Caché:** Agregaría Redis para no tener que consultar toda la base de datos cada vez que la IA necesita el contexto de los lugares existentes.
4. **Búsqueda Vectorial:** Usaría Embeddings para comparar duplicados matemáticamente en lugar de pasar toda la base de datos en el prompt a la IA, lo cual abarata los costos y acelera enormemente la velocidad.

### ¿Qué problemas puede tener este flujo?
1. **Costos y Limites de IA:** Pasar toda la base de datos a Gemini cada vez que se agrega un lugar funciona bien con 50 registros, pero con 10,000 registros superará el límite de tokens y será muy lento y costoso.
2. **Falsos Positivos:** La IA podría equivocarse y asumir que un "Bar Pepe" en "Calle 1" es el mismo que otro "Bar Pepe" en "Calle 1" cuando en realidad uno es un kiosko. El bloqueo estricto puede ser un problema sin revisión humana.

### ¿Cómo mejorarías la calidad de los datos?
En lugar de depender exclusivamente de la IA interpretando strings, usaría la API de Google Maps (Places API) para buscar el nombre propuesto y obtener el `place_id` exacto de Google. De esta forma, los duplicados se filtrarían infaliblemente mediante un ID unívoco global y las direcciones quedarían perfectamente normalizadas.
