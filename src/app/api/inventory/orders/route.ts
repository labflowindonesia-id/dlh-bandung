import { NextRequest, NextResponse } from 'next/server';
import { orderService, authService } from '@/lib/services';

export async function GET(request: NextRequest) {
    try {
        const { searchParams } = new URL(request.url);

        // Pagination params
        const page = parseInt(searchParams.get('page') || '1');
        const limit = parseInt(searchParams.get('limit') || '20');
        const search = searchParams.get('search') || '';

        const status = searchParams.get('status') || undefined;

        let orders = await orderService.getAll(status);

        // Apply search filter
        if (search) {
            const searchLower = search.toLowerCase();
            orders = orders.filter(order =>
                order.orderNumber.toLowerCase().includes(searchLower) ||
                order.orderedByUser?.fullName?.toLowerCase().includes(searchLower)
            );
        }

        // Calculate pagination
        const totalCount = orders.length;
        const totalPages = Math.ceil(totalCount / limit);
        const startIndex = (page - 1) * limit;
        const paginatedData = orders.slice(startIndex, startIndex + limit);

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
        console.error('Get orders API error:', error);
        return NextResponse.json(
            { error: 'Terjadi kesalahan server' },
            { status: 500 }
        );
    }
}

export async function POST(request: NextRequest) {
    try {
        const session = await authService.getSession();
        if (!session.user) {
            return NextResponse.json(
                { error: 'Unauthorized' },
                { status: 401 }
            );
        }

        const body = await request.json();

        if (!body.items || body.items.length === 0) {
            return NextResponse.json(
                { error: 'Order harus memiliki minimal 1 item' },
                { status: 400 }
            );
        }

        const order = await orderService.create({
            orderDate: body.orderDate || new Date().toISOString().split('T')[0],
            orderedBy: session.user.id,
            items: body.items,
            notes: body.notes,
        });

        return NextResponse.json({ data: order }, { status: 201 });
    } catch (error) {
        console.error('Create order API error:', error);
        return NextResponse.json(
            { error: 'Terjadi kesalahan server' },
            { status: 500 }
        );
    }
}
