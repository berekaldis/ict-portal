import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Textarea } from '@/components/ui/textarea';
import { usePermission } from '@/hooks/user-permissions';
import AppLayout from '@/layouts/app-layout';
import { Head, Link, router } from '@inertiajs/react';
import {
    Download,
    Edit,
    FileBadge,
    FileCheck2,
    FileUp,
    FolderOpen,
    Plus,
    RotateCcw,
    Search,
    Trash2,
    Upload,
} from 'lucide-react';
import React, { useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';

interface EInvoiceFileItem {
    id: number;
    establishment_id: number | null;
    slot: number;
    slot_label: string;
    original_name: string;
    mime_type: string | null;
    file_size: number | null;
    uploaded_by: string | null;
    updated_at: string;
}

interface EInvoiceEstablishmentItem {
    id: number;
    establishment_no: string;
    branch_name: string;
    source_no: string;
    city: string;
    woreda: string;
    house_no: string;
    phone: string;
    email: string;
    registered_name: string;
    start_date: string;
    end_date: string;
    note: string | null;
    updated_by: string;
    deleted_at: string | null;
    files?: EInvoiceFileItem[];
}

interface Props {
    establishments: EInvoiceEstablishmentItem[];
    generalFiles: EInvoiceFileItem[];
    fileSlots: Record<number, string>;
}

type FilterKey = 'all' | 'live' | 'nosource' | 'closed' | 'deleted';

const EMPTY_FORM = {
    establishment_no: '',
    branch_name: '',
    source_no: '',
    city: '',
    woreda: '',
    house_no: '',
    phone: '',
    email: 'einvoice@kaldisbunna.et',
    registered_name: 'KALDIS COFFEE PRIVATE LIMITED COMPANY',
    start_date: '',
    end_date: '',
    note: '',
};

function formatBytes(bytes?: number | null): string {
    if (!bytes) return '';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function getTodayStr(): string {
    const d = new Date();
    const offset = d.getTimezoneOffset() * 60000;
    return new Date(d.getTime() - offset).toISOString().slice(0, 10);
}

function FourFileUploadGrid({
    establishmentId,
    files,
    fileSlots,
    canUpload,
    canDelete,
}: {
    establishmentId: number | null;
    files: EInvoiceFileItem[];
    fileSlots: Record<number, string>;
    canUpload: boolean;
    canDelete: boolean;
}) {
    const [uploadingSlot, setUploadingSlot] = useState<number | null>(null);
    const inputRefs = useRef<Record<number, HTMLInputElement | null>>({});

    const handleFilePicked = (slot: number, file: File | undefined) => {
        if (!file) return;
        setUploadingSlot(slot);

        const formData = new FormData();
        formData.append('slot', String(slot));
        if (establishmentId !== null) {
            formData.append('establishment_id', String(establishmentId));
        }
        formData.append('slot_label', fileSlots[slot] || `File ${slot}`);
        formData.append('file', file);

        router.post(route('einvoice.files.upload'), formData, {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => toast.success(`Uploaded ${file.name} to Slot ${slot}.`),
            onError: (errors: any) => toast.error(errors.file || 'File upload failed.'),
            onFinish: () => {
                setUploadingSlot(null);
                if (inputRefs.current[slot]) {
                    inputRefs.current[slot]!.value = '';
                }
            },
        });
    };

    const handleDeleteFile = (fileItem: EInvoiceFileItem) => {
        if (!confirm(`Remove "${fileItem.original_name}"?`)) return;
        router.delete(route('einvoice.files.delete', fileItem.id), {
            preserveScroll: true,
            onSuccess: () => toast.success('File removed.'),
            onError: () => toast.error('Failed to remove file.'),
        });
    };

    return (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[1, 2, 3, 4].map((slot) => {
                const slotFile = files.find((f) => Number(f.slot) === slot);
                const slotTitle = fileSlots[slot] || `File ${slot}`;
                const isUploading = uploadingSlot === slot;

                return (
                    <div
                        key={slot}
                        className="flex flex-col justify-between rounded-lg border border-border/70 bg-card p-3 shadow-2xs"
                    >
                        <div className="space-y-1.5">
                            <div className="flex items-center justify-between gap-2">
                                <Badge variant="secondary" className="text-[11px]">
                                    Upload {slot} / 4
                                </Badge>
                                {slotFile && (
                                    <Badge className="border-0 bg-emerald-100 text-[10px] text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300">
                                        Uploaded
                                    </Badge>
                                )}
                            </div>
                            <p className="text-xs font-semibold text-foreground leading-snug">{slotTitle}</p>

                            {slotFile ? (
                                <div className="rounded-md bg-muted/50 px-2.5 py-2 text-xs">
                                    <p className="truncate font-medium text-foreground" title={slotFile.original_name}>
                                        {slotFile.original_name}
                                    </p>
                                    <p className="text-[11px] text-muted-foreground">
                                        {formatBytes(slotFile.file_size)}
                                        {slotFile.uploaded_by ? ` • ${slotFile.uploaded_by}` : ''}
                                    </p>
                                </div>
                            ) : (
                                <p className="text-[11px] italic text-muted-foreground py-2">No file uploaded yet</p>
                            )}
                        </div>

                        <div className="mt-3 flex flex-wrap items-center gap-1.5">
                            <input
                                ref={(el) => {
                                    inputRefs.current[slot] = el;
                                }}
                                type="file"
                                className="hidden"
                                onChange={(e) => handleFilePicked(slot, e.target.files?.[0])}
                            />
                            {canUpload && (
                                <Button
                                    type="button"
                                    size="sm"
                                    variant={slotFile ? 'outline' : 'default'}
                                    disabled={isUploading}
                                    onClick={() => inputRefs.current[slot]?.click()}
                                    className="h-8 flex-1 gap-1.5 text-xs"
                                >
                                    <Upload className="h-3.5 w-3.5" />
                                    {isUploading ? 'Uploading...' : slotFile ? `Replace File ${slot}` : `Upload File ${slot}`}
                                </Button>
                            )}

                            {slotFile && (
                                <Button asChild type="button" size="sm" variant="outline" className="h-8 px-2.5" title="Download file">
                                    <a href={route('einvoice.files.download', slotFile.id)}>
                                        <Download className="h-3.5 w-3.5" />
                                    </a>
                                </Button>
                            )}

                            {slotFile && canDelete && (
                                <Button
                                    type="button"
                                    size="sm"
                                    variant="ghost"
                                    onClick={() => handleDeleteFile(slotFile)}
                                    className="h-8 px-2 text-destructive hover:bg-destructive/10 hover:text-destructive"
                                    title="Delete file"
                                >
                                    <Trash2 className="h-3.5 w-3.5" />
                                </Button>
                            )}
                        </div>
                    </div>
                );
            })}
        </div>
    );
}

export default function EInvoiceIndex({ establishments = [], generalFiles = [], fileSlots }: Props) {
    const { can } = usePermission();
    const canCreate = can('einvoice.create');
    const canEdit = can('einvoice.edit');
    const canDelete = can('einvoice.delete');
    const canUploadFiles = canCreate || canEdit;

    const [filter, setFilter] = useState<FilterKey>('all');
    const [search, setSearch] = useState('');
    const [uploadTargetId, setUploadTargetId] = useState<string>('general');

    const [formOpen, setFormOpen] = useState(false);
    const [editingItem, setEditingItem] = useState<EInvoiceEstablishmentItem | null>(null);
    const [formData, setFormData] = useState(EMPTY_FORM);
    const [formErrors, setFormErrors] = useState<Record<string, string>>({});
    const [saving, setSaving] = useState(false);

    const [deleteTarget, setDeleteTarget] = useState<EInvoiceEstablishmentItem | null>(null);
    const [filesModalEstId, setFilesModalEstId] = useState<number | null>(null);

    const todayStr = getTodayStr();
    const isClosed = (r: EInvoiceEstablishmentItem) => Boolean(r.end_date && r.end_date <= todayStr);

    const filterPredicates: Record<FilterKey, (r: EInvoiceEstablishmentItem) => boolean> = {
        all: (r) => !r.deleted_at,
        live: (r) => !r.deleted_at && Boolean(r.source_no),
        nosource: (r) => !r.deleted_at && !r.source_no,
        closed: (r) => !r.deleted_at && isClosed(r),
        deleted: (r) => Boolean(r.deleted_at),
    };

    const counts = useMemo(
        () => ({
            all: establishments.filter(filterPredicates.all).length,
            live: establishments.filter(filterPredicates.live).length,
            nosource: establishments.filter(filterPredicates.nosource).length,
            closed: establishments.filter(filterPredicates.closed).length,
            deleted: establishments.filter(filterPredicates.deleted).length,
        }),
        [establishments]
    );

    const filteredRows = useMemo(() => {
        const q = search.trim().toLowerCase();
        return establishments.filter(filterPredicates[filter]).filter((r) => {
            if (!q) return true;
            const hay = [
                r.establishment_no,
                r.branch_name,
                r.source_no,
                r.city,
                `ወረዳ ${r.woreda}`,
                r.woreda,
                r.house_no,
                r.phone,
                r.note || '',
            ]
                .join(' ')
                .toLowerCase();
            return hay.includes(q);
        });
    }, [establishments, filter, search]);

    const activeUploadEst =
        uploadTargetId === 'general'
            ? null
            : establishments.find((e) => String(e.id) === uploadTargetId) ?? null;
    const activeUploadFiles = activeUploadEst ? activeUploadEst.files || [] : generalFiles;

    const filesModalEst =
        filesModalEstId !== null ? establishments.find((e) => e.id === filesModalEstId) ?? null : null;

    const getStatusBadge = (r: EInvoiceEstablishmentItem) => {
        if (r.deleted_at) {
            return <Badge className="border-0 bg-zinc-200 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">Deleted</Badge>;
        }
        if (isClosed(r) && r.source_no) {
            return <Badge className="border-0 bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300">End Date + POS</Badge>;
        }
        if (isClosed(r)) {
            return <Badge className="border-0 bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300">End Date Set</Badge>;
        }
        if (r.source_no) {
            return <Badge className="border-0 bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300">Has POS</Badge>;
        }
        return <Badge className="border-0 bg-sky-100 text-sky-800 dark:bg-sky-900/30 dark:text-sky-300">No Source</Badge>;
    };

    const openCreateModal = () => {
        setEditingItem(null);
        setFormData(EMPTY_FORM);
        setFormErrors({});
        setFormOpen(true);
    };

    const openEditModal = (item: EInvoiceEstablishmentItem) => {
        setEditingItem(item);
        setFormData({
            establishment_no: item.establishment_no || '',
            branch_name: item.branch_name || '',
            source_no: item.source_no || '',
            city: item.city || '',
            woreda: item.woreda || '',
            house_no: item.house_no || '',
            phone: item.phone || '',
            email: item.email || '',
            registered_name: item.registered_name || '',
            start_date: item.start_date || '',
            end_date: item.end_date || '',
            note: item.note || '',
        });
        setFormErrors({});
        setFormOpen(true);
    };

    const handleSave = (e: React.FormEvent) => {
        e.preventDefault();
        setSaving(true);
        setFormErrors({});

        const payload = {
            ...formData,
            source_no: formData.source_no.trim().toUpperCase(),
        };

        const options = {
            preserveScroll: true,
            onSuccess: () => {
                setFormOpen(false);
                toast.success(editingItem ? 'Establishment updated.' : 'Establishment created.');
            },
            onError: (errors: Record<string, string>) => {
                setFormErrors(errors);
                toast.error('Please fix the highlighted validation errors.');
            },
            onFinish: () => setSaving(false),
        };

        if (editingItem) {
            router.put(route('einvoice.update', editingItem.id), payload, options);
        } else {
            router.post(route('einvoice.store'), payload, options);
        }
    };

    const handleDelete = () => {
        if (!deleteTarget) return;
        router.delete(route('einvoice.destroy', deleteTarget.id), {
            preserveScroll: true,
            onSuccess: () => {
                setDeleteTarget(null);
                toast.success('Establishment moved to Deleted.');
            },
            onError: () => toast.error('Failed to delete establishment.'),
        });
    };

    const handleRestore = (item: EInvoiceEstablishmentItem) => {
        router.post(
            route('einvoice.restore', item.id),
            {},
            {
                preserveScroll: true,
                onSuccess: () => toast.success('Establishment restored.'),
                onError: () => toast.error('Failed to restore establishment.'),
            }
        );
    };

    const filterButtons: { key: FilterKey; label: string; count: number }[] = [
        { key: 'all', label: 'All Active', count: counts.all },
        { key: 'live', label: 'Has POS (Source)', count: counts.live },
        { key: 'nosource', label: 'No Source', count: counts.nosource },
        { key: 'closed', label: 'End Date Set', count: counts.closed },
        { key: 'deleted', label: 'Deleted', count: counts.deleted },
    ];

    return (
        <AppLayout breadcrumbs={[{ title: 'E-Invoice', href: '/e-invoice' }, { title: 'Establishments & Files' }]}>
            <Head title="E-Invoice Establishments" />

            <div className="mx-auto max-w-screen-2xl space-y-5">
                {/* Header */}
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-3">
                        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-900 text-white shadow-sm">
                            <FileBadge className="h-6 w-6" />
                        </div>
                        <div>
                            <h1 className="text-xl font-bold tracking-tight text-foreground">
                                E-Invoice Establishments & Document Hub
                            </h1>
                            <p className="text-xs text-muted-foreground">
                                Internal branch establishment registry, 4-file certificate uploads, and INSA request form generator (does not alter MOR portal)
                            </p>
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        <Button asChild variant="outline" size="sm" className="gap-1.5">
                            <Link href={route('einvoice.certificate-request')}>
                                <FileCheck2 className="h-4 w-4 text-amber-700" />
                                Generate Certificate Request Form
                            </Link>
                        </Button>
                        {canCreate && (
                            <Button
                                size="sm"
                                onClick={openCreateModal}
                                className="gap-1.5 bg-amber-900 hover:bg-amber-800 text-white"
                            >
                                <Plus className="h-4 w-4" />
                                Add Establishment
                            </Button>
                        )}
                    </div>
                </div>

                {/* 4 File Upload Buttons Section */}
                <Card className="border shadow-xs">
                    <CardHeader className="pb-3">
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                            <div>
                                <CardTitle className="flex items-center gap-2 text-base">
                                    <FileUp className="h-4 w-4 text-amber-700" />
                                    E-Invoice Document Uploads (4 Files)
                                </CardTitle>
                                <CardDescription className="text-xs">
                                    Upload your 4 E-Invoice files (Request Form, CSR, Issued Certificate, Supporting Docs) either company-wide or for a specific branch.
                                </CardDescription>
                            </div>
                            <div className="w-full sm:w-72">
                                <Select value={uploadTargetId} onValueChange={setUploadTargetId}>
                                    <SelectTrigger className="h-9 text-xs">
                                        <SelectValue placeholder="Select Target (General / Branch)" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="general">General / Company-Wide (4 Files)</SelectItem>
                                        {establishments
                                            .filter((e) => !e.deleted_at)
                                            .map((est) => (
                                                <SelectItem key={est.id} value={String(est.id)}>
                                                    {est.branch_name || est.establishment_no} ({est.establishment_no})
                                                </SelectItem>
                                            ))}
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>
                    </CardHeader>
                    <CardContent>
                        <FourFileUploadGrid
                            establishmentId={activeUploadEst ? activeUploadEst.id : null}
                            files={activeUploadFiles}
                            fileSlots={fileSlots}
                            canUpload={canUploadFiles}
                            canDelete={canDelete || canEdit}
                        />
                    </CardContent>
                </Card>

                {/* Filter Tabs & Search */}
                <Card className="border shadow-xs">
                    <CardContent className="p-4">
                        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                            <div className="flex flex-wrap gap-1.5">
                                {filterButtons.map((fb) => (
                                    <Button
                                        key={fb.key}
                                        type="button"
                                        size="sm"
                                        variant={filter === fb.key ? 'default' : 'outline'}
                                        onClick={() => setFilter(fb.key)}
                                        className={
                                            filter === fb.key
                                                ? 'h-8 bg-amber-900 text-xs text-white hover:bg-amber-800'
                                                : 'h-8 text-xs'
                                        }
                                    >
                                        <span>{fb.label}</span>
                                        <Badge
                                            variant="secondary"
                                            className="ml-1.5 px-1.5 py-0 text-[10px] font-bold"
                                        >
                                            {fb.count}
                                        </Badge>
                                    </Button>
                                ))}
                            </div>

                            <div className="relative w-full lg:w-80">
                                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                                <Input
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    placeholder="Search branch, establishment no, source, phone..."
                                    className="h-9 pl-8 text-xs"
                                />
                            </div>
                        </div>
                    </CardContent>
                </Card>

                {/* Establishments Table */}
                <Card className="overflow-hidden border shadow-xs">
                    <div className="overflow-x-auto">
                        <Table>
                            <TableHeader>
                                <TableRow className="bg-amber-950/95 hover:bg-amber-950/95">
                                    <TableHead className="text-xs font-semibold text-white">Establishment No</TableHead>
                                    <TableHead className="text-xs font-semibold text-white">Branch</TableHead>
                                    <TableHead className="text-xs font-semibold text-white">Address</TableHead>
                                    <TableHead className="text-xs font-semibold text-white">Source Number (System ID)</TableHead>
                                    <TableHead className="text-xs font-semibold text-white">Phone</TableHead>
                                    <TableHead className="text-xs font-semibold text-white">Files</TableHead>
                                    <TableHead className="text-xs font-semibold text-white">Status</TableHead>
                                    <TableHead className="text-right text-xs font-semibold text-white">Actions</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {filteredRows.length === 0 ? (
                                    <TableRow>
                                        <TableCell colSpan={8} className="py-12 text-center text-sm text-muted-foreground">
                                            {search
                                                ? 'No establishments match your search.'
                                                : 'No establishments found in this filter.'}
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    filteredRows.map((r) => {
                                        const fileCount = (r.files || []).length;
                                        return (
                                            <TableRow key={r.id} className="hover:bg-muted/40">
                                                <TableCell className="font-mono text-xs font-semibold">
                                                    {r.establishment_no}
                                                </TableCell>
                                                <TableCell className="text-sm">
                                                    {r.branch_name ? (
                                                        <span className="font-medium text-foreground">{r.branch_name}</span>
                                                    ) : (
                                                        <span className="text-xs italic text-muted-foreground">
                                                            Branch name not set
                                                        </span>
                                                    )}
                                                </TableCell>
                                                <TableCell className="text-xs">
                                                    <div className="font-medium">{r.city}</div>
                                                    <div className="text-muted-foreground">
                                                        {/^\d+$/.test(r.woreda) ? `Woreda ${r.woreda}` : r.woreda}
                                                        {r.house_no ? ` · ${r.house_no}` : ''}
                                                    </div>
                                                </TableCell>
                                                <TableCell className="font-mono text-xs font-semibold text-rose-700 dark:text-rose-400">
                                                    {r.source_no || <span className="text-muted-foreground">—</span>}
                                                </TableCell>
                                                <TableCell className="font-mono text-xs">
                                                    {r.phone || '—'}
                                                </TableCell>
                                                <TableCell>
                                                    <Button
                                                        type="button"
                                                        size="sm"
                                                        variant="outline"
                                                        onClick={() => setFilesModalEstId(r.id)}
                                                        className="h-7 gap-1 px-2 text-xs"
                                                    >
                                                        <FolderOpen className="h-3.5 w-3.5 text-amber-700" />
                                                        <span>{fileCount}/4</span>
                                                    </Button>
                                                </TableCell>
                                                <TableCell>{getStatusBadge(r)}</TableCell>
                                                <TableCell className="text-right">
                                                    <div className="flex items-center justify-end gap-1">
                                                        {r.deleted_at ? (
                                                            canEdit && (
                                                                <Button
                                                                    type="button"
                                                                    size="sm"
                                                                    variant="outline"
                                                                    onClick={() => handleRestore(r)}
                                                                    className="h-7 gap-1 px-2 text-xs"
                                                                >
                                                                    <RotateCcw className="h-3.5 w-3.5" /> Restore
                                                                </Button>
                                                            )
                                                        ) : (
                                                            <>
                                                                <Button
                                                                    asChild
                                                                    size="sm"
                                                                    variant="ghost"
                                                                    className="h-8 px-2 text-xs text-amber-800 hover:bg-amber-50 dark:text-amber-300"
                                                                    title="Generate E-Invoice Certificate Request Form"
                                                                >
                                                                    <Link href={`${route('einvoice.certificate-request')}?establishment_id=${r.id}`}>
                                                                        <FileCheck2 className="h-3.5 w-3.5 mr-1" />
                                                                        Form
                                                                    </Link>
                                                                </Button>
                                                                {canEdit && (
                                                                    <Button
                                                                        type="button"
                                                                        size="sm"
                                                                        variant="ghost"
                                                                        onClick={() => openEditModal(r)}
                                                                        className="h-8 w-8 p-0 text-muted-foreground hover:text-primary"
                                                                        title="Edit Establishment"
                                                                    >
                                                                        <Edit className="h-4 w-4" />
                                                                    </Button>
                                                                )}
                                                                {canDelete && (
                                                                    <Button
                                                                        type="button"
                                                                        size="sm"
                                                                        variant="ghost"
                                                                        onClick={() => setDeleteTarget(r)}
                                                                        className="h-8 w-8 p-0 text-muted-foreground hover:text-destructive"
                                                                        title="Delete Establishment"
                                                                    >
                                                                        <Trash2 className="h-4 w-4" />
                                                                    </Button>
                                                                )}
                                                            </>
                                                        )}
                                                    </div>
                                                </TableCell>
                                            </TableRow>
                                        );
                                    })
                                )}
                            </TableBody>
                        </Table>
                    </div>
                </Card>
            </div>

            {/* Create / Edit Establishment Modal */}
            <Dialog open={formOpen} onOpenChange={setFormOpen}>
                <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
                    <DialogHeader>
                        <DialogTitle>
                            {editingItem
                                ? `Edit Establishment – ${editingItem.branch_name || editingItem.establishment_no}`
                                : 'Add New E-Invoice Establishment'}
                        </DialogTitle>
                        <DialogDescription className="text-xs">
                            Enter official MOR establishment details. Changes are saved to the internal ICT portal only.
                        </DialogDescription>
                    </DialogHeader>

                    <form onSubmit={handleSave} className="space-y-4">
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                            <div className="space-y-1">
                                <Label className="text-xs font-semibold">Establishment No *</Label>
                                <Input
                                    value={formData.establishment_no}
                                    onChange={(e) => setFormData((p) => ({ ...p, establishment_no: e.target.value }))}
                                    placeholder="8 to 12 digits (e.g. 26496770003)"
                                />
                                {formErrors.establishment_no && (
                                    <p className="text-xs text-destructive">{formErrors.establishment_no}</p>
                                )}
                            </div>

                            <div className="space-y-1">
                                <Label className="text-xs font-semibold">Branch Name</Label>
                                <Input
                                    value={formData.branch_name}
                                    onChange={(e) => setFormData((p) => ({ ...p, branch_name: e.target.value }))}
                                    placeholder="e.g. Lancha, Megenaga, Sarbet"
                                />
                                {formErrors.branch_name && (
                                    <p className="text-xs text-destructive">{formErrors.branch_name}</p>
                                )}
                            </div>

                            <div className="space-y-1">
                                <Label className="text-xs font-semibold">Source Number (System ID)</Label>
                                <Input
                                    value={formData.source_no}
                                    onChange={(e) =>
                                        setFormData((p) => ({ ...p, source_no: e.target.value.toUpperCase() }))
                                    }
                                    placeholder="10 hex chars (e.g. 00BF4737A3)"
                                    className="font-mono"
                                />
                                {formErrors.source_no && (
                                    <p className="text-xs text-destructive">{formErrors.source_no}</p>
                                )}
                            </div>

                            <div className="space-y-1">
                                <Label className="text-xs font-semibold">Sub-city / City *</Label>
                                <Input
                                    value={formData.city}
                                    onChange={(e) => setFormData((p) => ({ ...p, city: e.target.value }))}
                                    placeholder="e.g. Kirkos, Bole, Yeka"
                                />
                                {formErrors.city && <p className="text-xs text-destructive">{formErrors.city}</p>}
                            </div>

                            <div className="space-y-1">
                                <Label className="text-xs font-semibold">Woreda *</Label>
                                <Input
                                    value={formData.woreda}
                                    onChange={(e) => setFormData((p) => ({ ...p, woreda: e.target.value }))}
                                    placeholder="e.g. 4"
                                />
                                {formErrors.woreda && <p className="text-xs text-destructive">{formErrors.woreda}</p>}
                            </div>

                            <div className="space-y-1">
                                <Label className="text-xs font-semibold">House No</Label>
                                <Input
                                    value={formData.house_no}
                                    onChange={(e) => setFormData((p) => ({ ...p, house_no: e.target.value }))}
                                    placeholder="e.g. NEW or 180/G-13"
                                />
                                {formErrors.house_no && (
                                    <p className="text-xs text-destructive">{formErrors.house_no}</p>
                                )}
                            </div>

                            <div className="space-y-1">
                                <Label className="text-xs font-semibold">Phone (251...)</Label>
                                <Input
                                    value={formData.phone}
                                    onChange={(e) => setFormData((p) => ({ ...p, phone: e.target.value }))}
                                    placeholder="251992081863"
                                    className="font-mono"
                                />
                                {formErrors.phone && <p className="text-xs text-destructive">{formErrors.phone}</p>}
                            </div>

                            <div className="space-y-1">
                                <Label className="text-xs font-semibold">Email</Label>
                                <Input
                                    type="email"
                                    value={formData.email}
                                    onChange={(e) => setFormData((p) => ({ ...p, email: e.target.value }))}
                                    placeholder="einvoice@kaldisbunna.et"
                                />
                                {formErrors.email && <p className="text-xs text-destructive">{formErrors.email}</p>}
                            </div>

                            <div className="space-y-1 sm:col-span-2">
                                <Label className="text-xs font-semibold">Registered Organization Name *</Label>
                                <Input
                                    value={formData.registered_name}
                                    onChange={(e) => setFormData((p) => ({ ...p, registered_name: e.target.value }))}
                                />
                                {formErrors.registered_name && (
                                    <p className="text-xs text-destructive">{formErrors.registered_name}</p>
                                )}
                            </div>

                            <div className="space-y-1">
                                <Label className="text-xs font-semibold">Start Date</Label>
                                <Input
                                    type="date"
                                    value={formData.start_date}
                                    onChange={(e) => setFormData((p) => ({ ...p, start_date: e.target.value }))}
                                />
                                {formErrors.start_date && (
                                    <p className="text-xs text-destructive">{formErrors.start_date}</p>
                                )}
                            </div>

                            <div className="space-y-1">
                                <Label className="text-xs font-semibold">End Date</Label>
                                <Input
                                    type="date"
                                    value={formData.end_date}
                                    onChange={(e) => setFormData((p) => ({ ...p, end_date: e.target.value }))}
                                />
                                {formErrors.end_date && (
                                    <p className="text-xs text-destructive">{formErrors.end_date}</p>
                                )}
                            </div>

                            <div className="space-y-1 sm:col-span-2">
                                <Label className="text-xs font-semibold">Notes</Label>
                                <Textarea
                                    rows={2}
                                    value={formData.note}
                                    onChange={(e) => setFormData((p) => ({ ...p, note: e.target.value }))}
                                    placeholder="Optional notes..."
                                />
                                {formErrors.note && <p className="text-xs text-destructive">{formErrors.note}</p>}
                            </div>
                        </div>

                        <DialogFooter>
                            <Button type="button" variant="outline" onClick={() => setFormOpen(false)}>
                                Cancel
                            </Button>
                            <Button type="submit" disabled={saving} className="bg-amber-900 text-white hover:bg-amber-800">
                                {saving ? 'Saving...' : 'Save Establishment'}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* Per-Establishment 4-File Upload Modal */}
            <Dialog open={filesModalEst !== null} onOpenChange={(open) => !open && setFilesModalEstId(null)}>
                <DialogContent className="sm:max-w-4xl">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2">
                            <FolderOpen className="h-5 w-5 text-amber-700" />
                            <span>
                                4 File Uploads – {filesModalEst?.branch_name || filesModalEst?.establishment_no}
                            </span>
                        </DialogTitle>
                        <DialogDescription className="text-xs">
                            Upload up to 4 files (Request Form, CSR, Certificate, Supporting Document) for Establishment{' '}
                            <span className="font-mono font-semibold">{filesModalEst?.establishment_no}</span>
                            {filesModalEst?.source_no ? ` · System ID: ${filesModalEst.source_no}` : ''}.
                        </DialogDescription>
                    </DialogHeader>

                    {filesModalEst && (
                        <FourFileUploadGrid
                            establishmentId={filesModalEst.id}
                            files={filesModalEst.files || []}
                            fileSlots={fileSlots}
                            canUpload={canUploadFiles}
                            canDelete={canDelete || canEdit}
                        />
                    )}

                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={() => setFilesModalEstId(null)}>
                            Close
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Delete Confirmation Dialog */}
            <Dialog open={deleteTarget !== null} onOpenChange={(open) => !open && setDeleteTarget(null)}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>
                            Delete {deleteTarget?.branch_name || deleteTarget?.establishment_no}?
                        </DialogTitle>
                        <DialogDescription className="text-xs">
                            This will hide the record from active establishments and move it to the <strong>Deleted</strong> tab, where you can restore it anytime. It does not affect the MOR portal.
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={() => setDeleteTarget(null)}>
                            Cancel
                        </Button>
                        <Button type="button" variant="destructive" onClick={handleDelete}>
                            Delete
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </AppLayout>
    );
}
