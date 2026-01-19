import { NextRequest, NextResponse } from 'next/server';
import { parameterService } from '@/lib/services/parameter.service';
import { createClient } from '@/lib/supabase/server';

// DELETE - Delete a parameter
export async function DELETE(
    request: NextRequest,
    { params }: { params: Promise<{ id: string; parameterId: string }> }
) {
    try {
        const supabase = await createClient();
        const { data: { user } } = await supabase.auth.getUser();

        if (!user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const { parameterId } = await params;
        const success = await parameterService.delete(parameterId);

        if (!success) {
            return NextResponse.json(
                { error: 'Cannot delete parameter that is referenced by calibration data' },
                { status: 400 }
            );
        }

        return NextResponse.json({ success: true });
    } catch (error) {
        console.error('Error deleting parameter:', error);
        return NextResponse.json(
            { error: 'Failed to delete parameter' },
            { status: 500 }
        );
    }
}
