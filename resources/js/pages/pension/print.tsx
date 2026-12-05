import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { SearchableSelect } from '@/components/ui/searchable-select';
import AppLayout from '@/layouts/app-layout';
import { Head, router } from '@inertiajs/react';
import { Landmark, Printer, RotateCcw } from 'lucide-react';
import React, { useMemo } from 'react';

interface PrintRecord {
    serial_number: number;
    emp_code: string;
    employee_id: string;
    employee_name: string;
    hire_date: string;
    basic_salary: string;
    employee_contribution: string;
    employer_contribution: string;
    total_contribution: string;
    payroll_month: string;
    payroll_year: string | number;
}

interface BranchOption {
    branch_id: number;
    branch_name: string;
}

interface Props {
    records: PrintRecord[];
    branches: BranchOption[];
    months: string[];
    years: number[];
    selectedBranchName: string;
    filters: {
        branch_id: string;
        payroll_month: string;
        payroll_year: string;
    };
    pensionLogo?: string;
    sourceError?: string | null;
}

export default function PensionPrint({
    records = [],
    branches = [],
    months = [],
    years = [],
    selectedBranchName = '',
    filters,
    pensionLogo = '',
    sourceError = null,
}: Props) {
    const applyFilter = (next: Partial<Props['filters']>) => {
        const merged = { ...filters, ...next };
        router.get('/pension/print', merged, { preserveState: true, replace: true });
    };

    const resetFilters = () => {
        router.get('/pension/print', {}, { preserveState: true, replace: true });
    };

    const totals = useMemo(() => {
        let salary = 0;
        let employee = 0;
        let employer = 0;
        let total = 0;

        for (const r of records) {
            salary += parseFloat(r.basic_salary) || 0;
            employee += parseFloat(r.employee_contribution) || 0;
            employer += parseFloat(r.employer_contribution) || 0;
            total += parseFloat(r.total_contribution) || 0;
        }

        return {
            count: records.length,
            salary: salary.toFixed(2),
            employee: employee.toFixed(2),
            employer: employer.toFixed(2),
            total: total.toFixed(2),
        };
    }, [records]);

    const displayMonth = filters.payroll_month || records[0]?.payroll_month || '-';
    const displayYear = filters.payroll_year || (records[0]?.payroll_year ? String(records[0].payroll_year) : '-');
    const readonlyBox =
        'w-full rounded border border-border bg-muted/40 px-2.5 py-1.5 text-sm text-foreground';

    return (
        <AppLayout breadcrumbs={[{ title: 'Pension', href: '/pension' }, { title: 'Print Document' }]}>
            <Head title="Print Pension Document | Kaldis Coffee" />
            <style>{`
                @page {
                    size: landscape;
                    margin: 10mm;
                }
                @media print {
                    [data-slot="sidebar"],
                    [data-slot="sidebar-gap"],
                    [data-slot="sidebar-container"] {
                        display: none !important;
                    }
                    [data-slot="sidebar-inset"],
                    [data-slot="sidebar-wrapper"] {
                        margin: 0 !important;
                        padding: 0 !important;
                        min-height: 0 !important;
                        display: block !important;
                    }
                    main {
                        padding: 0 !important;
                        overflow: visible !important;
                    }
                }
            `}</style>

            <div className="mx-auto max-w-7xl space-y-4 pb-12 print:max-w-none print:space-y-0 print:pb-0">
                {/* Top Bar */}
                <div className="flex flex-col justify-between gap-3 border-b border-border/40 pb-3 sm:flex-row sm:items-center print:hidden">
                    <div>
                        <h1 className="flex items-center gap-2 text-xl font-bold tracking-tight text-foreground">
                            <Landmark className="h-5 w-5 text-amber-600" /> Print Document
                        </h1>
                        <p className="text-xs text-muted-foreground">
                            Select a branch and filter Saved Data to preview and print the read-only Contribution Form
                        </p>
                    </div>
                    <div className="flex items-center gap-2">
                        <Button
                            type="button"
                            size="sm"
                            onClick={() => window.print()}
                            disabled={records.length === 0}
                        >
                            <Printer className="mr-1.5 h-4 w-4" /> Print Form
                        </Button>
                    </div>
                </div>

                {sourceError && (
                    <div className="rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-2.5 text-sm text-destructive print:hidden">
                        {sourceError}
                    </div>
                )}

                {/* Filter Bar */}
                <Card className="print:hidden">
                    <CardContent className="p-4">
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
                            <div className="space-y-1 text-xs font-medium text-muted-foreground">
                                <span>Branch</span>
                                <SearchableSelect
                                    options={branches.map((b) => ({
                                        id: String(b.branch_id),
                                        name: b.branch_name,
                                    }))}
                                    value={filters.branch_id}
                                    onValueChange={(val) => applyFilter({ branch_id: val })}
                                    placeholder="-- Select Branch --"
                                    searchPlaceholder="Search branch..."
                                    emptyText="No saved branch found."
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

                {/* Read-Only Printable Sheet */}
                <Card className="border-border/80 shadow-sm print:border-0 print:shadow-none">
                    <CardContent className="space-y-6 p-6 print:p-0">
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

                        {/* Section 1: Organization Details (Read-Only) */}
                        <section className="space-y-3">
                            <h3 className="rounded bg-muted/60 px-3 py-1.5 text-sm font-semibold text-foreground">
                                ክፍል -1 የጡረታ መዋጮውን የሚከፍለው ድርጅት ዝርዝር መረጃ
                            </h3>

                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-4">
                                <div className="space-y-1 text-xs font-medium text-muted-foreground">
                                    <span>BRANCH</span>
                                    <div className={readonlyBox}>{selectedBranchName || '-'}</div>
                                </div>
                                <div className="space-y-1 text-xs font-medium text-muted-foreground md:col-span-2">
                                    <span>1. የድርጅቱ ስም</span>
                                    <div className={readonlyBox}>KALDI&apos;S COFFEE P.L.C</div>
                                </div>
                                <div className="space-y-1 text-xs font-medium text-muted-foreground">
                                    <span>3. የድርጅቱ TIN</span>
                                    <div className={readonlyBox}>0004346744</div>
                                </div>
                                <div className="space-y-1 text-xs font-medium text-muted-foreground">
                                    <span>5. የክፍያ ወር</span>
                                    <div className={readonlyBox}>{displayMonth}</div>
                                </div>
                                <div className="space-y-1 text-xs font-medium text-muted-foreground">
                                    <span>ዓ.ም</span>
                                    <div className={readonlyBox}>{displayYear}</div>
                                </div>
                                <div className="space-y-1 text-xs font-medium text-muted-foreground">
                                    <span>2a. ክልል</span>
                                    <div className={readonlyBox}>A.A</div>
                                </div>
                                <div className="space-y-1 text-xs font-medium text-muted-foreground">
                                    <span>2b. ዞን/ክፍለ ከተማ</span>
                                    <div className={readonlyBox}>Bole</div>
                                </div>
                                <div className="space-y-1 text-xs font-medium text-muted-foreground">
                                    <span>2c. ወረዳ</span>
                                    <div className={readonlyBox}>-</div>
                                </div>
                                <div className="space-y-1 text-xs font-medium text-muted-foreground">
                                    <span>2d. ቀበሌ</span>
                                    <div className={readonlyBox}>03/05</div>
                                </div>
                                <div className="space-y-1 text-xs font-medium text-muted-foreground">
                                    <span>2e. የቤት ቁጥር</span>
                                    <div className={readonlyBox}>2449</div>
                                </div>
                                <div className="space-y-1 text-xs font-medium text-muted-foreground">
                                    <span>6. የስልክ ቁጥር</span>
                                    <div className={readonlyBox}>+251-11-3-72-03-46</div>
                                </div>
                                <div className="space-y-1 text-xs font-medium text-muted-foreground">
                                    <span>7. ፋክስ ቁጥር</span>
                                    <div className={readonlyBox}>+251-11-5-57-05-50</div>
                                </div>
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
                                                <td className="w-32 px-3 py-2 text-right font-medium tabular-nums">{totals.count}</td>
                                            </tr>
                                            <tr>
                                                <th className="px-3 py-2 font-semibold">20</th>
                                                <td className="px-3 py-2">የወሩ ጠቅላላ የሠራተኞች ደመወዝ (ከላይ ካለው ከሠንጠረዥ(ሠ))</td>
                                                <td className="px-3 py-2 text-right font-medium tabular-nums">{totals.salary}</td>
                                            </tr>
                                            <tr>
                                                <th className="px-3 py-2 font-semibold">30</th>
                                                <td className="px-3 py-2">የወሩ ጠቅላላ የሰራተኞች መዋጮ መጠን (ከላይ ካለው ከሠንጠረዥ(ረ))</td>
                                                <td className="px-3 py-2 text-right font-medium tabular-nums">{totals.employee}</td>
                                            </tr>
                                            <tr>
                                                <th className="px-3 py-2 font-semibold">40</th>
                                                <td className="px-3 py-2">የወሩ ጠቅላላ የአሰሪው መዋጮ መጠን (ከላይ ካለው ከሠንጠረዥ(ሰ))</td>
                                                <td className="px-3 py-2 text-right font-medium tabular-nums">{totals.employer}</td>
                                            </tr>
                                            <tr>
                                                <th className="px-3 py-2 font-semibold">50</th>
                                                <td className="px-3 py-2">የወሩ ጠቅላላ የመዋጮ መጠን (ከላይ ካለው ከሠንጠረዥ(ሸ))</td>
                                                <td className="px-3 py-2 text-right font-semibold tabular-nums">{totals.total}</td>
                                            </tr>
                                        </tbody>
                                    </table>
                                </div>

                                {/* Section 4: Terminated Employees (Read-Only) */}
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
                                            <tr>
                                                <td className="px-3 py-2 text-muted-foreground">1</td>
                                                <td className="px-3 py-2 text-muted-foreground">-</td>
                                                <td className="px-3 py-2 text-muted-foreground">-</td>
                                            </tr>
                                        </tbody>
                                    </table>
                                </div>
                            </div>

                            {/* Contribution Table (Read-Only) */}
                            <div className="overflow-x-auto rounded-md border border-border print:overflow-visible">
                                <table className="w-full min-w-[900px] text-left text-xs print:min-w-0">
                                    <thead className="border-b border-border bg-muted/70 text-foreground">
                                        <tr>
                                            <th className="px-2.5 py-2">ሀ) ተ.ቁ</th>
                                            <th className="px-2.5 py-2">ለ) የቋሚ ሠራተኛው TIN</th>
                                            <th className="px-2.5 py-2">ሐ) የሠራተኛው ስም</th>
                                            <th className="px-2.5 py-2">መ) የተቀጠሩበት ቀን</th>
                                            <th className="px-2.5 py-2 text-right">ሠ) የወር ደመወዝ /ብር/</th>
                                            <th className="px-2.5 py-2 text-right">ረ) 7% /ብር/</th>
                                            <th className="px-2.5 py-2 text-right">ሰ) 11% /ብር/</th>
                                            <th className="px-2.5 py-2 text-right">ሸ) 18% /ብር/</th>
                                            <th className="px-2.5 py-2">ፊርማ</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-border">
                                        {records.length === 0 ? (
                                            <tr>
                                                <td colSpan={9} className="px-4 py-8 text-center text-sm text-muted-foreground">
                                                    {filters.branch_id
                                                        ? 'No saved records found for the selected branch and filters.'
                                                        : 'Please select a Branch above to load Saved Data for printing.'}
                                                </td>
                                            </tr>
                                        ) : (
                                            records.map((row) => (
                                                <tr key={`${row.serial_number}-${row.emp_code}`}>
                                                    <td className="px-2.5 py-2">{row.serial_number}</td>
                                                    <td className="px-2.5 py-2">{row.employee_id || row.emp_code || '-'}</td>
                                                    <td className="px-2.5 py-2 font-medium">{row.employee_name}</td>
                                                    <td className="px-2.5 py-2 tabular-nums whitespace-nowrap">{row.hire_date}</td>
                                                    <td className="px-2.5 py-2 text-right tabular-nums">{row.basic_salary}</td>
                                                    <td className="px-2.5 py-2 text-right tabular-nums">{row.employee_contribution}</td>
                                                    <td className="px-2.5 py-2 text-right tabular-nums">{row.employer_contribution}</td>
                                                    <td className="px-2.5 py-2 text-right font-semibold tabular-nums">{row.total_contribution}</td>
                                                    <td className="px-2.5 py-2" />
                                                </tr>
                                            ))
                                        )}
                                    </tbody>
                                    {records.length > 0 && (
                                        <tfoot className="border-t border-border bg-muted/40 font-semibold">
                                            <tr>
                                                <th colSpan={4} className="px-3 py-2 text-right">
                                                    ድምር
                                                </th>
                                                <td className="px-2.5 py-2 text-right tabular-nums">{totals.salary}</td>
                                                <td className="px-2.5 py-2 text-right tabular-nums">{totals.employee}</td>
                                                <td className="px-2.5 py-2 text-right tabular-nums">{totals.employer}</td>
                                                <td className="px-2.5 py-2 text-right tabular-nums">{totals.total}</td>
                                                <td />
                                            </tr>
                                        </tfoot>
                                    )}
                                </table>
                            </div>
                        </section>

                        {/* Summary Grid */}
                        <section className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                            <div className="space-y-1 text-xs font-medium text-muted-foreground">
                                <span>በዚህ ወር ደመወዝ የሚከፈላቸው የሠራተኞች ብዛት</span>
                                <div className={readonlyBox}>{totals.count}</div>
                            </div>
                            <div className="space-y-1 text-xs font-medium text-muted-foreground">
                                <span>የደረሰኝ ቁጥር</span>
                                <div className={readonlyBox}>&nbsp;</div>
                            </div>
                            <div className="space-y-1 text-xs font-medium text-muted-foreground">
                                <span>ቼክ ቁጥር</span>
                                <div className={readonlyBox}>&nbsp;</div>
                            </div>
                        </section>

                        {/* Section 5: Approval Section */}
                        <section className="space-y-3 rounded-md border border-border p-4">
                            <div className="text-sm font-semibold text-foreground">ክፍል-5 የክፍያ ማረጋገጫ</div>

                            <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
                                <div className="rounded bg-muted/40 p-3 text-xs leading-relaxed text-foreground">
                                    ከላይ የተገለጸው ማስታወቂያ የተሰጠው መረጃ ትክክለኛና ሙሉ መሆኑን አረጋግጣለሁ።
                                    ማንኛውም ትክክለኛ ያልሆነ መረጃ ቢገኝ በሕግ ተጠያቂ መሆኔን እገነዘባለሁ።
                                </div>

                                <div className="space-y-2 text-xs">
                                    <div>
                                        <span className="text-muted-foreground">የድርጅቱ/ከፋዩ ስም</span>
                                        <div className={`${readonlyBox} mt-1`}>KALDI&apos;S COFFEE P.L.C</div>
                                    </div>
                                    <div>
                                        <span className="text-muted-foreground">ቀን</span>
                                        <div className={`${readonlyBox} mt-1`}>&nbsp;</div>
                                    </div>
                                </div>

                                <div className="flex items-center justify-center rounded border border-dashed border-border p-4 text-xs font-medium text-muted-foreground">
                                    <span>ማህተም</span>
                                </div>

                                <div className="space-y-2 text-xs">
                                    <div>
                                        <span className="text-muted-foreground">የገንዘብ ተቀባይ ስም</span>
                                        <div className={`${readonlyBox} mt-1`}>&nbsp;</div>
                                    </div>
                                    <div>
                                        <span className="text-muted-foreground">ፊርማ</span>
                                        <div className={`${readonlyBox} mt-1`}>&nbsp;</div>
                                    </div>
                                </div>
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3 text-xs text-muted-foreground">
                                <strong className="text-foreground">Ethiopian Revenue &amp; Customs Authority</strong>
                                <span>(as of 8--/5/2011)</span>
                                <strong className="text-foreground">ERCA Form ---- (P1/2011)</strong>
                            </div>
                        </section>
                    </CardContent>
                </Card>
            </div>
        </AppLayout>
    );
}
