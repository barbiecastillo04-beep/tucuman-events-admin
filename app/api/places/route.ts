import { NextResponse } from 'next/server';
import db, { Place, logAudit, createNotification } from '@/lib/db';
import { GoogleGenAI } from '@google/genai';

export async function GET() {
  try {
    const places = db.prepare('SELECT * FROM places ORDER BY fetch_date DESC').all() as Place[];
    return NextResponse.json(places);
  } catch (error) {
    console.error('Error fetching places:', error);
    return NextResponse.json({ error: 'Error fetching places' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const data = await request.json();
    
    // Basic validation
    if (!data.name || !data.location || !data.category) {
      return NextResponse.json({ error: 'Faltan campos requeridos' }, { status: 400 });
    }

    // AI Duplicate Check
    const API_KEY = process.env.GEMINI_API_KEY;
    if (API_KEY) {
      const ai = new GoogleGenAI({ apiKey: API_KEY });
      const existingPlaces = db.prepare('SELECT id, name, location FROM places').all();
      const existingContext = existingPlaces.length > 0 
        ? "Base de datos actual:\n" + existingPlaces.map((p: any) => `- ID: ${p.id} | Nombre: ${p.name} | Dirección: ${p.location}`).join("\n")
        : "La base de datos está vacía.";

      const prompt = `
        Eres un asistente experto en procesamiento de datos y limpieza de información de negocios en Tucumán, Argentina.
        Tengo este registro propuesto por un usuario:
        - Nombre: ${data.name}
        - Dirección: ${data.location}
        
        ${existingContext}
        
        TAREAS:
        1. Detecta Duplicados: Revisa la base de datos actual. ¿Este lugar propuesto es el mismo que alguno existente (incluso si está escrito un poco distinto o si están en la misma dirección pero no está claro, asume que es el mismo si hay indicios fuertes)?
        2. Proporciona una explicación breve.
        
        Responde EXCLUSIVAMENTE con un JSON válido usando esta estructura exacta y nada más:
        {
          "is_duplicate": true o false,
          "reason": "Breve explicación de la decisión"
        }
      `;

      try {
        const response = await ai.models.generateContent({
          model: 'gemini-2.5-flash',
          contents: prompt,
        });

        let aiText = response.text || "";
        if (aiText.includes("\`\`\`json")) {
          aiText = aiText.split("\`\`\`json")[1].split("\`\`\`")[0].trim();
        } else if (aiText.includes("\`\`\`")) {
           aiText = aiText.split("\`\`\`")[1].split("\`\`\`")[0].trim();
        }

        const result = JSON.parse(aiText);

        if (result.is_duplicate) {
          return NextResponse.json({ error: `La IA detectó un duplicado: ${result.reason}` }, { status: 409 });
        }
      } catch (aiError) {
        console.error("AI Check failed, proceeding normally:", aiError);
      }
    }

    const id = data.id || crypto.randomUUID();
    const source = data.source || 'Manual';
    const fetch_date = data.fetch_date || new Date().toISOString();
    const is_active = data.is_active !== undefined ? data.is_active : 1;

    const stmt = db.prepare(`
      INSERT INTO places (id, name, location, category, source, fetch_date, is_active)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);

    stmt.run(id, data.name, data.location, data.category, source, fetch_date, is_active);

    logAudit('CREATE', 'Place', id, { name: data.name });
    createNotification(`Se creó el lugar "${data.name}"`);

    return NextResponse.json({ 
      id, name: data.name, location: data.location, category: data.category, source, fetch_date, is_active 
    }, { status: 201 });
  } catch (error) {
    console.error('Error creating place:', error);
    return NextResponse.json({ error: 'Error creando el lugar' }, { status: 500 });
  }
}
