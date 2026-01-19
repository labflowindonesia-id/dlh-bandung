import { NextRequest, NextResponse } from 'next/server';
import { trainingService } from '@/lib/services';

export async function GET(request: NextRequest) {
    try {
        const { searchParams } = new URL(request.url);

        // Pagination params
        const page = parseInt(searchParams.get('page') || '1');
        const limit = parseInt(searchParams.get('limit') || '20');
        const search = searchParams.get('search') || '';

        let trainingSets = await trainingService.getAll();

        // Apply search filter
        if (search) {
            const searchLower = search.toLowerCase();
            trainingSets = trainingSets.filter(ts =>
                ts.trainingName.toLowerCase().includes(searchLower)
            );
        }

        // Calculate pagination
        const totalCount = trainingSets.length;
        const totalPages = Math.ceil(totalCount / limit);
        const startIndex = (page - 1) * limit;
        const paginatedData = trainingSets.slice(startIndex, startIndex + limit);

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
        console.error('Training GET error:', error);
        return NextResponse.json(
            { error: 'Gagal mengambil data training sets' },
            { status: 500 }
        );
    }
}

export async function POST(request: NextRequest) {
    try {
        const body = await request.json();

        // Validate required fields
        if (!body.trainingName) {
            return NextResponse.json(
                { error: 'Nama training wajib diisi' },
                { status: 400 }
            );
        }

        const trainingSet = await trainingService.create({
            trainingName: body.trainingName,
            participantsPerSet: body.participantsPerSet || 1,
            items: body.items || [],
        });

        return NextResponse.json({ trainingSet }, { status: 201 });
    } catch (error) {
        console.error('Training POST error:', error);
        return NextResponse.json(
            { error: 'Gagal membuat training set baru' },
            { status: 500 }
        );
    }
}
