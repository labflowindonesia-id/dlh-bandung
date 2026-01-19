import { NextRequest, NextResponse } from 'next/server';
import { parameterService } from '@/lib/services/parameter.service';
import { createClient } from '@/lib/supabase/server';

// GET - List parameters for an instrument
export async function GET(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const supabase = await createClient();
        const { data: { user } } = await supabase.auth.getUser();

        if (!user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const { id: instrumentId } = await params;
        const parameters = await parameterService.getByInstrument(instrumentId);

        return NextResponse.json({ parameters });
    } catch (error) {
        console.error('Error fetching parameters:', error);
        return NextResponse.json(
            { error: 'Failed to fetch parameters' },
            { status: 500 }
        );
    }
}

// POST - Create a new parameter for an instrument
export async function POST(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const supabase = await createClient();
        const { data: { user } } = await supabase.auth.getUser();

        if (!user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const { id: instrumentId } = await params;
        const body = await request.json();

        const { parameterName, defaultUnit } = body;

        if (!parameterName || typeof parameterName !== 'string') {
            return NextResponse.json(
                { error: 'Parameter name is required' },
                { status: 400 }
            );
        }

        const parameter = await parameterService.create({
            instrumentId,
            parameterName: parameterName.trim(),
            defaultUnit: defaultUnit?.trim() || null,
        });

        return NextResponse.json({ parameter }, { status: 201 });
    } catch (error) {
        console.error('Error creating parameter:', error);
        return NextResponse.json(
            { error: 'Failed to create parameter' },
            { status: 500 }
        );
    }
}
