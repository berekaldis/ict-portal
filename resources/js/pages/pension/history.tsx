import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { SearchableSelect } from '@/components/ui/searchable-select';
import AppLayout from '@/layouts/app-layout';
import { Head, Link, router, usePage } from '@inertiajs/react';
import { Download, Landmark, Plus, RotateCcw, Trash2 } from 'lucide-react';
import React, { useMemo, useState } from 'react';

interface SavedRecord {
    id: number;
    emp_code: string;
    branch_id: number | null;
    branch_name: string;
    employee_name: string;
    pid?: string;
    tin: string;
    hire_date: string;
    end_date?: string;
    gross_total: string;
    employee_contribution: string;
    employer_contribution: string;
    total_contribution: string;
    payroll_month: string;
    payroll_year: string | number;
    created_at: string;
}

interface BranchOption {
    branch_id: number | null;
    branch_name: string;
}

interface Props {
    records: SavedRecord[];
    branches: BranchOption[];
    months: string[];
    years: number[];
    filters: {
        branch_id: string;
        payroll_month: string;
        payroll_year: string;
    };
    sourceError?: string | null;
}

export default function PensionHistory({
    records = [],
    branches = [],
    months = [],
    years = [],
    filters,
    sourceError = null,
}: Props) {
    const { flash } = usePage<{ flash?: { success?: string; error?: string } }>().props;
    const [selectedIds, setSelectedIds] = useState<number[]>([]);

    const allSelected = records.length > 0 && records.every((r) => selectedIds.includes(r.id));

    const toggleSelectAll = () => {
        if (allSelected) {
            setSelectedIds([]);
        } else {
            setSelectedIds(records.map((r) => r.id));
        }
    };

    const toggleRow = (id: number) => {
        setSelectedIds((prev) =>
            prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
        );
    };

    const handleBulkDelete = () => {
        if (selectedIds.length === 0) return;
        if (!confirm(`Delete ${selectedIds.length} selected pension record(s)?`)) return;
        router.post(
            '/pension/saved/bulk-delete',
            { ids: selectedIds },
            {
                preserveScroll: true,
                onSuccess: () => setSelectedIds([]),
            },
        );
    };

    const applyFilter = (next: Partial<Props['filters']>) => {
        const merged = { ...filters, ...next };
        router.get('/pension/saved', merged, { preserveState: true, replace: true });
    };

    const resetFilters = () => {
        router.get('/pension/saved', {}, { preserveState: true, replace: true });
    };

    const handleDelete = (id: number) => {
        if (!confirm('Delete this saved pension record?')) return;
        router.delete(`/pension/saved/${id}`, { preserveScroll: true });
    };

    const handleExportCsv = () => {
        const headers = [
            'Employee TIN',
            'Employee Full Name',
            'PID',
            'Start Date',
            'End Date',
            'Basic Salary',
        ];

        const cleanVal = (val: string | undefined) => (!val || val === '-' ? '' : val);

        const escapeCell = (val: string | number) => {
            const s = String(val ?? '');
            return `"${s.replace(/"/g, '""')}"`;
        };

        const csvRows = [
            headers.map(escapeCell).join(','),
            ...records.map((r) =>
                [
                    cleanVal(r.tin),
                    cleanVal(r.employee_name),
                    cleanVal(r.pid),
                    cleanVal(r.hire_date),
                    cleanVal(r.end_date),
                    r.gross_total,
                ]
                    .map(escapeCell)
                    .join(','),
            ),
        ];

        const blob = new Blob(['\uFEFF' + csvRows.join('\r\n')], {
            type: 'text/csv;charset=utf-8;',
        });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `pension_contributions_${new Date().toISOString().slice(0, 10)}.csv`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    };

    const totals = useMemo(() => {
        let gross = 0;
        let emp = 0;
        let empr = 0;
        let total = 0;
        for (const r of records) {
            gross += parseFloat(r.gross_total) || 0;
            emp += parseFloat(r.employee_contribution) || 0;
            empr += parseFloat(r.employer_contribution) || 0;
            total += parseFloat(r.total_contribution) || 0;
        }
        return {
            gross: gross.toFixed(2),
            emp: emp.toFixed(2),
            empr: empr.toFixed(2),
            total: total.toFixed(2),
        };
    }, [records]);

    return (
        <AppLayout breadcrumbs={[{ title: 'Pension', href: '/pension' }, { title: 'Saved Data' }]}>
            <Head title="Saved Pension Contributions | Kaldis Coffee" />

            <div className="mx-auto max-w-7xl space-y-4 pb-12">
                {/* Header */}
                <div className="flex flex-col justify-between gap-3 border-b border-border/40 pb-3 sm:flex-row sm:items-center print:hidden">
                    <div>
                        <h1 className="flex items-center gap-2 text-xl font-bold tracking-tight text-foreground">
                            <Landmark className="h-5 w-5 text-amber-600" /> Saved Pension Contributions
                        </h1>
                        <p className="text-xs text-muted-foreground">
                            Stored `emp_code`, `branch_id`, 7%, 11%, and 18% enriched with full employee details
                        </p>
                    </div>

                    <div className="flex items-center gap-2">
                        {selectedIds.length > 0 && (
                            <Button
                                type="button"
                                variant="destructive"
                                size="sm"
                                onClick={handleBulkDelete}
                            >
                                <Trash2 className="mr-1.5 h-4 w-4" /> Delete Selected ({selectedIds.length})
                            </Button>
                        )}
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={handleExportCsv}
                            disabled={records.length === 0}
                        >
                            <Download className="mr-1.5 h-4 w-4" /> Export CSV
                        </Button>
                        <Button type="button" size="sm" asChild>
                            <Link href="/pension">
                                <Plus className="mr-1.5 h-4 w-4" /> Contribution Form
                            </Link>
                        </Button>
                    </div>
                </div>

                {flash?.success && (
                    <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-sm text-emerald-700 dark:text-emerald-300">
                        {flash.success}
                    </div>
                )}

                {sourceError && (
                    <div className="rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-2.5 text-sm text-destructive">
                        {sourceError}
                    </div>
                )}

                {/* Filters */}
                <Card className="print:hidden">
                    <CardContent className="p-4">
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
                            <div className="space-y-1 text-xs font-medium text-muted-foreground">
                                <span>Branch</span>
                                <SearchableSelect
                                    options={branches
                                        .filter((b) => b.branch_id !== null)
                                        .map((b) => ({
                                            id: String(b.branch_id),
                                            name: b.branch_name,
                                        }))}
                                    value={filters.branch_id}
                                    onValueChange={(val) => applyFilter({ branch_id: val === 'all' ? '' : val })}
                                    allowAll
                                    allLabel="All Branches"
                                    allValue="all"
                                    searchPlaceholder="Search branch..."
                                    className="h-9 rounded border-border bg-background text-sm font-normal"
                                />
                            </div>

                            <label className="space-y-1 text-xs font-medium text-muted-foreground">
                                <span>የክፍያ ወር (Month)</span>
                                <select
                                    value={filters.payroll_month}
                                    onChange={(e) => applyFilter({ payroll_month: e.target.value })}
                                    className="h-9 w-full rounded border border-border bg-background px-2.5 text-sm text-foreground"
                                >
                                    <option value="">All Months</option>
                                    {months.map((m) => (
                                        <option key={m} value={m}>
                                            {m}
                                        </option>
                                    ))}
                                </select>
                            </label>

                            <label className="space-y-1 text-xs font-medium text-muted-foreground">
                                <span>ዓ.ም (Year)</span>
                                <select
                                    value={filters.payroll_year}
                                    onChange={(e) => applyFilter({ payroll_year: e.target.value })}
                                    className="h-9 w-full rounded border border-border bg-background px-2.5 text-sm text-foreground"
                                >
                                    <option value="">All Years</option>
                                    {years.map((y) => (
                                        <option key={y} value={String(y)}>
                                            {y}
                                        </option>
                                    ))}
                                </select>
                            </label>

                            <div className="flex items-end">
                                <Button type="button" variant="outline" size="sm" onClick={resetFilters} className="h-9">
                                    <RotateCcw className="mr-1.5 h-3.5 w-3.5" /> Reset
                                </Button>
                            </div>
                        </div>
                    </CardContent>
                </Card>

                {/* Table */}
                <Card>
                    <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-semibold">
                            Showing {records.length} record(s)
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="p-0">
                        <div className="overflow-x-auto">
                            <table className="w-full min-w-[1050px] text-left text-xs">
                                <thead className="border-y border-border bg-muted/70 text-foreground">
                                    <tr>
                                        <th className="w-10 px-3 py-2.5 print:hidden">
                                            <input
                                                type="checkbox"
                                                checked={allSelected}
                                                onChange={toggleSelectAll}
                                                disabled={records.length === 0}
                                                className="h-4 w-4 rounded border-border accent-primary"
                                                aria-label="Select all records"
                                            />
                                        </th>
                                        <th className="px-3 py-2.5">#</th>
                                        <th className="px-3 py-2.5">Emp Code</th>
                                        <th className="px-3 py-2.5">Branch</th>
                                        <th className="px-3 py-2.5">Employee Full Name</th>
                                        <th className="px-3 py-2.5">PID</th>
                                        <th className="px-3 py-2.5">Employee TIN</th>
                                        <th className="px-3 py-2.5">Start Date</th>
                                        <th className="px-3 py-2.5">End Date</th>
                                        <th className="px-3 py-2.5 text-right">Basic Salary</th>
                                        <th className="px-3 py-2.5 text-right">7%</th>
                                        <th className="px-3 py-2.5 text-right">11%</th>
                                        <th className="px-3 py-2.5 text-right">18%</th>
                                        <th className="px-3 py-2.5">ወር / ዓ.ም</th>
                                        <th className="px-3 py-2.5">Saved At</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-border">
                                    {records.length === 0 ? (
                                        <tr>
                                            <td colSpan={15} className="px-4 py-8 text-center text-sm text-muted-foreground">
                                                No saved pension contributions yet.
                                            </td>
                                        </tr>
                                    ) : (
                                        records.map((row, idx) => (
                                            <tr key={row.id} className="hover:bg-muted/30">
                                                <td className="px-3 py-2 print:hidden">
                                                    <input
                                                        type="checkbox"
                                                        checked={selectedIds.includes(row.id)}
                                                        onChange={() => toggleRow(row.id)}
                                                        className="h-4 w-4 rounded border-border accent-primary"
                                                        aria-label={`Select record ${row.emp_code}`}
                                                    />
                                                </td>
                                                <td className="px-3 py-2 text-muted-foreground">{idx + 1}</td>
                                                <td className="px-3 py-2 font-mono font-medium">{row.emp_code}</td>
                                                <td className="px-3 py-2">{row.branch_name}</td>
                                                <td className="px-3 py-2 font-medium">{row.employee_name}</td>
                                                <td className="px-3 py-2">{row.pid || '-'}</td>
                                                <td className="px-3 py-2">{row.tin}</td>
                                                <td className="px-3 py-2 tabular-nums whitespace-nowrap">{row.hire_date}</td>
                                                <td className="px-3 py-2 tabular-nums whitespace-nowrap">{row.end_date || '-'}</td>
                                                <td className="px-3 py-2 text-right tabular-nums">{row.gross_total}</td>
                                                <td className="px-3 py-2 text-right tabular-nums">{row.employee_contribution}</td>
                                                <td className="px-3 py-2 text-right tabular-nums">{row.employer_contribution}</td>
                                                <td className="px-3 py-2 text-right font-semibold tabular-nums">{row.total_contribution}</td>
                                                <td className="px-3 py-2 whitespace-nowrap">
                                                    {row.payroll_month} {row.payroll_year}
                                                </td>
                                                <td className="px-3 py-2 whitespace-nowrap text-muted-foreground">{row.created_at}</td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                                {records.length > 0 && (
                                    <tfoot className="border-t border-border bg-muted/50 font-semibold">
                                        <tr>
                                            <td colSpan={9} className="px-3 py-2.5 text-right">
                                                ድምር (Total)
                                            </td>
                                            <td className="px-3 py-2.5 text-right tabular-nums">{totals.gross}</td>
                                            <td className="px-3 py-2.5 text-right tabular-nums">{totals.emp}</td>
                                            <td className="px-3 py-2.5 text-right tabular-nums">{totals.empr}</td>
                                            <td className="px-3 py-2.5 text-right tabular-nums">{totals.total}</td>
                                            <td colSpan={2} />
                                        </tr>
                                    </tfoot>
                                )}
                            </table>
                        </div>
                    </CardContent>
                </Card>
            </div>
        </AppLayout>
    );
}
