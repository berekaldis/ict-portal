import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import AppLayout from '@/layouts/app-layout';
import { Head, Link, router } from '@inertiajs/react';
import {
    BarChart3,
    PieChart,
    Plus,
    Users,
} from 'lucide-react';
import React from 'react';

interface Props {
    stats: {
        internships: number;
        qualifications: number;
        recruitments: number;
        totalActive: number;
        totalCompleted: number;
        totalBranches: number;
        internshipsRejected: number;
        qualificationsRejected: number;
        totalRejected: number;
    };
    monthlyLineChart: {
        month: string;
        internships: number;
        qualifications: number;
        recruitments: number;
        rejected: number;
    }[];
    branchPositionChart: {
        branch: string;
        total: number;
        positions: { job: string; count: number }[];
    }[];
    branches: string[];
    jobs: string[];
    filters: {
        branch: string;
        job: string;
    };
}

function DoughnutChart({
    segments,
    centerValue,
    centerLabel,
}: {
    segments: { value: number; color: string; label: string }[];
    centerValue: number;
    centerLabel: string;
}) {
    const total = Math.max(
        segments.reduce((sum, s) => sum + s.value, 0),
        1,
    );
    const radius = 44;
    const circumference = 2 * Math.PI * radius;
    let offset = 0;

    return (
        <div className="relative w-40 h-40 mx-auto flex items-center justify-center">
            <svg className="w-full h-full -rotate-90" viewBox="0 0 112 112">
                <circle
                    cx="56"
                    cy="56"
                    r={radius}
                    fill="transparent"
                    stroke="currentColor"
                    className="text-muted/30"
                    strokeWidth="13"
                />
                {segments.map((seg, i) => {
                    const pct = seg.value / total;
                    const dash = pct * circumference;
                    const gap = circumference - dash;
                    const currentOffset = offset;
                    offset += dash;
                    if (seg.value <= 0) return null;
                    return (
                        <circle
                            key={i}
                            cx="56"
                            cy="56"
                            r={radius}
                            fill="transparent"
                            stroke={seg.color}
                            strokeWidth="13"
                            strokeDasharray={`${dash} ${gap}`}
                            strokeDashoffset={-currentOffset}
                            strokeLinecap="round"
                        />
                    );
                })}
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="text-2xl font-bold text-foreground leading-none">{centerValue}</span>
                <span className="text-[11px] text-muted-foreground mt-1">{centerLabel}</span>
            </div>
        </div>
    );
}

const POSITION_COLORS = [
    '#6366f1',
    '#10b981',
    '#f59e0b',
    '#3b82f6',
    '#ec4899',
    '#14b8a6',
    '#8b5cf6',
    '#f97316',
];

export default function HrDashboard({
    stats,
    monthlyLineChart,
    branchPositionChart,
    branches,
    jobs,
    filters,
}: Props) {
    const handleFilterChange = (params: Record<string, string>) => {
        router.get(route('hr.dashboard'), { ...filters, ...params }, { preserveState: true });
    };

    const maxBranchTotal = Math.max(...branchPositionChart.map((b) => b.total), 1);

    const allUniqueJobs = Array.from(
        new Set(branchPositionChart.flatMap((b) => b.positions.map((p) => p.job))),
    );
    const jobColorMap: Record<string, string> = {};
    allUniqueJobs.forEach((j, idx) => {
        jobColorMap[j] = POSITION_COLORS[idx % POSITION_COLORS.length];
    });

    const barItems = [
        { label: 'Internship Requests', value: stats.internships, color: '#f59e0b' },
        { label: 'Qualifications', value: stats.qualifications, color: '#10b981' },
        { label: 'Recruitments', value: stats.recruitments, color: '#3b82f6' },
        { label: 'Rejected', value: stats.totalRejected, color: '#ef4444' },
    ];
    const maxBarVal = Math.max(...barItems.map((b) => b.value), 1);

    const totalDoughnut = stats.internships + stats.qualifications + stats.recruitments + stats.totalRejected;

    return (
        <AppLayout breadcrumbs={[{ title: 'HR Management', href: '/hr' }, { title: 'Dashboard' }]}>
            <Head title="HR Management Dashboard | Kaldis Coffee" />

            <div className="space-y-5 max-w-7xl mx-auto pb-12">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                        <h1 className="text-xl font-bold tracking-tight text-foreground flex items-center gap-2">
                            <Users className="h-5 w-5 text-amber-600" /> Kaldis HR Management Dashboard
                        </h1>
                        <p className="text-xs text-muted-foreground">
                            Oversee internship assignments, probation qualifications, recruitments, and rejections
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        <select
                            value={filters.branch}
                            onChange={(e) => handleFilterChange({ branch: e.target.value })}
                            className="h-8 text-xs rounded-lg border border-border/60 bg-background px-2.5"
                        >
                            <option value="all">All Branches</option>
                            {branches.map((b) => (
                                <option key={b} value={b}>{b}</option>
                            ))}
                        </select>
                        <select
                            value={filters.job}
                            onChange={(e) => handleFilterChange({ job: e.target.value })}
                            className="h-8 text-xs rounded-lg border border-border/60 bg-background px-2.5"
                        >
                            <option value="all">All Positions</option>
                            {jobs.map((j) => (
                                <option key={j} value={j}>{j}</option>
                            ))}
                        </select>
                        <Button asChild size="sm" className="h-8 text-xs bg-amber-700 hover:bg-amber-800 text-white">
                            <Link href={route('hr.internships.index')}>
                                <Plus className="h-3.5 w-3.5 mr-1" /> New Request
                            </Link>
                        </Button>
                    </div>
                </div>

                {/* Top KPI Strip */}
                <Card className="border-border/60 shadow-xs">
                    <CardContent className="p-0">
                        <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-border/50">
                            <div className="p-5 space-y-1.5">
                                <p className="text-xs font-medium text-muted-foreground">Internship Requests</p>
                                <p className="text-3xl font-bold tracking-tight text-foreground">{stats.internships}</p>
                                <p className="text-[11px] font-medium text-red-500">
                                    ↓ {stats.internshipsRejected} Rejected
                                </p>
                            </div>

                            <div className="p-5 space-y-1.5">
                                <p className="text-xs font-medium text-muted-foreground">Qualifications</p>
                                <p className="text-3xl font-bold tracking-tight text-foreground">{stats.qualifications}</p>
                                <p className="text-[11px] font-medium text-red-500">
                                    ↓ {stats.qualificationsRejected} Rejected
                                </p>
                            </div>

                            <div className="p-5 space-y-1.5">
                                <p className="text-xs font-medium text-muted-foreground">Recruitments</p>
                                <p className="text-3xl font-bold tracking-tight text-foreground">{stats.recruitments}</p>
                                <p className="text-[11px] font-medium text-emerald-500">
                                    ↑ Active permanent placements
                                </p>
                            </div>

                            <div className="p-5 space-y-1.5">
                                <p className="text-xs font-medium text-muted-foreground">Total Activity</p>
                                <p className="text-3xl font-bold tracking-tight text-foreground">{stats.totalActive}</p>
                                <p className="text-[11px] font-medium text-red-500">
                                    ↓ {stats.totalRejected} Total Rejected
                                </p>
                            </div>
                        </div>
                    </CardContent>
                </Card>

                {/* Row 1: Bar Chart (Branch with Position) + Doughnut Chart */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                    {/* Bar Chart: Branch with Position */}
                    <Card className="lg:col-span-8 border-border/60 shadow-xs">
                        <CardHeader className="pb-2 pt-4 px-5 flex flex-row items-center justify-between">
                            <CardTitle className="text-sm font-semibold flex items-center gap-2">
                                <BarChart3 className="w-4 h-4 text-indigo-500" /> Branch with Position (Bar Chart)
                            </CardTitle>
                            <span className="text-[11px] text-muted-foreground">Top Branches</span>
                        </CardHeader>
                        <CardContent className="px-5 pb-5 space-y-4">
                            {branchPositionChart.length === 0 ? (
                                <p className="text-xs text-muted-foreground text-center py-8">No branch/position data</p>
                            ) : (
                                <>
                                    <div className="space-y-3">
                                        {branchPositionChart.map((row) => (
                                            <div key={row.branch} className="space-y-1">
                                                <div className="flex items-center justify-between text-xs">
                                                    <span className="font-semibold text-foreground">{row.branch}</span>
                                                    <span className="text-[11px] text-muted-foreground">
                                                        {row.positions.map((p) => `${p.job} (${p.count})`).join(', ')} •{' '}
                                                        <strong className="text-foreground">{row.total}</strong>
                                                    </span>
                                                </div>
                                                <div className="h-3.5 w-full rounded-full bg-muted/50 overflow-hidden flex">
                                                    {row.positions.map((pos) => (
                                                        <div
                                                            key={pos.job}
                                                            title={`${row.branch} — ${pos.job}: ${pos.count}`}
                                                            style={{
                                                                width: `${(pos.count / maxBranchTotal) * 100}%`,
                                                                backgroundColor: jobColorMap[pos.job],
                                                            }}
                                                            className="h-full first:rounded-l-full last:rounded-r-full transition-all"
                                                        />
                                                    ))}
                                                </div>
                                            </div>
                                        ))}
                                    </div>

                                    {allUniqueJobs.length > 0 && (
                                        <div className="flex flex-wrap gap-3 pt-2 border-t border-border/40 text-[11px]">
                                            {allUniqueJobs.map((job) => (
                                                <span key={job} className="flex items-center gap-1.5 text-muted-foreground">
                                                    <span
                                                        className="w-2.5 h-2.5 rounded-full inline-block"
                                                        style={{ backgroundColor: jobColorMap[job] }}
                                                    />
                                                    {job}
                                                </span>
                                            ))}
                                        </div>
                                    )}
                                </>
                            )}
                        </CardContent>
                    </Card>

                    {/* Doughnut Chart */}
                    <Card className="lg:col-span-4 border-border/60 shadow-xs flex flex-col justify-between">
                        <CardHeader className="pb-2 pt-4 px-5 flex flex-row items-center justify-between">
                            <CardTitle className="text-sm font-semibold flex items-center gap-2">
                                <PieChart className="w-4 h-4 text-emerald-500" /> HR Stages (Doughnut Chart)
                            </CardTitle>
                            <span className="text-[11px] text-muted-foreground">All Time</span>
                        </CardHeader>
                        <CardContent className="px-5 pb-5 space-y-5">
                            <DoughnutChart
                                centerValue={totalDoughnut}
                                centerLabel="Total"
                                segments={[
                                    { value: stats.internships, color: '#f59e0b', label: 'Internship Requests' },
                                    { value: stats.qualifications, color: '#10b981', label: 'Qualifications' },
                                    { value: stats.recruitments, color: '#3b82f6', label: 'Recruitments' },
                                    { value: stats.totalRejected, color: '#ef4444', label: 'Rejected' },
                                ]}
                            />
                            <div className="space-y-2 text-xs">
                                <div className="flex items-center justify-between">
                                    <span className="flex items-center gap-2 text-muted-foreground">
                                        <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                                        Internship Requests
                                    </span>
                                    <span className="font-semibold text-foreground">{stats.internships}</span>
                                </div>
                                <div className="flex items-center justify-between">
                                    <span className="flex items-center gap-2 text-muted-foreground">
                                        <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                                        Qualifications
                                    </span>
                                    <span className="font-semibold text-foreground">{stats.qualifications}</span>
                                </div>
                                <div className="flex items-center justify-between">
                                    <span className="flex items-center gap-2 text-muted-foreground">
                                        <span className="w-2.5 h-2.5 rounded-full bg-blue-500" />
                                        Recruitments
                                    </span>
                                    <span className="font-semibold text-foreground">{stats.recruitments}</span>
                                </div>
                                <div className="flex items-center justify-between">
                                    <span className="flex items-center gap-2 text-muted-foreground">
                                        <span className="w-2.5 h-2.5 rounded-full bg-red-500" />
                                        Rejected
                                    </span>
                                    <span className="font-semibold text-red-500">{stats.totalRejected}</span>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                </div>

                {/* Row 2: Vertical Bar Chart (Internship Requests, Qualifications, Recruitments, Rejected) */}
                <Card className="border-border/60 shadow-xs">
                    <CardHeader className="pb-2 pt-4 px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <CardTitle className="text-sm font-semibold flex items-center gap-2">
                            <BarChart3 className="w-4 h-4 text-blue-500" /> Internship Requests, Qualifications, Recruitments & Rejected (Bar Chart)
                        </CardTitle>
                        <div className="flex flex-wrap items-center gap-4 text-[11px] text-muted-foreground">
                            {barItems.map((b) => (
                                <span key={b.label} className="flex items-center gap-1.5">
                                    <span className="w-2.5 h-2.5 rounded-full inline-block" style={{ backgroundColor: b.color }} />
                                    {b.label}
                                </span>
                            ))}
                        </div>
                    </CardHeader>
                    <CardContent className="px-5 pb-5 pt-4">
                        <div className="flex items-end gap-4 h-60 border-b border-l border-border/60 pl-8 pr-4 pt-6 relative">
                            {/* Y-axis labels */}
                            <div className="absolute left-0 top-6 bottom-0 flex flex-col justify-between text-[10px] text-muted-foreground pr-2 text-right w-7">
                                <span>{maxBarVal}</span>
                                <span>{Math.round(maxBarVal * 0.75)}</span>
                                <span>{Math.round(maxBarVal * 0.5)}</span>
                                <span>{Math.round(maxBarVal * 0.25)}</span>
                                <span>0</span>
                            </div>

                            {/* 4 Vertical Bars */}
                            {barItems.map((item) => {
                                const heightPct = Math.round((item.value / maxBarVal) * 100);
                                return (
                                    <div key={item.label} className="flex-1 flex flex-col items-center justify-end h-full group">
                                        <span className="text-xs font-bold text-foreground mb-1">{item.value}</span>
                                        <div
                                            title={`${item.label}: ${item.value}`}
                                            className="w-full max-w-[90px] rounded-t-md transition-all"
                                            style={{
                                                height: `${Math.max(heightPct, item.value > 0 ? 6 : 2)}%`,
                                                backgroundColor: item.color,
                                            }}
                                        />
                                    </div>
                                );
                            })}
                        </div>
                        <div className="grid grid-cols-4 gap-4 pl-8 pr-4 pt-2 text-center text-xs font-medium text-muted-foreground">
                            {barItems.map((item) => (
                                <span key={item.label}>{item.label}</span>
                            ))}
                        </div>
                    </CardContent>
                </Card>
            </div>
        </AppLayout>
    );
}
