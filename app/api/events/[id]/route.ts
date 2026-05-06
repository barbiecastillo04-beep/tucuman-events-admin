import { NextResponse } from 'next/server';
import db, { Event, logAudit, createNotification } from '@/lib/db';

export async function PUT(request: Request, { params }: { params: { id: string } }) {
  try {
    const body = await request.json();
    
    const updateStmt = db.prepare(`
      UPDATE events 
      SET title = ?, date = ?, price = ?, description = ?
      WHERE id = ?
    `);

    updateStmt.run(
      body.title,
      body.date,
      body.price,
      body.description || '',
      params.id
    );

    logAudit('UPDATE', 'Event', params.id, { title: body.title });

    const updatedEvent = db.prepare('SELECT * FROM events WHERE id = ?').get(params.id) as Event;
    return NextResponse.json(updatedEvent);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(request: Request, { params }: { params: { id: string } }) {
  try {
    db.prepare('DELETE FROM events WHERE id = ?').run(params.id);
    logAudit('DELETE', 'Event', params.id);
    createNotification(`Se canceló/eliminó un evento (ID: ${params.id.slice(0, 8)}...)`);
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
