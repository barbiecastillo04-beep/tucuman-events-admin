import fs from 'fs';
import path from 'path';
import Database from 'better-sqlite3';
import { GoogleGenAI } from '@google/genai';

// Cargar variables de entorno manualmente para no depender de librerías extra en el script
const envPath = path.resolve(process.cwd(), '.env');
if (fs.existsSync(envPath)) {
  const envContent = fs.readFileSync(envPath, 'utf-8');
  envContent.split('\n').forEach(line => {
    const match = line.match(/^\s*([\w.-]+)\s*=\s*(.*)?\s*$/);
    if (match) {
      process.env[match[1]] = match[2].replace(/^['"]|['"]$/g, '');
    }
  });
}

const API_KEY = process.env.GEMINI_API_KEY;
if (!API_KEY) {
  console.error("❌ ERROR: No se encontró la variable GEMINI_API_KEY en el archivo .env");
  process.exit(1);
}

const ai = new GoogleGenAI({ apiKey: API_KEY });

const db = new Database(path.join(process.cwd(), 'data', 'places.db'));

// Asegurar que la tabla existe (por si corren el script antes de abrir la app)
db.exec(`
  CREATE TABLE IF NOT EXISTS places (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    location TEXT NOT NULL,
    category TEXT NOT NULL,
    source TEXT NOT NULL,
    fetch_date TEXT NOT NULL,
    is_active INTEGER DEFAULT 1
  )
`);

async function runSync() {
  console.log("==========================================");
  console.log("🚀 Iniciando automatización (Sincronización)");
  console.log("==========================================");

  // 1. Obtener datos mock (simulando API / Web Scraping)
  const mockDataPath = path.join(process.cwd(), 'data', 'mock_data.json');
  const rawData = JSON.parse(fs.readFileSync(mockDataPath, 'utf-8'));
  console.log(`📥 Obtenidos ${rawData.length} registros desde la fuente externa.`);

  // Obtener lugares existentes para detectar duplicados con IA
  const existingPlaces = db.prepare('SELECT id, name, location FROM places').all();
  const existingContext = existingPlaces.length > 0 
    ? "Base de datos actual:\n" + existingPlaces.map((p: any) => `- ID: ${p.id} | Nombre: ${p.name} | Dirección: ${p.location}`).join("\n")
    : "La base de datos está vacía.";

  for (const item of rawData) {
    console.log(`\n⏳ Procesando con IA: "${item.raw_name}"...`);
    
    const prompt = `
      Eres un asistente experto en procesamiento de datos y limpieza de información de negocios en Tucumán, Argentina.
      Tengo este registro nuevo obtenido por scraping:
      - Nombre Original: ${item.raw_name}
      - Dirección Original: ${item.raw_address}
      
      ${existingContext}
      
      TAREAS:
      1. Limpia y normaliza el Nombre (quita palabras como "Tucumán", "sucursal", y capitaliza correctamente).
      2. Normaliza la Dirección (asume San Miguel de Tucumán si no se especifica, usa mayúsculas correctas, ej: "Catamarca 380, San Miguel de Tucumán").
      3. Clasifica el lugar en UNA de estas categorías: Bar, Boliche, Restaurante, Café, Evento/Recital, Otro.
      4. Detecta Duplicados: Revisa la base de datos actual. ¿Este lugar es el mismo que alguno existente (incluso si está escrito distinto)?
      
      Responde EXCLUSIVAMENTE con un JSON válido usando esta estructura exacta y nada más (sin bloques de código markdown):
      {
        "normalized_name": "Nombre Limpio",
        "normalized_address": "Dirección Limpia",
        "category": "Categoría",
        "is_duplicate": true o false,
        "duplicate_of_id": "el ID del duplicado si is_duplicate es true, sino null",
        "reason": "Breve explicación de la decisión"
      }
    `;

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
      });

      let aiText = response.text || "";
      // Limpiar markdown si Gemini lo agregó a pesar de la instrucción
      if (aiText.includes("```json")) {
        aiText = aiText.split("```json")[1].split("```")[0].trim();
      } else if (aiText.includes("```")) {
         aiText = aiText.split("```")[1].split("```")[0].trim();
      }

      const result = JSON.parse(aiText);

      console.log(`🧠 Decisión de IA: ${result.reason}`);

      if (result.is_duplicate) {
        console.log(`⚠️ Descartado: Detectado como duplicado de ID ${result.duplicate_of_id}`);
        continue;
      }

      // Evitar duplicados exactos en nombre (por si falla la IA)
      const exactMatch = db.prepare('SELECT id FROM places WHERE name = ? COLLATE NOCASE').get(result.normalized_name);
      if (exactMatch) {
        console.log(`⚠️ Descartado: Ya existe un registro con el nombre exacto "${result.normalized_name}"`);
        continue;
      }

      // Insertar en BD
      const newId = crypto.randomUUID();
      const fetchDate = new Date().toISOString();
      const insertStmt = db.prepare(`
        INSERT INTO places (id, name, location, category, source, fetch_date, is_active)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `);

      insertStmt.run(
        newId, 
        result.normalized_name, 
        result.normalized_address, 
        result.category, 
        "Mock/Scraping", 
        fetchDate, 
        1
      );

      console.log(`✅ Guardado: ${result.normalized_name} (${result.category}) - ${result.normalized_address}`);

    } catch (error: any) {
      console.error(`❌ Error procesando ${item.raw_name}:`, error.message);
    }
  }

  console.log("\n==========================================");
  console.log("🏁 Sincronización finalizada");
  console.log("==========================================");
}

runSync();
