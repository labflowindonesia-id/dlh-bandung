import { NextRequest, NextResponse } from 'next/server';
import { db, schema } from '@/lib/db';
import { desc } from 'drizzle-orm';
import { instrumentService } from '@/lib/services';
import { uncertaintyService } from '@/lib/services/uncertainty.service';

export async function GET(request: NextRequest) {
    try {
        const { searchParams } = new URL(request.url);

        // Pagination params
        const page = parseInt(searchParams.get('page') || '1');
        const limit = parseInt(searchParams.get('limit') || '20');
        const search = searchParams.get('search') || '';

        const logs = await db.query.calibrationLogs.findMany({
            orderBy: desc(schema.calibrationLogs.performedDate),
            with: {
                instrument: true,
            },
        });

        // Transform to include instrument name and uncertainty summary
        let logsWithDetails = logs.map(log => ({
            id: log.id,
            instrumentId: log.instrumentId,
            performedDate: log.performedDate,
            calibratorName: log.calibratorName,
            calibratorPhone: log.calibratorPhone,
            jobReportDocument: log.jobReportDocument,
            notes: log.notes,
            uSummaryText: log.uSummaryText,
            uSummaryJson: log.uSummaryJson,
            instrumentName: log.instrument?.name || 'Unknown',
            assetType: log.instrument?.assetType || 'Unknown',
            createdAt: log.createdAt,
        }));

        // Apply search filter
        if (search) {
            const searchLower = search.toLowerCase();
            logsWithDetails = logsWithDetails.filter(log =>
                log.instrumentName.toLowerCase().includes(searchLower) ||
                log.calibratorName?.toLowerCase().includes(searchLower) ||
                log.notes?.toLowerCase().includes(searchLower)
            );
        }

        // Calculate pagination
        const totalCount = logsWithDetails.length;
        const totalPages = Math.ceil(totalCount / limit);
        const startIndex = (page - 1) * limit;
        const paginatedData = logsWithDetails.slice(startIndex, startIndex + limit);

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
        console.error('Get calibration logs API error:', error);
        return NextResponse.json(
            { error: 'Terjadi kesalahan server' },
            { status: 500 }
        );
    }
}

export async function POST(request: NextRequest) {
    try {
        const body = await request.json();

        if (!body.instrumentId || !body.performedDate) {
            return NextResponse.json(
                { error: 'Instrument ID dan tanggal kalibrasi harus diisi' },
                { status: 400 }
            );
        }

        // Create calibration log (this also handles plan completion + next plan generation)
        const log = await instrumentService.addCalibrationLog({
            instrumentId: body.instrumentId,
            performedDate: body.performedDate,
            calibratorName: body.calibratorName || 'Unknown',
            calibratorPhone: body.calibratorPhone,
            notes: body.notes,
            jobReportDocument: body.jobReportDocument || body.documentUrl,
        });

        // Handle uncertainty lines if provided
        if (body.uncertaintyLines && Array.isArray(body.uncertaintyLines) && body.uncertaintyLines.length > 0) {
            const lines = body.uncertaintyLines.map((line: {
                instrumentParameterId: string;
                setpointValue: string | number;
                setpointUnit: string;
                uValue: string | number;
                uUnit: string;
            }) => ({
                instrumentParameterId: line.instrumentParameterId,
                setpointValue: String(line.setpointValue),
                setpointUnit: line.setpointUnit,
                uValue: String(line.uValue),
                uUnit: line.uUnit,
            }));

            await uncertaintyService.createLines(log.id, lines);

            // Update summary on the log
            await uncertaintyService.updateLogSummary(log.id);
        }

        // Fetch the updated log with summary
        const updatedLog = await instrumentService.getCalibrationLogById(log.id);

        return NextResponse.json({ log: updatedLog }, { status: 201 });
    } catch (error) {
        console.error('Create calibration log API error:', error);
        return NextResponse.json(
            { error: 'Terjadi kesalahan server' },
            { status: 500 }
        );
    }
}

