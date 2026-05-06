import { NextResponse } from 'next/server';
import db, { logAudit, createNotification } from '@/lib/db';

export async function PUT(request: Request, { params }: { params: { id: string } }) {
  try {
    const data = await request.json();
    
    const stmt = db.prepare(`
      UPDATE places 
      SET name = ?, location = ?, category = ?, is_active = ?
      WHERE id = ?
    `);

    const result = stmt.run(data.name, data.location, data.category, data.is_active !== undefined ? data.is_active : 1, params.id);

    if (result.changes === 0) {
      return NextResponse.json({ error: 'Place not found' }, { status: 404 });
    }

    logAudit('UPDATE', 'Place', params.id, { name: data.name, active: data.is_active });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error updating place:', error);
    return NextResponse.json({ error: 'Error updating place' }, { status: 500 });
  }
}

export async function DELETE(request: Request, { params }: { params: { id: string } }) {
  try {
    const stmt = db.prepare('DELETE FROM places WHERE id = ?');
    const result = stmt.run(params.id);

    if (result.changes === 0) {
      return NextResponse.json({ error: 'Place not found' }, { status: 404 });
    }

    logAudit('DELETE', 'Place', params.id);
    createNotification(`Se eliminó un lugar (ID: ${params.id.slice(0, 8)}...)`);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting place:', error);
    return NextResponse.json({ error: 'Error deleting place' }, { status: 500 });
  }
}
