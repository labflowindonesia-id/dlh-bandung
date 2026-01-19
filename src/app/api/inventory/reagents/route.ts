import { NextRequest, NextResponse } from 'next/server';
import { reagentService } from '@/lib/services';

export async function GET(request: NextRequest) {
    try {
        const { searchParams } = new URL(request.url);

        // Pagination params
        const page = parseInt(searchParams.get('page') || '1');
        const limit = parseInt(searchParams.get('limit') || '20');

        const filters = {
            search: searchParams.get('search') || undefined,
            status: searchParams.get('status') || undefined,
            location: searchParams.get('location') || undefined,
        };

        const reagents = await reagentService.getAll(filters);

        // Calculate pagination
        const totalCount = reagents.length;
        const totalPages = Math.ceil(totalCount / limit);
        const startIndex = (page - 1) * limit;
        const paginatedData = reagents.slice(startIndex, startIndex + limit);

        return NextResponse.json({
            data: paginatedData,
            pagination: {
                page,
                limit,
                totalCount,
                totalPages,
            }
        });
    } catch (error) {
        console.error('Get reagents API error:', error);
        return NextResponse.json(
            { error: 'Terjadi kesalahan server' },
            { status: 500 }
        );
    }
}

export async function POST(request: NextRequest) {
    try {
        const body = await request.json();

        if (!body.reagentName || !body.storageLocation || !body.form) {
            return NextResponse.json(
                { error: 'Nama reagen, lokasi, dan bentuk harus diisi' },
                { status: 400 }
            );
        }

        const reagent = await reagentService.create(body);
        return NextResponse.json({ reagent }, { status: 201 });
    } catch (error) {
        console.error('Create reagent API error:', error);
        return NextResponse.json(
            { error: 'Terjadi kesalahan server' },
            { status: 500 }
        );
    }
}
