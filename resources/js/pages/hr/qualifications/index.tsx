import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { SearchableSelect } from '@/components/ui/searchable-select';
import LetterModal, { LetterData } from '@/components/hr/letter-modal';
import AppLayout from '@/layouts/app-layout';
import { Head, Link, router, useForm } from '@inertiajs/react';
import {
    ArrowLeft,
    CheckCircle2,
    Filter,
    Plus,
    Printer,
    Search,
    Trash2,
    UserCheck,
} from 'lucide-react';
import React, { useEffect, useState } from 'react';

interface QualificationItem {
    id: number;
    request_id: string;
    name: string;
    gender: string;
    branch: string;
    job: string;
    probation_start: string;
    manager_name: string | null;
    manager_rank: string | null;
    reference_status: string;
    internship_ref_id: string | null;
    created_at: string;
}

interface Props {
    qualifications: {
        data: QualificationItem[];
        current_page: number;
        last_page: number;
        total: number;
        links: { url: string | null; label: string; active: boolean }[];
    };
    branches: string[];
    jobs: string[];
    ranks: string[];
    pendingInternships: { request_id: string; name: string; gender: string; work_branch: string; job: string }[];
    filters: {
        search: string;
        branch: string;
        status: string;
    };
}

export default function QualificationIndex({
    qualifications,
    branches,
    jobs,
    ranks,
    pendingInternships,
    filters,
}: Props) {
    const [search, setSearch] = useState(filters.search || '');
    const [createOpen, setCreateOpen] = useState(false);
    const [selectedLetter, setSelectedLetter] = useState<LetterData | null>(null);
    const [rejectMode, setRejectMode] = useState(false);
    const [rejectionReason, setRejectionReason] = useState('');
    const [rejecting, setRejecting] = useState(false);

    const { data, setData, post, processing, reset } = useForm({
        name: '',
        gender: 'አቶ',
        branch: '',
        job: '',
        probation_start: new Date().toISOString().split('T')[0],
        manager_name: '',
        manager_rank: '',
        destination: '',
        internship_ref_id: '',
    });

    const handleSelectInternship = (refId: string) => {
        setData('internship_ref_id', refId);
        const match = pendingInternships.find((i) => i.request_id === refId);
        if (match) {
            setData((prev) => ({
                ...prev,
                internship_ref_id: refId,
                name: match.name,
                gender: match.gender,
                branch: match.work_branch,
                job: match.job,
            }));
        }
    };

    const handleCreate = (e: React.FormEvent) => {
        e.preventDefault();
        if (!data.branch || !data.job) {
            alert('Please select Branch and Position / Job.');
            return;
        }
        post(route('hr.qualifications.store'), {
            onSuccess: () => {
                setCreateOpen(false);
                reset();
            },
        });
    };

    const handleReject = () => {
        if (!data.internship_ref_id) {
            alert('Please select an Internship Request first to reject.');
            return;
        }
        if (!rejectionReason.trim()) {
            alert('Rejection reason is mandatory.');
            return;
        }
        setRejecting(true);
        router.post(
            route('hr.qualifications.reject'),
            {
                internship_ref_id: data.internship_ref_id,
                rejection_reason: rejectionReason.trim(),
            },
            {
                onSuccess: () => {
                    setRejectMode(false);
                    setRejectionReason('');
                    setCreateOpen(false);
                    reset();
                },
                onFinish: () => setRejecting(false),
            },
        );
    };

    const handleDelete = (id: number) => {
        if (confirm('Delete this qualification record?')) {
            router.delete(route('hr.qualifications.destroy', id));
        }
    };

    const viewLetter = async (id: number) => {
        try {
            const res = await fetch(`/hr/qualifications/${id}/letter`);
            const json = await res.json();
            setSelectedLetter(json);
        } catch (e) {
            alert('Failed to load letter.');
        }
    };

    const applyFilter = (params: Record<string, string>) => {
        router.get(route('hr.qualifications.index'), { ...filters, search, ...params }, { preserveState: true });
    };

    return (
        <AppLayout breadcrumbs={[{ title: 'HR Management', href: '/hr' }, { title: 'Qualification Records' }]}>
            <Head title="Qualification Records | Kaldis HR" />

            <div className="space-y-6 max-w-7xl mx-auto pb-12">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-border/40">
                    <div className="flex items-center gap-3">
                        <Button asChild variant="outline" size="icon" className="h-9 w-9">
                            <Link href={route('hr.dashboard')}>
                                <ArrowLeft className="h-4 w-4" />
                            </Link>
                        </Button>
                        <div>
                            <h1 className="text-xl font-bold tracking-tight text-foreground flex items-center gap-2">
                                <UserCheck className="h-5 w-5 text-emerald-600" /> Qualification Records (የሙከራ ጊዜ ማጠናቀቅ)
                            </h1>
                            <p className="text-xs text-muted-foreground">
                                Manage staff probation evaluations, manager approvals, and official confirmation letters
                            </p>
                        </div>
                    </div>

                    <Button onClick={() => setCreateOpen(true)} size="sm" className="h-9 bg-emerald-700 hover:bg-emerald-800 text-white font-medium">
                        <Plus className="h-4 w-4 mr-1.5" /> Record Qualification
                    </Button>
                </div>

                {/* Filters */}
                <div className="bg-card rounded-xl p-3 border border-border/50 flex flex-col sm:flex-row items-center justify-between gap-3 shadow-xs">
                    <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                        <div className="w-48">
                            <SearchableSelect
                                options={branches}
                                value={filters.branch || 'all'}
                                onValueChange={(val) => applyFilter({ branch: val })}
                                placeholder="All Branches"
                                searchPlaceholder="Search branch..."
                                allowAll
                                allLabel="All Branches"
                                allValue="all"
                                className="h-8 text-xs"
                            />
                        </div>

                        <select
                            value={filters.status}
                            onChange={(e) => applyFilter({ status: e.target.value })}
                            className="h-8 text-xs rounded-lg border-border/60 bg-muted/20 px-2.5 font-medium"
                        >
                            <option value="all">All Statuses</option>
                            <option value="Pending">Pending</option>
                            <option value="Approved">Approved</option>
                            <option value="Completed">Completed</option>
                            <option value="Rejected">Rejected</option>
                        </select>
                    </div>

                    <div className="relative w-full sm:w-72">
                        <Search className="w-3.5 h-3.5 text-muted-foreground absolute left-2.5 top-2.5" />
                        <Input
                            placeholder="Search by ID, name, or manager..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && applyFilter({ search })}
                            className="h-8 text-xs pl-8"
                        />
                    </div>
                </div>

                {/* Table */}
                <Card className="border-border/60 shadow-xs overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs border-collapse">
                            <thead>
                                <tr className="border-b border-border/60 bg-muted/40 font-semibold text-muted-foreground">
                                    <th className="p-3">Record ID</th>
                                    <th className="p-3">Staff Name</th>
                                    <th className="p-3">Branch</th>
                                    <th className="p-3">Position</th>
                                    <th className="p-3">Probation Start</th>
                                    <th className="p-3">Evaluating Manager</th>
                                    <th className="p-3">Internship Ref</th>
                                    <th className="p-3">Status</th>
                                    <th className="p-3 text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border/30">
                                {qualifications.data.length === 0 ? (
                                    <tr>
                                        <td colSpan={9} className="p-8 text-center text-muted-foreground">
                                            No qualification records found.
                                        </td>
                                    </tr>
                                ) : (
                                    qualifications.data.map((item) => (
                                        <tr key={item.id} className="hover:bg-muted/20 transition-colors">
                                            <td className="p-3 font-mono font-bold text-foreground">{item.request_id}</td>
                                            <td className="p-3 font-medium text-foreground">
                                                {item.gender} {item.name}
                                            </td>
                                            <td className="p-3 font-medium text-foreground">{item.branch}</td>
                                            <td className="p-3 text-muted-foreground">{item.job}</td>
                                            <td className="p-3 text-muted-foreground">{item.probation_start}</td>
                                            <td className="p-3 text-muted-foreground">
                                                {item.manager_name ? `${item.manager_name} (${item.manager_rank || 'Mgr'})` : '-'}
                                            </td>
                                            <td className="p-3 font-mono text-muted-foreground">{item.internship_ref_id || '-'}</td>
                                            <td className="p-3">
                                                <Badge
                                                    variant="outline"
                                                    className={`text-[10px] ${
                                                        item.reference_status === 'Approved' || item.reference_status === 'Completed'
                                                            ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/30'
                                                            : item.reference_status === 'Rejected'
                                                            ? 'bg-red-500/10 text-red-600 border-red-500/30'
                                                            : 'bg-amber-500/10 text-amber-600 border-amber-500/30'
                                                    }`}
                                                >
                                                    {item.reference_status}
                                                </Badge>
                                            </td>
                                            <td className="p-3 text-right">
                                                <div className="flex items-center justify-end gap-1">
                                                    <Button
                                                        variant="outline"
                                                        size="sm"
                                                        onClick={() => viewLetter(item.id)}
                                                        className="h-7 text-[10px] px-2 text-foreground"
                                                    >
                                                        <Printer className="w-3 h-3 mr-1" /> Letter
                                                    </Button>
                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        className="h-7 w-7 text-destructive hover:text-destructive"
                                                        onClick={() => handleDelete(item.id)}
                                                    >
                                                        <Trash2 className="w-3.5 h-3.5" />
                                                    </Button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>

                    {/* Pagination */}
                    {qualifications.last_page > 1 && (
                        <div className="p-3 border-t border-border/40 flex items-center justify-between text-xs text-muted-foreground">
                            <div>Showing page {qualifications.current_page} of {qualifications.last_page}</div>
                            <div className="flex gap-1">
                                {qualifications.links.map((link, idx) => (
                                    <Button
                                        key={idx}
                                        asChild={!!link.url}
                                        disabled={!link.url}
                                        variant={link.active ? 'default' : 'outline'}
                                        size="sm"
                                        className="h-7 text-xs px-2.5"
                                    >
                                        {link.url ? (
                                            <Link href={link.url} dangerouslySetInnerHTML={{ __html: link.label }} />
                                        ) : (
                                            <span dangerouslySetInnerHTML={{ __html: link.label }} />
                                        )}
                                    </Button>
                                ))}
                            </div>
                        </div>
                    )}
                </Card>

                {/* Create Modal */}
                <Dialog open={createOpen} onOpenChange={setCreateOpen}>
                    <DialogContent className="max-w-lg">
                        <DialogHeader>
                            <DialogTitle className="text-base font-bold flex items-center gap-2">
                                <UserCheck className="w-5 h-5 text-emerald-600" /> Record Probation Qualification
                            </DialogTitle>
                            <DialogDescription className="text-xs">
                                Confirm successful completion of probation period and generate official verification document.
                            </DialogDescription>
                        </DialogHeader>

                        <form onSubmit={handleCreate} className="space-y-4 pt-2">
                            {/* Link to previous internship */}
                            {pendingInternships.length > 0 && (
                                <div className="p-2.5 rounded-lg border border-border/50 bg-muted/20 space-y-1">
                                    <Label className="text-[11px] font-semibold text-muted-foreground">
                                        Import from Active Internship (Optional):
                                    </Label>
                                    <select
                                        value={data.internship_ref_id}
                                        onChange={(e) => handleSelectInternship(e.target.value)}
                                        className="w-full text-xs rounded border-border/60 bg-background py-1.5 px-2"
                                    >
                                        <option value="">-- Choose Internship Request --</option>
                                        {pendingInternships.map((i) => (
                                            <option key={i.request_id} value={i.request_id}>
                                                {i.request_id}: {i.gender} {i.name} ({i.work_branch} - {i.job})
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            )}

                            <div className="grid grid-cols-3 gap-3">
                                <div>
                                    <Label className="text-xs font-semibold">Title</Label>
                                    <select
                                        value={data.gender}
                                        onChange={(e) => setData('gender', e.target.value)}
                                        className="w-full text-xs rounded-lg border-border/60 bg-muted/20 py-2 px-2.5 mt-1 font-medium"
                                    >
                                        <option value="አቶ">አቶ</option>
                                        <option value="ወ/ሪት">ወ/ሪት</option>
                                        <option value="ወ/ሮ">ወ/ሮ</option>
                                        <option value="Mr.">Mr.</option>
                                        <option value="Ms.">Ms.</option>
                                    </select>
                                </div>
                                <div className="col-span-2">
                                    <Label className="text-xs font-semibold">Staff Full Name <span className="text-red-500">*</span></Label>
                                    <Input
                                        placeholder="Full Name..."
                                        value={data.name}
                                        onChange={(e) => setData('name', e.target.value)}
                                        className="text-xs h-9 mt-1"
                                        required
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div className="space-y-1">
                                    <Label className="text-xs font-semibold">Branch <span className="text-red-500">*</span></Label>
                                    <SearchableSelect
                                        options={branches}
                                        value={data.branch}
                                        onValueChange={(val) => setData('branch', val)}
                                        placeholder="Select branch..."
                                        searchPlaceholder="Search branch..."
                                        className="w-full text-xs"
                                    />
                                </div>
                                <div className="space-y-1">
                                    <Label className="text-xs font-semibold">Position / Job <span className="text-red-500">*</span></Label>
                                    <SearchableSelect
                                        options={jobs}
                                        value={data.job}
                                        onValueChange={(val) => setData('job', val)}
                                        placeholder="Select Job..."
                                        searchPlaceholder="Search job..."
                                        className="w-full text-xs"
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <Label className="text-xs font-semibold">Evaluating Manager <span className="text-red-500">*</span></Label>
                                    <Input
                                        placeholder="Manager Name..."
                                        value={data.manager_name}
                                        onChange={(e) => setData('manager_name', e.target.value)}
                                        className="text-xs h-9 mt-1"
                                        required
                                    />
                                </div>
                                <div>
                                    <Label className="text-xs font-semibold">Manager Rank <span className="text-red-500">*</span></Label>
                                    <select
                                        value={data.manager_rank}
                                        onChange={(e) => setData('manager_rank', e.target.value)}
                                        className="w-full text-xs rounded-lg border-border/60 bg-muted/20 py-2 px-2.5 mt-1 font-medium"
                                        required
                                    >
                                        <option value="">Select Rank...</option>
                                        {ranks.map((r) => (
                                            <option key={r} value={r}>{r}</option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <Label className="text-xs font-semibold">Probation Start Date <span className="text-red-500">*</span></Label>
                                    <Input
                                        type="date"
                                        value={data.probation_start}
                                        onChange={(e) => setData('probation_start', e.target.value)}
                                        className="text-xs h-9 mt-1"
                                        required
                                    />
                                </div>
                                <div>
                                    <Label className="text-xs font-semibold">Destination Branch (Optional)</Label>
                                    <Input
                                        placeholder="Optional..."
                                        value={data.destination}
                                        onChange={(e) => setData('destination', e.target.value)}
                                        className="text-xs h-9 mt-1"
                                    />
                                </div>
                            </div>

                            {rejectMode && (
                                <div className="rounded-lg border border-red-300 bg-red-50/70 dark:bg-red-950/20 p-3 space-y-2">
                                    <Label className="text-xs font-semibold text-red-700 dark:text-red-400">
                                        Rejection Reason <span className="text-red-500">*</span>
                                    </Label>
                                    <textarea
                                        value={rejectionReason}
                                        onChange={(e) => setRejectionReason(e.target.value)}
                                        placeholder="Enter mandatory reason for rejection..."
                                        rows={2}
                                        className="w-full text-xs rounded-md border border-red-300 bg-background p-2 focus:outline-none focus:ring-2 focus:ring-red-500"
                                        required
                                    />
                                </div>
                            )}

                            <div className="flex justify-end gap-2 pt-3 border-t border-border/40">
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={() => {
                                        setRejectMode(false);
                                        setRejectionReason('');
                                        setCreateOpen(false);
                                    }}
                                >
                                    Cancel
                                </Button>
                                <Button
                                    type="button"
                                    size="sm"
                                    disabled={rejecting}
                                    onClick={() => {
                                        if (!rejectMode) {
                                            if (!data.internship_ref_id) {
                                                alert('Please select an Internship Request first to reject.');
                                                return;
                                            }
                                            setRejectMode(true);
                                            return;
                                        }
                                        handleReject();
                                    }}
                                    className="bg-red-600 hover:bg-red-700 text-white"
                                >
                                    {rejecting ? 'Rejecting...' : 'Reject'}
                                </Button>
                                <Button type="submit" size="sm" disabled={processing} className="bg-emerald-700 hover:bg-emerald-800 text-white">
                                    {processing ? 'Saving...' : 'Saved'}
                                </Button>
                            </div>
                        </form>
                    </DialogContent>
                </Dialog>

                {/* Printable Letter Modal */}
                <LetterModal
                    open={!!selectedLetter}
                    onClose={() => setSelectedLetter(null)}
                    letter={selectedLetter}
                />
            </div>
        </AppLayout>
    );
}
