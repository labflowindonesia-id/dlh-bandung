"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
import {
    Accordion,
    AccordionContent,
    AccordionItem,
    AccordionTrigger,
} from "@/components/ui/accordion"
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table"
import { Plus, Trash2, AlertCircle } from "lucide-react"
import { CORE_UNITS, ALLOW_CUSTOM_UNIT } from "@/lib/constants/units"

interface InstrumentParameter {
    id: string
    parameterName: string
    defaultUnit: string | null
}

interface UncertaintyLine {
    id: string // temp id for local state
    instrumentParameterId: string
    parameterName: string
    setpointValue: string
    setpointUnit: string
    uValue: string
    uUnit: string
}

interface UncertaintyAccordionProps {
    instrumentId: string
    lines: UncertaintyLine[]
    onLinesChange: (lines: UncertaintyLine[]) => void
    disabled?: boolean
}

export function UncertaintyAccordion({
    instrumentId,
    lines,
    onLinesChange,
    disabled = false,
}: UncertaintyAccordionProps) {
    const [parameters, setParameters] = useState<InstrumentParameter[]>([])
    const [isLoadingParams, setIsLoadingParams] = useState(false)
    const [error, setError] = useState<string | null>(null)

    // Form state for new line
    const [newLine, setNewLine] = useState({
        parameterId: "",
        setpointValue: "",
        setpointUnit: "%",
        uValue: "",
        uUnit: "%",
    })

    // Fetch parameters when instrument changes
    useEffect(() => {
        if (!instrumentId) {
            setParameters([])
            return
        }

        const fetchParameters = async () => {
            setIsLoadingParams(true)
            setError(null)
            try {
                const response = await fetch(`/api/instruments/${instrumentId}/parameters`)
                if (response.ok) {
                    const data = await response.json()
                    setParameters(data.parameters || [])
                } else {
                    setError("Failed to load parameters")
                }
            } catch (err) {
                console.error("Error fetching parameters:", err)
                setError("Failed to load parameters")
            } finally {
                setIsLoadingParams(false)
            }
        }

        fetchParameters()
    }, [instrumentId])

    const handleAddLine = () => {
        if (!newLine.parameterId || !newLine.setpointValue || !newLine.uValue) {
            return
        }

        const parameter = parameters.find(p => p.id === newLine.parameterId)
        if (!parameter) return

        const newUncertaintyLine: UncertaintyLine = {
            id: `temp-${Date.now()}`,
            instrumentParameterId: newLine.parameterId,
            parameterName: parameter.parameterName,
            setpointValue: newLine.setpointValue,
            setpointUnit: newLine.setpointUnit,
            uValue: newLine.uValue,
            uUnit: newLine.uUnit,
        }

        onLinesChange([...lines, newUncertaintyLine])

        // Reset form
        setNewLine({
            parameterId: "",
            setpointValue: "",
            setpointUnit: "%",
            uValue: "",
            uUnit: "%",
        })
    }

    const handleRemoveLine = (id: string) => {
        onLinesChange(lines.filter(line => line.id !== id))
    }

    if (!instrumentId) {
        return (
            <Accordion type="single" collapsible className="w-full">
                <AccordionItem value="uncertainty" className="border rounded-lg">
                    <AccordionTrigger className="px-4 hover:no-underline">
                        <div className="flex items-center gap-2">
                            <span className="font-medium">Uncertainty</span>
                            <span className="text-xs text-muted-foreground">(k=2, 95%)</span>
                        </div>
                    </AccordionTrigger>
                    <AccordionContent className="px-4 pb-4">
                        <div className="flex items-center gap-2 text-amber-600 bg-amber-50 dark:bg-amber-950/20 p-3 rounded-md">
                            <AlertCircle className="h-4 w-4" />
                            <span className="text-sm">Pilih instrumen terlebih dahulu untuk input uncertainty</span>
                        </div>
                    </AccordionContent>
                </AccordionItem>
            </Accordion>
        )
    }

    return (
        <Accordion type="single" collapsible className="w-full">
            <AccordionItem value="uncertainty" className="border rounded-lg">
                <AccordionTrigger className="px-4 hover:no-underline">
                    <div className="flex items-center gap-2">
                        <span className="font-medium">Uncertainty</span>
                        <span className="text-xs text-muted-foreground">(k=2, 95%)</span>
                        {lines.length > 0 && (
                            <span className="bg-primary text-primary-foreground text-xs px-2 py-0.5 rounded-full">
                                {lines.length}
                            </span>
                        )}
                    </div>
                </AccordionTrigger>
                <AccordionContent className="px-4 pb-4 space-y-4">
                    {error && (
                        <div className="text-sm text-destructive">{error}</div>
                    )}

                    {parameters.length === 0 && !isLoadingParams ? (
                        <div className="flex items-center gap-2 text-amber-600 bg-amber-50 dark:bg-amber-950/20 p-3 rounded-md">
                            <AlertCircle className="h-4 w-4" />
                            <span className="text-sm">Parameter belum dibuat untuk instrumen ini. Tambahkan parameter di halaman detail instrumen.</span>
                        </div>
                    ) : (
                        <>
                            {/* Input form for new line */}
                            <div className="grid grid-cols-12 gap-2 items-end">
                                <div className="col-span-3 space-y-1">
                                    <Label className="text-xs">Parameter</Label>
                                    <Select
                                        value={newLine.parameterId}
                                        onValueChange={(v) => setNewLine(prev => ({ ...prev, parameterId: v }))}
                                        disabled={disabled || isLoadingParams}
                                    >
                                        <SelectTrigger className="h-9">
                                            <SelectValue placeholder="Pilih" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {parameters.map((param) => (
                                                <SelectItem key={param.id} value={param.id}>
                                                    {param.parameterName}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="col-span-2 space-y-1">
                                    <Label className="text-xs">Setpoint</Label>
                                    <Input
                                        type="number"
                                        step="any"
                                        placeholder="0"
                                        className="h-9"
                                        value={newLine.setpointValue}
                                        onChange={(e) => setNewLine(prev => ({ ...prev, setpointValue: e.target.value }))}
                                        disabled={disabled}
                                    />
                                </div>
                                <div className="col-span-2 space-y-1">
                                    <Label className="text-xs">Unit</Label>
                                    <Select
                                        value={newLine.setpointUnit}
                                        onValueChange={(v) => setNewLine(prev => ({ ...prev, setpointUnit: v }))}
                                        disabled={disabled}
                                    >
                                        <SelectTrigger className="h-9">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {CORE_UNITS.map((unit) => (
                                                <SelectItem key={unit} value={unit}>
                                                    {unit}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="col-span-2 space-y-1">
                                    <Label className="text-xs">U value</Label>
                                    <Input
                                        type="number"
                                        step="any"
                                        placeholder="0"
                                        className="h-9"
                                        value={newLine.uValue}
                                        onChange={(e) => setNewLine(prev => ({ ...prev, uValue: e.target.value }))}
                                        disabled={disabled}
                                    />
                                </div>
                                <div className="col-span-2 space-y-1">
                                    <Label className="text-xs">U unit</Label>
                                    <Select
                                        value={newLine.uUnit}
                                        onValueChange={(v) => setNewLine(prev => ({ ...prev, uUnit: v }))}
                                        disabled={disabled}
                                    >
                                        <SelectTrigger className="h-9">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {CORE_UNITS.map((unit) => (
                                                <SelectItem key={unit} value={unit}>
                                                    {unit}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="col-span-1">
                                    <Button
                                        type="button"
                                        size="icon"
                                        variant="outline"
                                        className="h-9 w-9"
                                        onClick={handleAddLine}
                                        disabled={disabled || !newLine.parameterId || !newLine.setpointValue || !newLine.uValue}
                                    >
                                        <Plus className="h-4 w-4" />
                                    </Button>
                                </div>
                            </div>

                            {/* Preview table */}
                            {lines.length > 0 && (
                                <div className="border rounded-md">
                                    <Table>
                                        <TableHeader>
                                            <TableRow>
                                                <TableHead className="text-xs">Parameter</TableHead>
                                                <TableHead className="text-xs">Setpoint</TableHead>
                                                <TableHead className="text-xs">U</TableHead>
                                                <TableHead className="text-xs w-10"></TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {lines.map((line) => (
                                                <TableRow key={line.id}>
                                                    <TableCell className="text-sm py-2">{line.parameterName}</TableCell>
                                                    <TableCell className="text-sm py-2">
                                                        {line.setpointValue} {line.setpointUnit}
                                                    </TableCell>
                                                    <TableCell className="text-sm py-2">
                                                        ±{line.uValue} {line.uUnit}
                                                    </TableCell>
                                                    <TableCell className="py-2">
                                                        <Button
                                                            type="button"
                                                            variant="ghost"
                                                            size="icon"
                                                            className="h-7 w-7"
                                                            onClick={() => handleRemoveLine(line.id)}
                                                            disabled={disabled}
                                                        >
                                                            <Trash2 className="h-3 w-3 text-destructive" />
                                                        </Button>
                                                    </TableCell>
                                                </TableRow>
                                            ))}
                                        </TableBody>
                                    </Table>
                                </div>
                            )}

                            {/* Info note */}
                            <p className="text-xs text-muted-foreground">
                                k=2 dan confidence 95% otomatis tersimpan untuk setiap line
                            </p>
                        </>
                    )}
                </AccordionContent>
            </AccordionItem>
        </Accordion>
    )
}

export type { UncertaintyLine }
