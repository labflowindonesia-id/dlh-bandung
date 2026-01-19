"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table"
import { Plus, Trash2, Loader2 } from "lucide-react"
import { CORE_UNITS } from "@/lib/constants/units"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"

interface InstrumentParameter {
    id: string
    parameterName: string
    defaultUnit: string | null
}

interface ParameterManagerProps {
    instrumentId: string
}

export function ParameterManager({ instrumentId }: ParameterManagerProps) {
    const [parameters, setParameters] = useState<InstrumentParameter[]>([])
    const [isLoading, setIsLoading] = useState(true)
    const [isAdding, setIsAdding] = useState(false)
    const [newParamName, setNewParamName] = useState("")
    const [newParamUnit, setNewParamUnit] = useState("")
    const [error, setError] = useState<string | null>(null)

    // Fetch parameters
    useEffect(() => {
        const fetchParams = async () => {
            setIsLoading(true)
            setError(null)
            try {
                const res = await fetch(`/api/instruments/${instrumentId}/parameters`)
                if (res.ok) {
                    const data = await res.json()
                    setParameters(data.parameters || [])
                } else {
                    setError("Gagal memuat parameter")
                }
            } catch {
                setError("Gagal memuat parameter")
            } finally {
                setIsLoading(false)
            }
        }
        fetchParams()
    }, [instrumentId])

    const handleAdd = async () => {
        if (!newParamName.trim()) return

        setIsAdding(true)
        try {
            const res = await fetch(`/api/instruments/${instrumentId}/parameters`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    parameterName: newParamName.trim(),
                    defaultUnit: newParamUnit || null,
                }),
            })

            if (res.ok) {
                const data = await res.json()
                setParameters(prev => [data.parameter, ...prev])
                setNewParamName("")
                setNewParamUnit("")
            } else {
                setError("Gagal menambah parameter")
            }
        } catch {
            setError("Gagal menambah parameter")
        } finally {
            setIsAdding(false)
        }
    }

    const handleDelete = async (id: string) => {
        try {
            const res = await fetch(`/api/instruments/${instrumentId}/parameters/${id}`, {
                method: "DELETE",
            })

            if (res.ok) {
                setParameters(prev => prev.filter(p => p.id !== id))
            } else {
                const data = await res.json()
                setError(data.error || "Gagal menghapus parameter")
            }
        } catch {
            setError("Gagal menghapus parameter")
        }
    }

    return (
        <Card>
            <CardHeader>
                <CardTitle className="text-lg">Parameter Instrumen</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
                {error && (
                    <p className="text-sm text-destructive">{error}</p>
                )}

                {/* Add new parameter form */}
                <div className="flex gap-2 items-end">
                    <div className="flex-1 space-y-1">
                        <label className="text-xs text-muted-foreground">Nama Parameter</label>
                        <Input
                            placeholder="Contoh: O2, CO2, pH"
                            value={newParamName}
                            onChange={(e) => setNewParamName(e.target.value)}
                            onKeyDown={(e) => e.key === "Enter" && handleAdd()}
                        />
                    </div>
                    <div className="w-32 space-y-1">
                        <label className="text-xs text-muted-foreground">Unit Default</label>
                        <Select value={newParamUnit} onValueChange={setNewParamUnit}>
                            <SelectTrigger>
                                <SelectValue placeholder="-" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="-">-</SelectItem>
                                {CORE_UNITS.map((unit) => (
                                    <SelectItem key={unit} value={unit}>
                                        {unit}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                    <Button onClick={handleAdd} disabled={isAdding || !newParamName.trim()}>
                        {isAdding ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                    </Button>
                </div>

                {/* Parameters list */}
                {isLoading ? (
                    <div className="text-center py-4">
                        <Loader2 className="h-5 w-5 animate-spin mx-auto" />
                    </div>
                ) : parameters.length === 0 ? (
                    <p className="text-sm text-muted-foreground text-center py-4">
                        Belum ada parameter. Tambahkan parameter untuk mencatat uncertainty.
                    </p>
                ) : (
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Parameter</TableHead>
                                <TableHead>Unit Default</TableHead>
                                <TableHead className="w-10"></TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {parameters.map((param) => (
                                <TableRow key={param.id}>
                                    <TableCell className="font-medium">{param.parameterName}</TableCell>
                                    <TableCell>{param.defaultUnit || "-"}</TableCell>
                                    <TableCell>
                                        <Button
                                            variant="ghost"
                                            size="icon"
                                            className="h-8 w-8"
                                            onClick={() => handleDelete(param.id)}
                                        >
                                            <Trash2 className="h-4 w-4 text-destructive" />
                                        </Button>
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                )}
            </CardContent>
        </Card>
    )
}
