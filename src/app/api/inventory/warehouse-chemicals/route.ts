import { NextResponse } from 'next/server';
import { warehouseChemicalService } from '@/lib/services/warehouse-chemical.service';

export async function GET(request: Request) {
    try {
        const { searchParams } = new URL(request.url);

        // Pagination params
        const page = parseInt(searchParams.get('page') || '1');
        const limit = parseInt(searchParams.get('limit') || '20');
        const search = searchParams.get('search') || '';

        const status = searchParams.get('status') || undefined;

        const chemicals = await warehouseChemicalService.getAll(status);

        // Calculate days until expiry for each chemical
        let chemicalsWithExpiry = chemicals.map(chemical => {
            const expiredDate = new Date(chemical.expiredDate);
            const today = new Date();
            const diffTime = expiredDate.getTime() - today.getTime();
            const daysUntilExpiry = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

            return {
                ...chemical,
                daysUntilExpiry,
            };
        });

        // Apply search filter
        if (search) {
            const searchLower = search.toLowerCase();
            chemicalsWithExpiry = chemicalsWithExpiry.filter(chem =>
                chem.name.toLowerCase().includes(searchLower)
            );
        }

        // Calculate pagination
        const totalCount = chemicalsWithExpiry.length;
        const totalPages = Math.ceil(totalCount / limit);
        const startIndex = (page - 1) * limit;
        const paginatedData = chemicalsWithExpiry.slice(startIndex, startIndex + limit);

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
        console.error('Error fetching warehouse chemicals:', error);
        return NextResponse.json(
            { error: 'Gagal mengambil data warehouse chemicals' },
            { status: 500 }
        );
    }
}

export async function POST(request: Request) {
    try {
        const body = await request.json();

        const chemical = await warehouseChemicalService.create(body);

        return NextResponse.json({ data: chemical }, { status: 201 });
    } catch (error) {
        console.error('Error creating warehouse chemical:', error);
        return NextResponse.json(
            { error: 'Gagal menambahkan warehouse chemical' },
            { status: 500 }
        );
    }
}
