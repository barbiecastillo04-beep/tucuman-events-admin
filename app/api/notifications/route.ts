import { NextResponse } from 'next/server';
import db, { Notification } from '@/lib/db';

export async function GET() {
  try {
    const notifications = db.prepare('SELECT * FROM notifications ORDER BY timestamp DESC LIMIT 20').all() as Notification[];
    return NextResponse.json(notifications);
  } catch (error) {
    console.error('Error fetching notifications:', error);
    return NextResponse.json({ error: 'Error fetching notifications' }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const body = await request.json();
    if (body.markAllRead) {
      db.prepare('UPDATE notifications SET is_read = 1 WHERE is_read = 0').run();
    } else if (body.id) {
      db.prepare('UPDATE notifications SET is_read = 1 WHERE id = ?').run(body.id);
    }
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error updating notifications:', error);
    return NextResponse.json({ error: 'Error updating notifications' }, { status: 500 });
  }
}
