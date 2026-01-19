import { db, schema } from '@/lib/db';
import { eq, desc } from 'drizzle-orm';
import type { InstrumentParameter, NewInstrumentParameter } from '@/lib/db/schema/instruments';

class ParameterService {
    /**
     * Get all parameters for an instrument
     */
    async getByInstrument(instrumentId: string): Promise<InstrumentParameter[]> {
        const parameters = await db.query.instrumentParameters.findMany({
            where: eq(schema.instrumentParameters.instrumentId, instrumentId),
            orderBy: desc(schema.instrumentParameters.createdAt),
        });
        return parameters;
    }

    /**
     * Get parameter by ID
     */
    async getById(id: string): Promise<InstrumentParameter | null> {
        const parameter = await db.query.instrumentParameters.findFirst({
            where: eq(schema.instrumentParameters.id, id),
        });
        return parameter || null;
    }

    /**
     * Create a new parameter for an instrument
     */
    async create(data: NewInstrumentParameter): Promise<InstrumentParameter> {
        const [parameter] = await db
            .insert(schema.instrumentParameters)
            .values(data)
            .returning();
        return parameter;
    }

    /**
     * Update parameter
     */
    async update(id: string, data: Partial<Omit<InstrumentParameter, 'id' | 'createdAt'>>): Promise<InstrumentParameter | null> {
        const [parameter] = await db
            .update(schema.instrumentParameters)
            .set(data)
            .where(eq(schema.instrumentParameters.id, id))
            .returning();
        return parameter || null;
    }

    /**
     * Delete parameter
     * Note: Will fail if parameter is referenced by uncertainty lines
     */
    async delete(id: string): Promise<boolean> {
        try {
            await db.delete(schema.instrumentParameters).where(eq(schema.instrumentParameters.id, id));
            return true;
        } catch {
            // Will fail if referenced by uncertainty lines (FK constraint)
            return false;
        }
    }
}

export const parameterService = new ParameterService();
