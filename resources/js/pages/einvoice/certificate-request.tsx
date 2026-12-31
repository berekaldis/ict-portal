import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { usePermission } from '@/hooks/user-permissions';
import AppLayout from '@/layouts/app-layout';
import { Head, Link, router } from '@inertiajs/react';
import { ArrowLeft, Download, FileCheck2, Plus, Printer, Save, Trash2 } from 'lucide-react';
import React, { useState } from 'react';
import { toast } from 'sonner';

interface EstablishmentOption {
    id: number;
    establishment_no: string;
    branch_name: string;
    source_no: string;
    city: string;
    woreda: string;
    phone: string;
    email: string;
    registered_name: string;
}

interface SystemRow {
    branchName: string;
    systemId: string;
}

interface CertificateDefaults {
    full_name: string;
    address: string;
    telephone: string;
    email: string;
    organization_name: string;
    tin: string;
}

interface Props {
    establishments: EstablishmentOption[];
    selectedEstablishmentId: number | null;
    certificateDefaults: CertificateDefaults;
}

function escapeHtml(text: string): string {
    return text
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function formatBranchDisplayName(est: EstablishmentOption): string {
    const label = est.branch_name?.trim() || est.establishment_no;
    return label.toUpperCase().startsWith('KALDIS') ? label : `KALDIS COFFEE ${label}`;
}

export default function EInvoiceCertificateRequest({
    establishments = [],
    selectedEstablishmentId = null,
    certificateDefaults,
}: Props) {
    const { can } = usePermission();
    const canSaveDefaults = can('einvoice.create') || can('einvoice.edit');

    const [fullName, setFullName] = useState(certificateDefaults.full_name || 'Tihitena Ayele');
    const [address, setAddress] = useState(certificateDefaults.address || 'Addis Ababa');
    const [telephone, setTelephone] = useState(certificateDefaults.telephone || '0911177440');
    const [email, setEmail] = useState(certificateDefaults.email || 'Tihitena@kaldisbunna.et');
    const [organizationName, setOrganizationName] = useState(
        certificateDefaults.organization_name || 'KALDIS COFFEE PRIVATE LIMITED COMPANY'
    );
    const [tin, setTin] = useState(certificateDefaults.tin || '0004346744');
    const [savingDefaults, setSavingDefaults] = useState(false);

    const [rows, setRows] = useState<SystemRow[]>(() => {
        if (selectedEstablishmentId) {
            const found = establishments.find((e) => e.id === selectedEstablishmentId);
            if (found) {
                return [
                    {
                        branchName: formatBranchDisplayName(found),
                        systemId: found.source_no || '',
                    },
                ];
            }
        }
        return [
            {
                branchName: 'KALDIS COFFEE Lancha',
                systemId: '00BF4737A3',
            },
        ];
    });

    const [pickerEstId, setPickerEstId] = useState<string>(
        selectedEstablishmentId ? String(selectedEstablishmentId) : ''
    );

    const handleAddEstablishmentRow = () => {
        const found = establishments.find((e) => String(e.id) === pickerEstId);
        if (!found) {
            toast.error('Select a branch / establishment first.');
            return;
        }
        const nextRow: SystemRow = {
            branchName: formatBranchDisplayName(found),
            systemId: found.source_no || '',
        };
        setRows((prev) => {
            if (
                prev.length === 1 &&
                prev[0].branchName === 'KALDIS COFFEE Lancha' &&
                prev[0].systemId === '00BF4737A3' &&
                !selectedEstablishmentId
            ) {
                return [nextRow];
            }
            return [...prev, nextRow];
        });
    };

    const handleReplaceFirstFromPicker = (idStr: string) => {
        setPickerEstId(idStr);
        const found = establishments.find((e) => String(e.id) === idStr);
        if (!found) return;

        setRows((prev) => {
            if (prev.length <= 1) {
                return [
                    {
                        branchName: formatBranchDisplayName(found),
                        systemId: found.source_no || '',
                    },
                ];
            }
            return prev;
        });
    };

    const updateRow = (index: number, field: keyof SystemRow, value: string) => {
        setRows((prev) =>
            prev.map((row, idx) =>
                idx === index
                    ? { ...row, [field]: field === 'systemId' ? value.toUpperCase() : value }
                    : row
            )
        );
    };

    const removeRow = (index: number) => {
        if (rows.length <= 1) {
            toast.error('At least one System ID row is required.');
            return;
        }
        setRows((prev) => prev.filter((_, idx) => idx !== index));
    };

    const handleSaveDefaults = () => {
        setSavingDefaults(true);
        router.post(
            route('einvoice.certificate-request.defaults'),
            {
                full_name: fullName,
                address,
                telephone,
                email,
                organization_name: organizationName,
                tin,
            },
            {
                preserveScroll: true,
                onSuccess: () => toast.success('Contact & Organization defaults saved.'),
                onError: () => toast.error('Please fill all required fields cleanly.'),
                onFinish: () => setSavingDefaults(false),
            }
        );
    };

    const handleDownloadWord = () => {
        const rowsHtml = rows
            .map(
                (r, idx) => `
            <tr>
                <td style="border:1px solid #333; padding:8px 10px; text-align:center; width:55px;">${idx + 1}</td>
                <td style="border:1px solid #333; padding:8px 12px; text-align:center; font-weight:bold;">${escapeHtml(
                    r.branchName
                )}</td>
                <td style="border:1px solid #333; padding:8px 12px; text-align:center; font-weight:bold; color:#c00000;">${escapeHtml(
                    r.systemId
                )}</td>
            </tr>`
            )
            .join('');

        const docHtml = `<!DOCTYPE html>
<html xmlns:o="urn:schemas-microsoft-com:office:office"
      xmlns:w="urn:schemas-microsoft-com:office:word"
      xmlns="http://www.w3.org/TR/REC-html40">
<head>
<meta charset="utf-8" />
<title>E-Invoice Digital Certificate Request Form</title>
<style>
  body { font-family: "Calibri", "Segoe UI", Arial, sans-serif; color: #000000; margin: 36pt 48pt; font-size: 11.5pt; }
  h1 { text-align: center; font-size: 14pt; font-weight: bold; text-decoration: underline; margin-bottom: 22pt; }
  h2 { font-size: 12pt; font-weight: bold; margin: 18pt 0 8pt 14pt; }
  table { border-collapse: collapse; width: 100%; margin-bottom: 14pt; }
  .label-cell { border: 1px solid #333; padding: 7pt 10pt; text-align: right; font-weight: bold; width: 36%; }
  .val-cell { border: 1px solid #333; padding: 7pt 10pt; text-align: left; }
  .req { color: #c00000; font-weight: bold; }
  .sys-head { background-color: #8ea9db; font-weight: bold; text-align: center; border: 1px solid #333; padding: 7pt 10pt; }
  .note-wrap { margin-top: 16pt; font-size: 10.5pt; line-height: 1.45; }
  ul { margin: 4pt 0 0 18pt; padding-left: 12pt; }
</style>
</head>
<body>
  <h1>E-Invoice Digital Certificate Request Form</h1>

  <h2>1. Contact Person Information</h2>
  <table>
    <tr>
      <td class="label-cell"><span class="req">**</span> Full Name:</td>
      <td class="val-cell"><strong>${escapeHtml(fullName)}</strong></td>
    </tr>
    <tr>
      <td class="label-cell"><span class="req">**</span> Address:</td>
      <td class="val-cell">${escapeHtml(address)}</td>
    </tr>
    <tr>
      <td class="label-cell"><span class="req">**</span> Telephone No.:</td>
      <td class="val-cell">${escapeHtml(telephone)}</td>
    </tr>
    <tr>
      <td class="label-cell"><span class="req">**</span> e-mail address:</td>
      <td class="val-cell" style="font-family: Consolas, monospace;">${escapeHtml(email)}</td>
    </tr>
  </table>

  <h2>2. Tax Payer / Organization Information</h2>
  <table>
    <tr>
      <td class="label-cell"><span class="req">**</span> Organization Name:</td>
      <td class="val-cell"><strong>${escapeHtml(organizationName)}</strong></td>
    </tr>
    <tr>
      <td class="label-cell"><span class="req">**</span> TIN:</td>
      <td class="val-cell">${escapeHtml(tin)}</td>
    </tr>
  </table>

  <h2>3. Invoice System Information</h2>
  <table>
    <tr>
      <th class="sys-head" style="width:55px;">No.</th>
      <th class="sys-head">Organization/Business/Branch Name</th>
      <th class="sys-head" style="width:32%;">System ID:</th>
    </tr>
    ${rowsHtml}
  </table>

  <div class="note-wrap">
    <div>Note:</div>
    <ul>
      <li>Fields marked with <span class="req">**</span> are required.</li>
      <li>At least ONE (01) System ID is required in section 3 (Invoice System Information). If you have more System IDs, please add more rows in the table.</li>
      <li>This form with the Certificate Signing Request (CSR) file shall be sent to <a href="mailto:ica@insa.gov.et" style="color:#c00000; text-decoration:underline;">ica@insa.gov.et</a> as attachment.</li>
    </ul>
  </div>
</body>
</html>`;

        const blob = new Blob(['\ufeff', docHtml], { type: 'application/msword' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        const safeBranch = (rows[0]?.branchName || 'KALDIS_COFFEE').replace(/[^a-zA-Z0-9_-]+/g, '_');
        link.href = url;
        link.download = `E-Invoice_Certificate_Request_${safeBranch}.doc`;
        document.body.appendChild(link);
        link.click();
        link.remove();
        URL.revokeObjectURL(url);
    };

    return (
        <AppLayout
            breadcrumbs={[
                { title: 'E-Invoice', href: '/e-invoice' },
                { title: 'Certificate Request Form' },
            ]}
        >
            <Head title="E-Invoice Digital Certificate Request Form" />
            <style>{`
                @page {
                    size: A4 portrait;
                    margin: 14mm 16mm;
                }
                @media print {
                    body {
                        background: #ffffff !important;
                    }
                    [data-slot="sidebar"],
                    [data-slot="sidebar-gap"],
                    [data-slot="sidebar-container"],
                    header {
                        display: none !important;
                    }
                    [data-slot="sidebar-inset"],
                    [data-slot="sidebar-wrapper"] {
                        margin: 0 !important;
                        padding: 0 !important;
                        min-height: 0 !important;
                        display: block !important;
                        background: #ffffff !important;
                    }
                    main {
                        padding: 0 !important;
                        overflow: visible !important;
                    }
                }
            `}</style>

            <div className="mx-auto max-w-5xl space-y-6 pb-12 print:max-w-none print:space-y-0 print:pb-0">
                {/* Editor & Toolbar (hidden when printing) */}
                <div className="space-y-4 print:hidden">
                    <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                        <div className="flex items-center gap-3">
                            <Button asChild variant="outline" size="icon" className="h-9 w-9">
                                <Link href={route('einvoice.index')}>
                                    <ArrowLeft className="h-4 w-4" />
                                </Link>
                            </Button>
                            <div>
                                <h1 className="flex items-center gap-2 text-lg font-bold text-foreground">
                                    <FileCheck2 className="h-5 w-5 text-amber-700" />
                                    E-Invoice Digital Certificate Request Form Generator
                                </h1>
                                <p className="text-xs text-muted-foreground">
                                    Auto-fill branch System IDs from E-Invoice establishments and print to PDF or download Word (.doc) for INSA submission.
                                </p>
                            </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                            {canSaveDefaults && (
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={handleSaveDefaults}
                                    disabled={savingDefaults}
                                    className="gap-1.5"
                                >
                                    <Save className="h-4 w-4" />
                                    {savingDefaults ? 'Saving...' : 'Save Defaults'}
                                </Button>
                            )}
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={handleDownloadWord}
                                className="gap-1.5"
                            >
                                <Download className="h-4 w-4" />
                                Download Word (.doc)
                            </Button>
                            <Button
                                type="button"
                                size="sm"
                                onClick={() => window.print()}
                                className="gap-1.5 bg-amber-900 text-white hover:bg-amber-800"
                            >
                                <Printer className="h-4 w-4" />
                                Print / Save PDF
                            </Button>
                        </div>
                    </div>

                    <Card className="border shadow-xs">
                        <CardHeader className="pb-3">
                            <CardTitle className="text-sm font-semibold">Edit Form Fields</CardTitle>
                            <CardDescription className="text-xs">
                                Changes update the printable document preview below in real time.
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-5">
                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                                <div className="space-y-1">
                                    <Label className="text-xs">Full Name *</Label>
                                    <Input value={fullName} onChange={(e) => setFullName(e.target.value)} className="h-9 text-xs" />
                                </div>
                                <div className="space-y-1">
                                    <Label className="text-xs">Address *</Label>
                                    <Input value={address} onChange={(e) => setAddress(e.target.value)} className="h-9 text-xs" />
                                </div>
                                <div className="space-y-1">
                                    <Label className="text-xs">Telephone No. *</Label>
                                    <Input value={telephone} onChange={(e) => setTelephone(e.target.value)} className="h-9 text-xs" />
                                </div>
                                <div className="space-y-1">
                                    <Label className="text-xs">e-mail address *</Label>
                                    <Input value={email} onChange={(e) => setEmail(e.target.value)} className="h-9 text-xs font-mono" />
                                </div>
                                <div className="space-y-1">
                                    <Label className="text-xs">Organization Name *</Label>
                                    <Input
                                        value={organizationName}
                                        onChange={(e) => setOrganizationName(e.target.value)}
                                        className="h-9 text-xs"
                                    />
                                </div>
                                <div className="space-y-1">
                                    <Label className="text-xs">TIN *</Label>
                                    <Input value={tin} onChange={(e) => setTin(e.target.value)} className="h-9 text-xs font-mono" />
                                </div>
                            </div>

                            <div className="space-y-3 border-t pt-4">
                                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                                    <Label className="text-xs font-semibold">
                                        Section 3: Invoice System Information Rows
                                    </Label>
                                    <div className="flex flex-wrap items-center gap-2">
                                        <div className="w-64">
                                            <Select value={pickerEstId} onValueChange={handleReplaceFirstFromPicker}>
                                                <SelectTrigger className="h-8 text-xs">
                                                    <SelectValue placeholder="Pick Branch from E-Invoice..." />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    {establishments.map((est) => (
                                                        <SelectItem key={est.id} value={String(est.id)}>
                                                            {est.branch_name || est.establishment_no}
                                                            {est.source_no ? ` (${est.source_no})` : ''}
                                                        </SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                        </div>
                                        <Button
                                            type="button"
                                            size="sm"
                                            variant="outline"
                                            onClick={handleAddEstablishmentRow}
                                            className="h-8 gap-1 text-xs"
                                        >
                                            <Plus className="h-3.5 w-3.5" /> Add Selected Branch
                                        </Button>
                                        <Button
                                            type="button"
                                            size="sm"
                                            variant="secondary"
                                            onClick={() => setRows((p) => [...p, { branchName: 'KALDIS COFFEE ', systemId: '' }])}
                                            className="h-8 gap-1 text-xs"
                                        >
                                            <Plus className="h-3.5 w-3.5" /> Blank Row
                                        </Button>
                                    </div>
                                </div>

                                <div className="space-y-2">
                                    {rows.map((row, idx) => (
                                        <div key={idx} className="flex flex-col gap-2 sm:flex-row sm:items-center">
                                            <span className="w-8 text-center font-mono text-xs font-semibold text-muted-foreground">
                                                #{idx + 1}
                                            </span>
                                            <Input
                                                value={row.branchName}
                                                onChange={(e) => updateRow(idx, 'branchName', e.target.value)}
                                                placeholder="Organization/Business/Branch Name"
                                                className="h-8 flex-1 text-xs"
                                            />
                                            <Input
                                                value={row.systemId}
                                                onChange={(e) => updateRow(idx, 'systemId', e.target.value)}
                                                placeholder="System ID (e.g. 00BF4737A3)"
                                                className="h-8 font-mono text-xs sm:w-52"
                                            />
                                            <Button
                                                type="button"
                                                size="icon"
                                                variant="ghost"
                                                onClick={() => removeRow(idx)}
                                                className="h-8 w-8 text-destructive hover:bg-destructive/10"
                                            >
                                                <Trash2 className="h-4 w-4" />
                                            </Button>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                </div>

                {/* Printable Official Form Preview */}
                <div className="mx-auto bg-white p-8 text-black shadow-md ring-1 ring-border print:m-0 print:p-2 print:shadow-none print:ring-0 sm:p-14">
                    <div className="mx-auto max-w-[680px] font-sans text-[14.5px] leading-snug text-black">
                        <h2 className="mb-8 text-center text-[19px] font-bold underline underline-offset-4">
                            E-Invoice Digital Certificate Request Form
                        </h2>

                        {/* Section 1 */}
                        <div className="mb-7">
                            <h3 className="mb-2.5 pl-4 text-[15.5px] font-bold">
                                1. Contact Person Information
                            </h3>
                            <table className="w-full border-collapse border border-neutral-600 text-[14.5px]">
                                <tbody>
                                    <tr>
                                        <td className="w-[36%] border border-neutral-600 px-3 py-2 text-right font-bold">
                                            <span className="text-red-600">**</span> Full Name:
                                        </td>
                                        <td className="border border-neutral-600 px-3 py-2 font-bold">
                                            {fullName}
                                        </td>
                                    </tr>
                                    <tr>
                                        <td className="border border-neutral-600 px-3 py-2 text-right font-bold">
                                            <span className="text-red-600">**</span> Address:
                                        </td>
                                        <td className="border border-neutral-600 px-3 py-2">
                                            {address}
                                        </td>
                                    </tr>
                                    <tr>
                                        <td className="border border-neutral-600 px-3 py-2 text-right font-bold">
                                            <span className="text-red-600">**</span> Telephone No.:
                                        </td>
                                        <td className="border border-neutral-600 px-3 py-2">
                                            {telephone}
                                        </td>
                                    </tr>
                                    <tr>
                                        <td className="border border-neutral-600 px-3 py-2 text-right font-bold">
                                            <span className="text-red-600">**</span> e-mail address:
                                        </td>
                                        <td className="border border-neutral-600 px-3 py-2 font-mono text-[14px]">
                                            {email}
                                        </td>
                                    </tr>
                                </tbody>
                            </table>
                        </div>

                        {/* Section 2 */}
                        <div className="mb-8">
                            <h3 className="mb-2.5 pl-4 text-[15.5px] font-bold">
                                2. Tax Payer / Organization Information
                            </h3>
                            <table className="w-full border-collapse border border-neutral-600 text-[14.5px]">
                                <tbody>
                                    <tr>
                                        <td className="w-[36%] border border-neutral-600 px-3 py-2 text-right font-bold">
                                            <span className="text-red-600">**</span> Organization Name:
                                        </td>
                                        <td className="border border-neutral-600 px-3 py-2 font-bold">
                                            {organizationName}
                                        </td>
                                    </tr>
                                    <tr>
                                        <td className="border border-neutral-600 px-3 py-2 text-right font-bold">
                                            <span className="text-red-600">**</span> TIN:
                                        </td>
                                        <td className="border border-neutral-600 px-3 py-2">
                                            {tin}
                                        </td>
                                    </tr>
                                </tbody>
                            </table>
                        </div>

                        {/* Section 3 */}
                        <div className="mb-7">
                            <h3 className="mb-2.5 pl-4 text-[15.5px] font-bold">
                                3. Invoice System Information
                            </h3>
                            <table className="w-full border-collapse border border-neutral-600 text-[14.5px]">
                                <thead>
                                    <tr style={{ backgroundColor: '#8ea9db' }}>
                                        <th className="w-[54px] border border-neutral-600 px-2 py-2 text-center font-bold text-black">
                                            No.
                                        </th>
                                        <th className="border border-neutral-600 px-3 py-2 text-center font-bold text-black">
                                            Organization/Business/Branch Name
                                        </th>
                                        <th className="w-[31%] border border-neutral-600 px-3 py-2 text-center font-bold text-black">
                                            System ID:
                                        </th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {rows.map((row, idx) => (
                                        <tr key={idx}>
                                            <td className="border border-neutral-600 px-2 py-2.5 text-center">
                                                {idx + 1}
                                            </td>
                                            <td className="border border-neutral-600 px-3 py-2.5 text-center font-bold">
                                                {row.branchName}
                                            </td>
                                            <td className="border border-neutral-600 px-3 py-2.5 text-center font-bold text-red-600">
                                                {row.systemId}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        {/* Note Section */}
                        <div className="text-[13.5px] leading-relaxed text-neutral-900">
                            <p className="mb-1">Note:</p>
                            <ul className="list-disc space-y-1 pl-9">
                                <li>
                                    Fields marked with <span className="font-semibold text-red-600">**</span> are required.
                                </li>
                                <li>
                                    At least ONE (01) System ID is required in section 3 (Invoice System Information). If you
                                    have more System IDs, please add more rows in the table.
                                </li>
                                <li>
                                    This form with the Certificate Signing Request (CSR) file shall be sent to{' '}
                                    <a
                                        href="mailto:ica@insa.gov.et"
                                        className="text-red-600 underline"
                                    >
                                        ica@insa.gov.et
                                    </a>{' '}
                                    as attachment.
                                </li>
                            </ul>
                        </div>
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}
