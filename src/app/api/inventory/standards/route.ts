import { NextRequest, NextResponse } from 'next/server';
import { standardService } from '@/lib/services';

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

        const standards = await standardService.getAll(filters);

        // Calculate pagination
        const totalCount = standards.length;
        const totalPages = Math.ceil(totalCount / limit);
        const startIndex = (page - 1) * limit;
        const paginatedData = standards.slice(startIndex, startIndex + limit);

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
        console.error('Standards GET error:', error);
        return NextResponse.json(
            { error: 'Gagal mengambil data standards' },
            { status: 500 }
        );
    }
}

export async function POST(request: NextRequest) {
    try {
        const body = await request.json();

        // Validate required fields
        if (!body.standardName || !body.form || !body.storageLocation) {
            return NextResponse.json(
                { error: 'Nama standar, form, dan lokasi penyimpanan wajib diisi' },
                { status: 400 }
            );
        }

        const standard = await standardService.create({
            standardName: body.standardName,
            casNumber: body.casNumber || null,
            chemicalFormula: body.chemicalFormula || null,
            supplier: body.supplier || null,
            sizeValue: body.sizeValue || null,
            sizeUnit: body.sizeUnit || null,
            form: body.form,
            storageLocation: body.storageLocation,
            msdsDocument: body.msdsDocument || null,
            photo: body.productPhoto || body.photo || null,
            minimumStockLevel: body.minimumStockLevel || 0,
        });

        return NextResponse.json({ standard }, { status: 201 });
    } catch (error) {
        console.error('Standards POST error:', error);
        return NextResponse.json(
            { error: 'Gagal membuat standard baru' },
            { status: 500 }
        );
    }
}
