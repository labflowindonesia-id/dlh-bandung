import { NextRequest, NextResponse } from 'next/server';
import { instrumentService } from '@/lib/services';

export async function GET(request: NextRequest) {
    try {
        const { searchParams } = new URL(request.url);

        // Pagination params
        const page = parseInt(searchParams.get('page') || '1');
        const limit = parseInt(searchParams.get('limit') || '20');
        const search = searchParams.get('search') || '';

        const filters = {
            status: searchParams.get('status') || undefined,
            type: searchParams.get('type') || undefined,
        };

        let instruments = await instrumentService.getAll(filters);

        // Apply search filter
        if (search) {
            const searchLower = search.toLowerCase();
            instruments = instruments.filter(inst =>
                inst.name.toLowerCase().includes(searchLower) ||
                inst.brand?.toLowerCase().includes(searchLower) ||
                inst.model?.toLowerCase().includes(searchLower) ||
                inst.location.toLowerCase().includes(searchLower)
            );
        }

        // Calculate pagination
        const totalCount = instruments.length;
        const totalPages = Math.ceil(totalCount / limit);
        const startIndex = (page - 1) * limit;
        const paginatedData = instruments.slice(startIndex, startIndex + limit);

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
        console.error('Get instruments API error:', error);
        return NextResponse.json(
            { error: 'Terjadi kesalahan server' },
            { status: 500 }
        );
    }
}

export async function POST(request: NextRequest) {
    try {
        const body = await request.json();

        if (!body.name || !body.assetType || !body.location) {
            return NextResponse.json(
                { error: 'Nama, tipe aset, dan lokasi harus diisi' },
                { status: 400 }
            );
        }

        const instrument = await instrumentService.create(body);
        return NextResponse.json({ instrument }, { status: 201 });
    } catch (error) {
        console.error('Create instrument API error:', error);
        return NextResponse.json(
            { error: 'Terjadi kesalahan server' },
            { status: 500 }
        );
    }
}
