import { db, schema } from '@/lib/db';
import { eq, desc } from 'drizzle-orm';
import type {
    CalibrationUncertaintyLine,
    NewCalibrationUncertaintyLine
} from '@/lib/db/schema/instruments';
import { UNCERTAINTY_DEFAULTS } from '@/lib/constants/units';

export interface UncertaintyLineWithParameter extends CalibrationUncertaintyLine {
    parameter?: {
        parameterName: string;
        defaultUnit: string | null;
    };
}

export interface UncertaintySummary {
    text: string;
    json: {
        lines: Array<{
            parameterName: string;
            setpointValue: string;
            setpointUnit: string;
            uValue: string;
            uUnit: string;
            kFactor: string;
            confidence: string;
        }>;
        worstCase: {
            parameterName: string;
            uValue: string;
            uUnit: string;
        } | null;
    };
}

class UncertaintyService {
    /**
     * Create multiple uncertainty lines for a calibration log
     */
    async createLines(
        logId: string,
        lines: Omit<NewCalibrationUncertaintyLine, 'calibrationLogId' | 'kFactor' | 'confidence'>[]
    ): Promise<CalibrationUncertaintyLine[]> {
        if (lines.length === 0) return [];

        const insertData = lines.map(line => ({
            ...line,
            calibrationLogId: logId,
            kFactor: String(UNCERTAINTY_DEFAULTS.K_FACTOR),
            confidence: String(UNCERTAINTY_DEFAULTS.CONFIDENCE),
        }));

        const createdLines = await db
            .insert(schema.calibrationUncertaintyLines)
            .values(insertData)
            .returning();

        return createdLines;
    }

    /**
     * Get all uncertainty lines for a calibration log with parameter info
     */
    async getByLog(logId: string): Promise<UncertaintyLineWithParameter[]> {
        const lines = await db.query.calibrationUncertaintyLines.findMany({
            where: eq(schema.calibrationUncertaintyLines.calibrationLogId, logId),
            with: {
                parameter: true,
            },
            orderBy: desc(schema.calibrationUncertaintyLines.createdAt),
        });
        return lines;
    }

    /**
     * Delete all uncertainty lines for a calibration log
     */
    async deleteByLog(logId: string): Promise<void> {
        await db
            .delete(schema.calibrationUncertaintyLines)
            .where(eq(schema.calibrationUncertaintyLines.calibrationLogId, logId));
    }

    /**
     * Calculate summary text and JSON from uncertainty lines
     */
    calculateSummary(lines: UncertaintyLineWithParameter[]): UncertaintySummary {
        if (lines.length === 0) {
            return {
                text: '',
                json: { lines: [], worstCase: null },
            };
        }

        // Group by parameter to find worst case per parameter
        const byParameter = new Map<string, UncertaintyLineWithParameter[]>();

        for (const line of lines) {
            const paramName = line.parameter?.parameterName || 'Unknown';
            if (!byParameter.has(paramName)) {
                byParameter.set(paramName, []);
            }
            byParameter.get(paramName)!.push(line);
        }

        // Build summary parts with worst (max) U value per parameter
        const summaryParts: string[] = [];
        let overallWorst: { parameterName: string; uValue: string; uUnit: string } | null = null;
        let maxUValue = 0;

        for (const [paramName, paramLines] of byParameter.entries()) {
            // Find max U value for this parameter
            let maxLineForParam = paramLines[0];
            for (const line of paramLines) {
                if (parseFloat(line.uValue) > parseFloat(maxLineForParam.uValue)) {
                    maxLineForParam = line;
                }
            }

            const uVal = parseFloat(maxLineForParam.uValue);
            const formattedU = this.formatUValue(uVal);
            summaryParts.push(`${paramName}: ±${formattedU} ${maxLineForParam.uUnit}`);

            // Track overall worst
            if (uVal > maxUValue) {
                maxUValue = uVal;
                overallWorst = {
                    parameterName: paramName,
                    uValue: formattedU,
                    uUnit: maxLineForParam.uUnit,
                };
            }
        }

        // Build text summary
        const kFactor = lines[0]?.kFactor || UNCERTAINTY_DEFAULTS.K_FACTOR;
        const confidence = lines[0]?.confidence || UNCERTAINTY_DEFAULTS.CONFIDENCE;
        const text = `${summaryParts.join(' | ')} (k=${kFactor}, ${confidence}%)`;

        // Build JSON for detailed storage
        const jsonLines = lines.map(line => ({
            parameterName: line.parameter?.parameterName || 'Unknown',
            setpointValue: line.setpointValue,
            setpointUnit: line.setpointUnit,
            uValue: line.uValue,
            uUnit: line.uUnit,
            kFactor: line.kFactor,
            confidence: line.confidence,
        }));

        return {
            text,
            json: {
                lines: jsonLines,
                worstCase: overallWorst,
            },
        };
    }

    /**
     * Format U value for display (remove trailing zeros)
     */
    private formatUValue(value: number): string {
        // Format with appropriate precision
        if (value >= 100) return value.toFixed(0);
        if (value >= 10) return value.toFixed(1);
        if (value >= 1) return value.toFixed(2);
        return value.toFixed(3);
    }

    /**
     * Update the summary fields on a calibration log
     */
    async updateLogSummary(logId: string): Promise<void> {
        const lines = await this.getByLog(logId);
        const summary = this.calculateSummary(lines);

        await db
            .update(schema.calibrationLogs)
            .set({
                uSummaryText: summary.text || null,
                uSummaryJson: summary.json,
            })
            .where(eq(schema.calibrationLogs.id, logId));
    }
}

export const uncertaintyService = new UncertaintyService();
