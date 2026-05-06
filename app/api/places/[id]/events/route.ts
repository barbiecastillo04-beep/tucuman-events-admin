import { NextResponse } from 'next/server';
import db, { Event, logAudit, createNotification } from '@/lib/db';

export async function GET(request: Request, { params }: { params: { id: string } }) {
  try {
    const events = db.prepare('SELECT * FROM events WHERE place_id = ? ORDER BY date ASC').all(params.id) as Event[];
    return NextResponse.json(events);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(request: Request, { params }: { params: { id: string } }) {
  try {
    const body = await request.json();
    const newId = crypto.randomUUID();
    const createdAt = new Date().toISOString();

    const insertStmt = db.prepare(`
      INSERT INTO events (id, place_id, title, date, price, description, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);

    insertStmt.run(
      newId,
      params.id,
      body.title,
      body.date,
      body.price,
      body.description || '',
      createdAt
    );

    logAudit('CREATE', 'Event', newId, { title: body.title, place_id: params.id });
    createNotification(`Se programó un nuevo evento: "${body.title}"`);

    const newEvent = db.prepare('SELECT * FROM events WHERE id = ?').get(newId) as Event;
    return NextResponse.json(newEvent, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
