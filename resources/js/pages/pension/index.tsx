import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { EthiopianMonthYearPicker } from '@/components/ui/ethiopian-month-year-picker';
import { SearchableSelect } from '@/components/ui/searchable-select';
import AppLayout from '@/layouts/app-layout';
import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import { History, Landmark, Loader2, Plus, Printer, RefreshCw, Save, Trash2 } from 'lucide-react';
import React, { useMemo, useState } from 'react';

interface BranchOption {
    branch_id: number | null;
    branch_name: string;
}

interface EmployeeRow {
    serial_number: string;
    emp_code?: string;
    employee_id: string;
    employee_name: string;
    hire_date: string;
    basic_salary: string;
    employee_contribution: string;
    employer_contribution: string;
    total_contribution: string;
    signature: string;
}

interface TerminationRow {
    serial: string;
    tin: string;
    name: string;
}

interface PensionFormData {
    branch_id: number | null;
    branch: string;
    company_name: string;
    tin_number: string;
    payroll_month: string;
    payroll_year: string;
    region: string;
    sub_city: string;
    woreda: string;
    kebele: string;
    house_number: string;
    phone: string;
    fax: string;
    employees: EmployeeRow[];
    receipt_number: string;
    check_number: string;
    approval_company_name: string;
    approval_date: string;
    cashier_name: string;
    cashier_signature: string;
    terminations: TerminationRow[];
}

interface Props {
    branches: BranchOption[];
    sourceError?: string | null;
    pensionLogo?: string;
}

const emptyEmployeeRow = (serial = '1'): EmployeeRow => ({
    serial_number: serial,
    emp_code: '',
    employee_id: '',
    employee_name: '',
    hire_date: '',
    basic_salary: '',
    employee_contribution: '0.00',
    employer_contribution: '0.00',
    total_contribution: '0.00',
    signature: '',
});

export default function PensionIndex({ branches = [], sourceError = null, pensionLogo = '' }: Props) {
    const { flash } = usePage<{ flash?: { success?: string; error?: string; message?: string } }>().props;
    const [selectedBranchKey, setSelectedBranchKey] = useState<string>('');
    const [loadingEmployees, setLoadingEmployees] = useState(false);
    const [fetchError, setFetchError] = useState<string | null>(null);
    const [alreadySavedMessage, setAlreadySavedMessage] = useState<string | null>(null);

    const initialFormData: PensionFormData = {
        branch_id: null,
        branch: '',
        company_name: "KALDI'S COFFEE P.L.C",
        tin_number: '0004346744',
        payroll_month: 'ጥር',
        payroll_year: '2018',
        region: 'A.A',
        sub_city: 'Bole',
        woreda: '',
        kebele: '03/05',
        house_number: '2449',
        phone: '+251-11-3-72-03-46',
        fax: '+251-11-5-57-05-50',
        employees: [emptyEmployeeRow('1')],
        receipt_number: '',
        check_number: '',
        approval_company_name: "KALDI'S COFFEE P.L.C",
        approval_date: '30/5/2018',
        cashier_name: '',
        cashier_signature: '',
        terminations: [{ serial: '1', tin: '', name: '' }],
    };

    const { data, setData, post, processing, errors } = useForm<PensionFormData>(initialFormData);

    const handleBranchChange = async (value: string) => {
        setSelectedBranchKey(value);
        setFetchError(null);

        if (!value) {
            setData((prev) => ({
                ...prev,
                branch_id: null,
                branch: '',
                employees: [emptyEmployeeRow('1')],
            }));
            return;
        }

        const matched = branches.find(
            (b) => `${b.branch_id ?? ''}::${b.branch_name}` === value,
        );
        const branchName = matched?.branch_name ?? '';
        const branchId = matched?.branch_id ?? null;

        setData((prev) => ({
            ...prev,
            branch_id: branchId,
            branch: branchName,
        }));
        setLoadingEmployees(true);

        try {
            const params = new URLSearchParams();
            if (branchId !== null && branchId !== undefined) {
                params.set('branch_id', String(branchId));
            } else {
                params.set('branch_name', branchName);
            }

            const res = await fetch(`/pension/employees?${params.toString()}`, {
                headers: { Accept: 'application/json' },
            });

            if (!res.ok) {
                throw new Error(`Request failed (${res.status})`);
            }

            const json = await res.json();
            const fetched: EmployeeRow[] = Array.isArray(json.employees) && json.employees.length > 0
                ? json.employees
                : [emptyEmployeeRow('1')];

            setData((prev) => ({
                ...prev,
                branch_id: branchId,
                branch: branchName,
                employees: fetched,
            }));
        } catch (err: any) {
            setFetchError(err?.message || 'Failed to load employees for the selected branch.');
        } finally {
            setLoadingEmployees(false);
        }
    };

    const updateEmployeeField = (
        index: number,
        field: keyof EmployeeRow,
        value: string,
    ) => {
        const updated = data.employees.map((row, i) => {
            if (i !== index) return row;

            if (field === 'basic_salary') {
                const salary = parseFloat(value) || 0;
                const employee = salary * 0.07;
                const employer = salary * 0.11;
                const total = employee + employer;

                return {
                    ...row,
                    basic_salary: value,
                    employee_contribution: employee.toFixed(2),
                    employer_contribution: employer.toFixed(2),
                    total_contribution: total.toFixed(2),
                };
            }

            return { ...row, [field]: value };
        });

        setData('employees', updated);
    };

    const addEmployeeRow = () => {
        setData('employees', [
            ...data.employees,
            emptyEmployeeRow(String(data.employees.length + 1)),
        ]);
    };

    const removeEmployeeRow = (index: number) => {
        if (data.employees.length <= 1) return;
        const filtered = data.employees
            .filter((_, i) => i !== index)
            .map((row, i) => ({ ...row, serial_number: String(i + 1) }));
        setData('employees', filtered);
    };

    const totals = useMemo(() => {
        let salary = 0;
        let employee = 0;
        let employer = 0;
        let total = 0;

        for (const row of data.employees) {
            salary += parseFloat(row.basic_salary) || 0;
            employee += parseFloat(row.employee_contribution) || 0;
            employer += parseFloat(row.employer_contribution) || 0;
            total += parseFloat(row.total_contribution) || 0;
        }

        const activeCount = data.employees.filter(
            (r) => r.employee_name.trim() !== '' || (parseFloat(r.basic_salary) || 0) > 0,
        ).length;

        return {
            count: activeCount || data.employees.length,
            salary: salary.toFixed(2),
            employee: employee.toFixed(2),
            employer: employer.toFixed(2),
            total: total.toFixed(2),
        };
    }, [data.employees]);

    const addTerminationRow = () => {
        setData('terminations', [
            ...data.terminations,
            { serial: String(data.terminations.length + 1), tin: '', name: '' },
        ]);
    };

    const removeTerminationRow = () => {
        if (data.terminations.length <= 1) return;
        setData('terminations', data.terminations.slice(0, -1));
    };

    const updateTermination = (index: number, field: keyof TerminationRow, value: string) => {
        const updated = data.terminations.map((row, i) =>
            i === index ? { ...row, [field]: value } : row,
        );
        setData('terminations', updated);
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        post('/pension', {
            preserveScroll: true,
            onSuccess: (page: any) => {
                const nextFlash = page?.props?.flash;
                if (nextFlash?.message && String(nextFlash.message).startsWith('Already saved')) {
                    setAlreadySavedMessage(String(nextFlash.message));
                    return;
                }
                if (nextFlash?.success) {
                    setData(initialFormData);
                    setSelectedBranchKey('');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                }
            },
        });
    };

    const inputClass =
        'w-full rounded border border-border bg-background px-2.5 py-1.5 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary';
    const readonlyClass =
        'w-full rounded border border-border bg-muted/60 px-2.5 py-1.5 text-sm font-medium text-foreground tabular-nums';

    return (
        <AppLayout breadcrumbs={[{ title: 'Pension', href: '/pension' }, { title: 'Contribution Form' }]}>
            <Head title="Pension Contribution Form | Kaldis Coffee" />

            <div className="mx-auto max-w-7xl space-y-4 pb-12">
                {/* Top Action Bar */}
                <div className="flex flex-col justify-between gap-3 border-b border-border/40 pb-3 sm:flex-row sm:items-center print:hidden">
                    <div>
                        <h1 className="flex items-center gap-2 text-xl font-bold tracking-tight text-foreground">
                            <Landmark className="h-5 w-5 text-amber-600" /> Pension Contribution Form
                        </h1>
                        <p className="text-xs text-muted-foreground">
                            Ethiopian Revenue &amp; Customs Authority — ERCA Form (P1/2011)
                        </p>
                    </div>
                    <div className="flex items-center gap-2">
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => router.get('/pension', { refresh: 1 }, { preserveState: false })}
                            title="Refresh branches from source database"
                        >
                            <RefreshCw className="mr-1.5 h-4 w-4" /> Refresh
                        </Button>
                        <Button type="button" variant="outline" size="sm" asChild>
                            <Link href="/pension/saved">
                                <History className="mr-1.5 h-4 w-4" /> Saved Data
                            </Link>
                        </Button>
                        <Button type="button" variant="outline" size="sm" onClick={() => window.print()}>
                            <Printer className="mr-1.5 h-4 w-4" /> Print
                        </Button>
                    </div>
                </div>

                {flash?.success && (
                    <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-sm text-emerald-700 dark:text-emerald-300">
                        {flash.success}
                    </div>
                )}

                {(sourceError || fetchError) && (
                    <div className="rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-2.5 text-sm text-destructive">
                        {sourceError || fetchError}
                    </div>
                )}

                <Card className="border-border/80 shadow-sm">
                    <CardContent className="p-6">
                        <form onSubmit={handleSubmit} className="space-y-6">
                            {/* Sheet Header */}
                            <header className="grid grid-cols-1 overflow-hidden rounded-md border border-border md:grid-cols-2">
                                <div className="flex items-center justify-center gap-4 bg-zinc-900 px-5 py-4 text-center text-white">
                                    {pensionLogo && (
                                        <img
                                            src={pensionLogo}
                                            alt="Pension Logo"
                                            className="h-14 w-auto max-w-[100px] shrink-0 object-contain"
                                        />
                                    )}
                                    <div className="space-y-1.5">
                                        <span className="block text-sm font-semibold">
                                            የኢትዮጵያ ፌዴራላዊ ዲሞክራሲያዊ ሪፐብሊክ
                                        </span>
                                        <span className="block text-sm font-semibold">
                                            የኢትዮጵያ ገቢዎችና ጉምሩክ ባለሥልጣን
                                        </span>
                                    </div>
                                </div>

                                <div className="flex flex-col justify-center divide-y divide-border bg-background text-center">
                                    <div className="px-4 py-2.5">
                                        <h2 className="text-base font-bold text-foreground">
                                            የግል ድርጅት ሠራተኞች የጡረታ መዋጮ ማሳወቂያ ቅፅ
                                        </h2>
                                    </div>
                                    <div className="space-y-0.5 px-4 py-2">
                                        <span className="block text-xs font-medium text-muted-foreground">
                                            (በግል ድርጅቶች ሠራተኞች ጡረታ አዋጅ ቁጥር 715/2003)
                                        </span>
                                        <span className="block text-sm font-bold text-foreground">
                                            ቅፅ ቁጥር 2/2003 የተጨማሪ ማስታወቂያ ቅፅ
                                        </span>
                                    </div>
                                </div>
                            </header>

                            {/* Section 1: Organization Details */}
                            <section className="space-y-3">
                                <h3 className="rounded bg-muted/60 px-3 py-1.5 text-sm font-semibold text-foreground">
                                    ክፍል -1 የጡረታ መዋጮውን የሚከፍለው ድርጅት ዝርዝር መረጃ
                                </h3>

                                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-4">
                                    <div className="space-y-1 text-xs font-medium text-muted-foreground">
                                        <span className="flex items-center gap-1.5">
                                            BRANCH
                                            {loadingEmployees && <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />}
                                        </span>
                                        <SearchableSelect
                                            options={branches.map((b) => ({
                                                id: `${b.branch_id ?? ''}::${b.branch_name}`,
                                                name: b.branch_name,
                                            }))}
                                            value={selectedBranchKey}
                                            onValueChange={handleBranchChange}
                                            placeholder="-- Select Branch --"
                                            searchPlaceholder="Search branch..."
                                            emptyText="No branch found."
                                            className="h-9 rounded border-border bg-background text-sm font-normal"
                                        />
                                    </div>
                                    <label className="space-y-1 text-xs font-medium text-muted-foreground md:col-span-2">
                                        <span>1. የድርጅቱ ስም</span>
                                        <input
                                            type="text"
                                            value={data.company_name}
                                            onChange={(e) => setData('company_name', e.target.value)}
                                            required
                                            className={inputClass}
                                        />
                                    </label>
                                    <label className="space-y-1 text-xs font-medium text-muted-foreground">
                                        <span>3. የድርጅቱ TIN</span>
                                        <input
                                            type="text"
                                            value={data.tin_number}
                                            onChange={(e) => setData('tin_number', e.target.value)}
                                            required
                                            className={inputClass}
                                        />
                                    </label>
                                    <div className="space-y-1 text-xs font-medium text-muted-foreground">
                                        <span>5. የክፍያ ወር</span>
                                        <EthiopianMonthYearPicker
                                            month={data.payroll_month}
                                            year={data.payroll_year}
                                            onChange={(month, year) =>
                                                setData((prev) => ({
                                                    ...prev,
                                                    payroll_month: month,
                                                    payroll_year: year,
                                                }))
                                            }
                                        />
                                    </div>
                                    <label className="space-y-1 text-xs font-medium text-muted-foreground">
                                        <span>ዓ.ም</span>
                                        <input
                                            type="number"
                                            value={data.payroll_year}
                                            readOnly
                                            required
                                            className={readonlyClass}
                                        />
                                    </label>
                                    <label className="space-y-1 text-xs font-medium text-muted-foreground">
                                        <span>2a. ክልል</span>
                                        <input
                                            type="text"
                                            value={data.region}
                                            onChange={(e) => setData('region', e.target.value)}
                                            className={inputClass}
                                        />
                                    </label>
                                    <label className="space-y-1 text-xs font-medium text-muted-foreground">
                                        <span>2b. ዞን/ክፍለ ከተማ</span>
                                        <input
                                            type="text"
                                            value={data.sub_city}
                                            onChange={(e) => setData('sub_city', e.target.value)}
                                            className={inputClass}
                                        />
                                    </label>
                                    <label className="space-y-1 text-xs font-medium text-muted-foreground">
                                        <span>2c. ወረዳ</span>
                                        <input
                                            type="text"
                                            value={data.woreda}
                                            onChange={(e) => setData('woreda', e.target.value)}
                                            className={inputClass}
                                        />
                                    </label>
                                    <label className="space-y-1 text-xs font-medium text-muted-foreground">
                                        <span>2d. ቀበሌ</span>
                                        <input
                                            type="text"
                                            value={data.kebele}
                                            onChange={(e) => setData('kebele', e.target.value)}
                                            className={inputClass}
                                        />
                                    </label>
                                    <label className="space-y-1 text-xs font-medium text-muted-foreground">
                                        <span>2e. የቤት ቁጥር</span>
                                        <input
                                            type="text"
                                            value={data.house_number}
                                            onChange={(e) => setData('house_number', e.target.value)}
                                            className={inputClass}
                                        />
                                    </label>
                                    <label className="space-y-1 text-xs font-medium text-muted-foreground">
                                        <span>6. የስልክ ቁጥር</span>
                                        <input
                                            type="text"
                                            value={data.phone}
                                            onChange={(e) => setData('phone', e.target.value)}
                                            className={inputClass}
                                        />
                                    </label>
                                    <label className="space-y-1 text-xs font-medium text-muted-foreground">
                                        <span>7. ፋክስ ቁጥር</span>
                                        <input
                                            type="text"
                                            value={data.fax}
                                            onChange={(e) => setData('fax', e.target.value)}
                                            className={inputClass}
                                        />
                                    </label>
                                </div>
                            </section>

                            {/* Section 2, 3, 4 */}
                            <section className="space-y-4">
                                <h3 className="rounded bg-muted/60 px-3 py-1.5 text-sm font-semibold text-foreground">
                                    ክፍል -2 ማስታወቂያ ዝርዝር መረጃ
                                </h3>

                                <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                                    {/* Section 3: Payment Summary */}
                                    <div className="overflow-x-auto rounded-md border border-border">
                                        <table className="w-full text-left text-xs">
                                            <thead className="bg-muted/70 text-foreground">
                                                <tr>
                                                    <th colSpan={3} className="border-b border-border px-3 py-2 font-semibold">
                                                        ክፍል-3 - የደረሰኝ ሂሳብ
                                                    </th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-border">
                                                <tr>
                                                    <th className="w-10 px-3 py-2 font-semibold">10</th>
                                                    <td className="px-3 py-2">በዚህ ወር ደመወዝ የሚከፈላቸው የሠራተኞች ብዛት</td>
                                                    <td className="w-32 px-2 py-1.5">
                                                        <input type="number" value={totals.count} readOnly className={readonlyClass} />
                                                    </td>
                                                </tr>
                                                <tr>
                                                    <th className="px-3 py-2 font-semibold">20</th>
                                                    <td className="px-3 py-2">የወሩ ጠቅላላ የሠራተኞች ደመወዝ (ከላይ ካለው ከሠንጠረዥ(ሠ))</td>
                                                    <td className="px-2 py-1.5">
                                                        <input type="number" step="0.01" value={totals.salary} readOnly className={readonlyClass} />
                                                    </td>
                                                </tr>
                                                <tr>
                                                    <th className="px-3 py-2 font-semibold">30</th>
                                                    <td className="px-3 py-2">የወሩ ጠቅላላ የሰራተኞች መዋጮ መጠን (ከላይ ካለው ከሠንጠረዥ(ረ))</td>
                                                    <td className="px-2 py-1.5">
                                                        <input type="number" step="0.01" value={totals.employee} readOnly className={readonlyClass} />
                                                    </td>
                                                </tr>
                                                <tr>
                                                    <th className="px-3 py-2 font-semibold">40</th>
                                                    <td className="px-3 py-2">የወሩ ጠቅላላ የአሰሪው መዋጮ መጠን (ከላይ ካለው ከሠንጠረዥ(ሰ))</td>
                                                    <td className="px-2 py-1.5">
                                                        <input type="number" step="0.01" value={totals.employer} readOnly className={readonlyClass} />
                                                    </td>
                                                </tr>
                                                <tr>
                                                    <th className="px-3 py-2 font-semibold">50</th>
                                                    <td className="px-3 py-2">የወሩ ጠቅላላ የመዋጮ መጠን (ከላይ ካለው ከሠንጠረዥ(ሸ))</td>
                                                    <td className="px-2 py-1.5">
                                                        <input type="number" step="0.01" value={totals.total} readOnly className={readonlyClass} />
                                                    </td>
                                                </tr>
                                            </tbody>
                                        </table>
                                    </div>

                                    {/* Section 4: Terminated Employees */}
                                    <div className="overflow-x-auto rounded-md border border-border">
                                        <table className="w-full text-left text-xs">
                                            <thead className="bg-muted/70 text-foreground">
                                                <tr>
                                                    <th colSpan={3} className="border-b border-border px-3 py-2 font-semibold">
                                                        ክፍል-4 በዚህ ወር የሥራ መቋረጥ የተደረገ ሠራተኞች ዝርዝር መረጃ
                                                    </th>
                                                </tr>
                                                <tr className="border-b border-border bg-muted/40">
                                                    <th className="w-16 px-3 py-2">ተ.ቁ</th>
                                                    <th className="px-3 py-2">የቆመ ሠራተኛው የግብር ከፋይ ቁጥር</th>
                                                    <th className="px-3 py-2">ሠራተኛው /ባለ መብቱ ስም</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-border">
                                                {data.terminations.map((row, index) => (
                                                    <tr key={index}>
                                                        <td className="px-2 py-1.5">
                                                            <input
                                                                type="text"
                                                                value={row.serial}
                                                                onChange={(e) => updateTermination(index, 'serial', e.target.value)}
                                                                className={inputClass}
                                                            />
                                                        </td>
                                                        <td className="px-2 py-1.5">
                                                            <input
                                                                type="text"
                                                                value={row.tin}
                                                                onChange={(e) => updateTermination(index, 'tin', e.target.value)}
                                                                className={inputClass}
                                                            />
                                                        </td>
                                                        <td className="px-2 py-1.5">
                                                            <input
                                                                type="text"
                                                                value={row.name}
                                                                onChange={(e) => updateTermination(index, 'name', e.target.value)}
                                                                className={inputClass}
                                                            />
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                            <tfoot className="border-t border-border bg-muted/30 print:hidden">
                                                <tr>
                                                    <td colSpan={3} className="px-3 py-2">
                                                        <div className="flex items-center gap-2">
                                                            <Button type="button" size="sm" variant="outline" onClick={addTerminationRow}>
                                                                <Plus className="mr-1 h-3.5 w-3.5" /> Add
                                                            </Button>
                                                            <Button
                                                                type="button"
                                                                size="sm"
                                                                variant="outline"
                                                                onClick={removeTerminationRow}
                                                                disabled={data.terminations.length <= 1}
                                                            >
                                                                <Trash2 className="mr-1 h-3.5 w-3.5" /> Remove
                                                            </Button>
                                                        </div>
                                                    </td>
                                                </tr>
                                            </tfoot>
                                        </table>
                                    </div>
                                </div>

                                {/* Contribution Table */}
                                <div className="overflow-x-auto rounded-md border border-border">
                                    <table className="w-full min-w-[960px] text-left text-xs">
                                        <thead className="border-b border-border bg-muted/70 text-foreground">
                                            <tr>
                                                <th className="px-2.5 py-2">ሀ) ተ.ቁ</th>
                                                <th className="px-2.5 py-2">ለ) የቋሚ ሠራተኛው TIN</th>
                                                <th className="px-2.5 py-2">ሐ) የሠራተኛው ስም</th>
                                                <th className="px-2.5 py-2">መ) የተቀጠሩበት ቀን</th>
                                                <th className="px-2.5 py-2">ሠ) የወር ደመወዝ /ብር/</th>
                                                <th className="px-2.5 py-2">ረ) 7% /ብር/</th>
                                                <th className="px-2.5 py-2">ሰ) 11% /ብር/</th>
                                                <th className="px-2.5 py-2">ሸ) 18% /ብር/</th>
                                                <th className="px-2.5 py-2">ፊርማ</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-border">
                                            {data.employees.map((row, index) => (
                                                <tr key={index}>
                                                    <td className="w-16 px-2 py-2">
                                                        <input
                                                            type="number"
                                                            value={row.serial_number}
                                                            onChange={(e) => updateEmployeeField(index, 'serial_number', e.target.value)}
                                                            className={inputClass}
                                                        />
                                                    </td>
                                                    <td className="px-2 py-2">
                                                        <input
                                                            type="text"
                                                            value={row.employee_id}
                                                            placeholder={row.emp_code || ''}
                                                            onChange={(e) => updateEmployeeField(index, 'employee_id', e.target.value)}
                                                            className={inputClass}
                                                        />
                                                    </td>
                                                    <td className="min-w-[200px] px-2 py-2">
                                                        <input
                                                            type="text"
                                                            value={row.employee_name}
                                                            onChange={(e) => updateEmployeeField(index, 'employee_name', e.target.value)}
                                                            required
                                                            className={inputClass}
                                                        />
                                                    </td>
                                                    <td className="px-2 py-2">
                                                        <input
                                                            type="date"
                                                            value={row.hire_date}
                                                            onChange={(e) => updateEmployeeField(index, 'hire_date', e.target.value)}
                                                            className={inputClass}
                                                        />
                                                    </td>
                                                    <td className="w-32 px-2 py-2">
                                                        <input
                                                            type="number"
                                                            step="0.01"
                                                            value={row.basic_salary}
                                                            onChange={(e) => updateEmployeeField(index, 'basic_salary', e.target.value)}
                                                            required
                                                            className={inputClass}
                                                        />
                                                    </td>
                                                    <td className="w-28 px-2 py-2">
                                                        <input type="number" step="0.01" value={row.employee_contribution} readOnly required className={readonlyClass} />
                                                    </td>
                                                    <td className="w-28 px-2 py-2">
                                                        <input type="number" step="0.01" value={row.employer_contribution} readOnly required className={readonlyClass} />
                                                    </td>
                                                    <td className="w-28 px-2 py-2">
                                                        <input type="number" step="0.01" value={row.total_contribution} readOnly required className={readonlyClass} />
                                                    </td>
                                                    <td className="w-28 px-2 py-2">
                                                        <input
                                                            type="text"
                                                            value={row.signature}
                                                            onChange={(e) => updateEmployeeField(index, 'signature', e.target.value)}
                                                            className={inputClass}
                                                        />
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                        <tfoot className="border-t border-border bg-muted/40">
                                            <tr>
                                                <th colSpan={4} className="px-3 py-2 text-right font-semibold">
                                                    ድምር
                                                </th>
                                                <td className="px-2 py-2">
                                                    <input type="number" step="0.01" value={totals.salary} readOnly className={readonlyClass} />
                                                </td>
                                                <td className="px-2 py-2">
                                                    <input type="number" step="0.01" value={totals.employee} readOnly className={readonlyClass} />
                                                </td>
                                                <td className="px-2 py-2">
                                                    <input type="number" step="0.01" value={totals.employer} readOnly className={readonlyClass} />
                                                </td>
                                                <td className="px-2 py-2">
                                                    <input type="number" step="0.01" value={totals.total} readOnly className={readonlyClass} />
                                                </td>
                                                <td />
                                            </tr>
                                        </tfoot>
                                    </table>
                                </div>

                                <div className="flex items-center justify-between print:hidden">
                                    <Button type="button" size="sm" variant="outline" onClick={addEmployeeRow}>
                                        <Plus className="mr-1 h-3.5 w-3.5" /> Add Employee Row
                                    </Button>
                                    {errors.employees && (
                                        <p className="text-xs text-destructive">{errors.employees}</p>
                                    )}
                                </div>
                            </section>

                            {/* Summary Grid */}
                            <section className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                                <label className="space-y-1 text-xs font-medium text-muted-foreground">
                                    <span>በዚህ ወር ደመወዝ የሚከፈላቸው የሠራተኞች ብዛት</span>
                                    <input type="number" value={totals.count} readOnly className={readonlyClass} />
                                </label>
                                <label className="space-y-1 text-xs font-medium text-muted-foreground">
                                    <span>የደረሰኝ ቁጥር</span>
                                    <input
                                        type="text"
                                        value={data.receipt_number}
                                        onChange={(e) => setData('receipt_number', e.target.value)}
                                        className={inputClass}
                                    />
                                </label>
                                <label className="space-y-1 text-xs font-medium text-muted-foreground">
                                    <span>ቼክ ቁጥር</span>
                                    <input
                                        type="text"
                                        value={data.check_number}
                                        onChange={(e) => setData('check_number', e.target.value)}
                                        className={inputClass}
                                    />
                                </label>
                            </section>

                            {/* Section 5: Approval Section */}
                            <section className="space-y-3 rounded-md border border-border p-4">
                                <div className="text-sm font-semibold text-foreground">ክፍል-5 የክፍያ ማረጋገጫ</div>

                                <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
                                    <div className="rounded bg-muted/40 p-3 text-xs leading-relaxed text-foreground">
                                        ከላይ የተገለጸው ማስታወቂያ የተሰጠው መረጃ ትክክለኛና ሙሉ መሆኑን አረጋግጣለሁ።
                                        ማንኛውም ትክክለኛ ያልሆነ መረጃ ቢገኝ በሕግ ተጠያቂ መሆኔን እገነዘባለሁ።
                                    </div>

                                    <div className="space-y-2">
                                        <label className="block space-y-1 text-xs text-muted-foreground">
                                            <span>የድርጅቱ/ከፋዩ ስም</span>
                                            <input
                                                type="text"
                                                value={data.approval_company_name}
                                                onChange={(e) => setData('approval_company_name', e.target.value)}
                                                className={inputClass}
                                            />
                                        </label>
                                        <label className="block space-y-1 text-xs text-muted-foreground">
                                            <span>ቀን</span>
                                            <input
                                                type="text"
                                                value={data.approval_date}
                                                onChange={(e) => setData('approval_date', e.target.value)}
                                                className={inputClass}
                                            />
                                        </label>
                                    </div>

                                    <div className="flex items-center justify-center rounded border border-dashed border-border p-4 text-xs font-medium text-muted-foreground">
                                        <span>ማህተም</span>
                                    </div>

                                    <div className="space-y-2">
                                        <label className="block space-y-1 text-xs text-muted-foreground">
                                            <span>የገንዘብ ተቀባይ ስም</span>
                                            <input
                                                type="text"
                                                value={data.cashier_name}
                                                onChange={(e) => setData('cashier_name', e.target.value)}
                                                className={inputClass}
                                            />
                                        </label>
                                        <label className="block space-y-1 text-xs text-muted-foreground">
                                            <span>ፊርማ</span>
                                            <input
                                                type="text"
                                                value={data.cashier_signature}
                                                onChange={(e) => setData('cashier_signature', e.target.value)}
                                                className={inputClass}
                                            />
                                        </label>
                                    </div>
                                </div>

                                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3 text-xs text-muted-foreground">
                                    <strong className="text-foreground">Ethiopian Revenue &amp; Customs Authority</strong>
                                    <span>(as of 8--/5/2011)</span>
                                    <strong className="text-foreground">ERCA Form ---- (P1/2011)</strong>
                                </div>
                            </section>

                            {/* Actions */}
                            <div className="flex items-center justify-end gap-3 print:hidden">
                                <Button type="submit" disabled={processing}>
                                    <Save className="mr-1.5 h-4 w-4" />
                                    {processing ? 'Saving...' : 'Save Contribution'}
                                </Button>
                            </div>
                        </form>
                    </CardContent>
                </Card>
            </div>

            <AlertDialog
                open={Boolean(alreadySavedMessage)}
                onOpenChange={(open) => {
                    if (!open) setAlreadySavedMessage(null);
                }}
            >
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Already Saved</AlertDialogTitle>
                        <AlertDialogDescription>
                            {alreadySavedMessage}
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogAction onClick={() => setAlreadySavedMessage(null)}>
                            OK
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </AppLayout>
    );
}
