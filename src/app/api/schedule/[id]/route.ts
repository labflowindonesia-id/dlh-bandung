import { NextRequest, NextResponse } from 'next/server';
import { db, schema } from '@/lib/db';
import { eq } from 'drizzle-orm';
import { instrumentService } from '@/lib/services';
import { createClient } from '@/lib/supabase/server';

// PUT - Update a schedule event (plan)
export async function PUT(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const supabase = await createClient();
        const { data: { user } } = await supabase.auth.getUser();

        if (!user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const { id: eventId } = await params;
        const body = await request.json();

        const { date, location, description } = body;

        const updateData: Record<string, unknown> = {
            updatedAt: new Date(),
        };

        if (date) updateData.date = date;
        if (location !== undefined) updateData.location = location;
        if (description !== undefined) updateData.description = description;

        const [event] = await db
            .update(schema.scheduleEvents)
            .set(updateData)
            .where(eq(schema.scheduleEvents.id, eventId))
            .returning();

        if (!event) {
            return NextResponse.json({ error: 'Event not found' }, { status: 404 });
        }

        return NextResponse.json({ event });
    } catch (error) {
        console.error('Error updating schedule event:', error);
        return NextResponse.json(
            { error: 'Failed to update schedule event' },
            { status: 500 }
        );
    }
}

// DELETE - Cancel a calibration plan (with reason)
export async function DELETE(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const supabase = await createClient();
        const { data: { user } } = await supabase.auth.getUser();

        if (!user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const { id: eventId } = await params;
        const body = await request.json().catch(() => ({}));

        const reason = body.reason || 'Dibatalkan oleh user';

        await instrumentService.cancelCalibrationPlan(eventId, reason);

        return NextResponse.json({ success: true });
    } catch (error) {
        console.error('Error cancelling schedule event:', error);
        return NextResponse.json(
            { error: 'Failed to cancel schedule event' },
            { status: 500 }
        );
    }
}
