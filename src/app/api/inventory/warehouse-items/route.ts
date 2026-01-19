import { NextResponse } from 'next/server';
import { warehouseItemService } from '@/lib/services/warehouse-item.service';

export async function GET(request: Request) {
    try {
        const { searchParams } = new URL(request.url);

        // Pagination params
        const page = parseInt(searchParams.get('page') || '1');
        const limit = parseInt(searchParams.get('limit') || '20');
        const search = searchParams.get('search') || '';

        const category = searchParams.get('category') || undefined;

        let items = await warehouseItemService.getAll(category);

        // Apply search filter
        if (search) {
            const searchLower = search.toLowerCase();
            items = items.filter(item =>
                item.name.toLowerCase().includes(searchLower)
            );
        }

        // Calculate pagination
        const totalCount = items.length;
        const totalPages = Math.ceil(totalCount / limit);
        const startIndex = (page - 1) * limit;
        const paginatedData = items.slice(startIndex, startIndex + limit);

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
        console.error('Error fetching warehouse items:', error);
        return NextResponse.json(
            { error: 'Gagal mengambil data warehouse items' },
            { status: 500 }
        );
    }
}

export async function POST(request: Request) {
    try {
        const body = await request.json();

        const item = await warehouseItemService.create(body);

        return NextResponse.json({ data: item }, { status: 201 });
    } catch (error) {
        console.error('Error creating warehouse item:', error);
        return NextResponse.json(
            { error: 'Gagal menambahkan warehouse item' },
            { status: 500 }
        );
    }
}
