<?php

namespace App\Http\Controllers;

use App\Models\CaseSetting;
use App\Models\EInvoiceEstablishment;
use App\Models\EInvoiceFile;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class EInvoiceController extends Controller
{
    public const FILE_SLOTS = [
        1 => 'File 1: Certificate Request Letter / Form',
        2 => 'File 2: CSR File (.csr / .pem / .txt)',
        3 => 'File 3: Issued Digital Certificate / Key',
        4 => 'File 4: Supporting Document (License / TIN / MOR)',
    ];

    public function index(Request $request): Response
    {
        $establishments = EInvoiceEstablishment::withTrashed()
            ->with('files')
            ->orderBy('id')
            ->get();

        $generalFiles = EInvoiceFile::whereNull('establishment_id')
            ->orderBy('slot')
            ->get();

        return Inertia::render('einvoice/index', [
            'establishments' => $establishments,
            'generalFiles' => $generalFiles,
            'fileSlots' => self::FILE_SLOTS,
            'certificateDefaults' => $this->getCertificateDefaults(),
        ]);
    }

    public function certificateRequest(Request $request): Response
    {
        $establishments = EInvoiceEstablishment::query()
            ->orderBy('branch_name')
            ->orderBy('establishment_no')
            ->get([
                'id',
                'establishment_no',
                'branch_name',
                'source_no',
                'city',
                'woreda',
                'phone',
                'email',
                'registered_name',
            ]);

        $selectedId = $request->query('establishment_id');

        return Inertia::render('einvoice/certificate-request', [
            'establishments' => $establishments,
            'selectedEstablishmentId' => $selectedId ? (int) $selectedId : null,
            'certificateDefaults' => $this->getCertificateDefaults(),
        ]);
    }

    public function saveCertificateDefaults(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'full_name' => 'required|string|max:150',
            'address' => 'required|string|max:200',
            'telephone' => 'required|string|max:50',
            'email' => 'required|email|max:200',
            'organization_name' => 'required|string|max:255',
            'tin' => 'required|string|max:50',
        ]);

        CaseSetting::set('einvoice_contact_name', $validated['full_name']);
        CaseSetting::set('einvoice_contact_address', $validated['address']);
        CaseSetting::set('einvoice_contact_phone', $validated['telephone']);
        CaseSetting::set('einvoice_contact_email', $validated['email']);
        CaseSetting::set('einvoice_org_name', $validated['organization_name']);
        CaseSetting::set('einvoice_org_tin', $validated['tin']);

        return back()->with('success', 'Certificate Request Form defaults saved.');
    }

    public function store(Request $request): RedirectResponse
    {
        $data = $this->validateEstablishment($request);
        $user = Auth::user();
        $data['updated_by'] = $user?->name ?: ($user?->username ?: 'system');

        $establishment = EInvoiceEstablishment::create($data);

        $label = $establishment->branch_name ?: $establishment->establishment_no;

        return back()->with('success', "E-Invoice establishment \"{$label}\" created successfully.");
    }

    public function update(Request $request, int $id): RedirectResponse
    {
        $establishment = EInvoiceEstablishment::withTrashed()->findOrFail($id);
        if ($establishment->trashed()) {
            return back()->with('error', 'This establishment is deleted. Please restore it before editing.');
        }

        $data = $this->validateEstablishment($request, $id);
        $user = Auth::user();
        $data['updated_by'] = $user?->name ?: ($user?->username ?: 'system');

        $establishment->update($data);

        $label = $establishment->branch_name ?: $establishment->establishment_no;

        return back()->with('success', "E-Invoice establishment \"{$label}\" updated successfully.");
    }

    public function destroy(int $id): RedirectResponse
    {
        $establishment = EInvoiceEstablishment::findOrFail($id);
        $user = Auth::user();
        $establishment->updated_by = $user?->name ?: ($user?->username ?: 'system');
        $establishment->save();
        $establishment->delete();

        $label = $establishment->branch_name ?: $establishment->establishment_no;

        return back()->with('success', "E-Invoice establishment \"{$label}\" moved to Deleted.");
    }

    public function restore(int $id): RedirectResponse
    {
        $establishment = EInvoiceEstablishment::withTrashed()->findOrFail($id);
        if (!$establishment->trashed()) {
            return back()->with('info', 'This establishment is already active.');
        }

        if ($establishment->source_no !== '') {
            $conflict = EInvoiceEstablishment::where('source_no', $establishment->source_no)
                ->where('id', '!=', $establishment->id)
                ->first();
            if ($conflict) {
                $conflictLabel = $conflict->branch_name ?: $conflict->establishment_no;
                return back()->with('error', "Cannot restore: Source Number {$establishment->source_no} is currently assigned to {$conflictLabel}.");
            }
        }

        $user = Auth::user();
        $establishment->updated_by = $user?->name ?: ($user?->username ?: 'system');
        $establishment->restore();

        $label = $establishment->branch_name ?: $establishment->establishment_no;

        return back()->with('success', "E-Invoice establishment \"{$label}\" restored successfully.");
    }

    public function uploadFile(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'slot' => 'required|integer|min:1|max:4',
            'establishment_id' => 'nullable|integer|exists:einvoice_establishments,id',
            'slot_label' => 'nullable|string|max:150',
            'file' => 'required|file|max:20480', // 20 MB
        ]);

        $slot = (int) $validated['slot'];
        $establishmentId = !empty($validated['establishment_id']) ? (int) $validated['establishment_id'] : null;
        $uploadedFile = $request->file('file');

        $existing = EInvoiceFile::where('slot', $slot)
            ->when(
                $establishmentId !== null,
                fn ($q) => $q->where('establishment_id', $establishmentId),
                fn ($q) => $q->whereNull('establishment_id')
            )
            ->first();

        if ($existing && Storage::disk('local')->exists($existing->file_path)) {
            Storage::disk('local')->delete($existing->file_path);
        }

        $folder = $establishmentId ? "einvoice-files/est-{$establishmentId}" : 'einvoice-files/general';
        $storedPath = $uploadedFile->store($folder, 'local');

        $user = Auth::user();
        $uploader = $user?->name ?: ($user?->username ?: 'system');
        $label = trim((string) ($validated['slot_label'] ?? '')) ?: (self::FILE_SLOTS[$slot] ?? "File {$slot}");

        EInvoiceFile::updateOrCreate(
            [
                'establishment_id' => $establishmentId,
                'slot' => $slot,
            ],
            [
                'slot_label' => $label,
                'original_name' => $uploadedFile->getClientOriginalName(),
                'file_path' => $storedPath,
                'mime_type' => $uploadedFile->getClientMimeType(),
                'file_size' => $uploadedFile->getSize(),
                'uploaded_by' => $uploader,
            ]
        );

        return back()->with('success', "{$label} uploaded successfully ({$uploadedFile->getClientOriginalName()}).");
    }

    public function downloadFile(int $id): StreamedResponse
    {
        $file = EInvoiceFile::findOrFail($id);
        if (!Storage::disk('local')->exists($file->file_path)) {
            abort(404, 'File not found on server storage.');
        }

        return Storage::disk('local')->download($file->file_path, $file->original_name);
    }

    public function deleteFile(int $id): RedirectResponse
    {
        $file = EInvoiceFile::findOrFail($id);
        if (Storage::disk('local')->exists($file->file_path)) {
            Storage::disk('local')->delete($file->file_path);
        }
        $name = $file->original_name;
        $file->delete();

        return back()->with('success', "File \"{$name}\" removed.");
    }

    private function validateEstablishment(Request $request, ?int $ignoreId = null): array
    {
        $raw = [
            'establishment_no' => trim((string) $request->input('establishment_no', '')),
            'branch_name' => trim((string) $request->input('branch_name', '')),
            'source_no' => strtoupper(trim((string) $request->input('source_no', ''))),
            'city' => trim((string) $request->input('city', '')),
            'woreda' => trim((string) $request->input('woreda', '')),
            'house_no' => trim((string) $request->input('house_no', '')),
            'phone' => trim((string) $request->input('phone', '')),
            'email' => trim((string) $request->input('email', '')),
            'registered_name' => trim((string) $request->input('registered_name', '')),
            'start_date' => trim((string) $request->input('start_date', '')),
            'end_date' => trim((string) $request->input('end_date', '')),
            'note' => trim((string) $request->input('note', '')),
        ];

        $errors = [];

        if (!preg_match('/^\d{8,12}$/', $raw['establishment_no'])) {
            $errors['establishment_no'] = 'Establishment No must be 8 to 12 digits.';
        }

        if ($raw['city'] === '') {
            $errors['city'] = 'Sub-city / City is required.';
        }

        if ($raw['woreda'] === '') {
            $errors['woreda'] = 'Woreda is required.';
        }

        if ($raw['registered_name'] === '') {
            $errors['registered_name'] = 'Registered Name is required.';
        }

        if ($raw['source_no'] !== '' && !preg_match('/^[0-9A-F]{10}$/', $raw['source_no'])) {
            $errors['source_no'] = 'Source Number (System ID) must be 10 hex characters (0-9, A-F).';
        }

        if ($raw['phone'] !== '' && !preg_match('/^251\d{9}$/', $raw['phone'])) {
            $errors['phone'] = 'Phone must be 12 digits starting with 251 (e.g. 251992081863).';
        }

        if ($raw['email'] !== '' && !filter_var($raw['email'], FILTER_VALIDATE_EMAIL)) {
            $errors['email'] = 'Please enter a valid email address.';
        }

        if ($raw['start_date'] !== '' && !$this->isValidDate($raw['start_date'])) {
            $errors['start_date'] = 'Start Date must be a valid YYYY-MM-DD date.';
        }

        if ($raw['end_date'] !== '' && !$this->isValidDate($raw['end_date'])) {
            $errors['end_date'] = 'End Date must be a valid YYYY-MM-DD date.';
        }

        if (
            !isset($errors['start_date']) &&
            !isset($errors['end_date']) &&
            $raw['start_date'] !== '' &&
            $raw['end_date'] !== '' &&
            $raw['end_date'] < $raw['start_date']
        ) {
            $errors['end_date'] = 'End Date cannot be earlier than Start Date.';
        }

        if (!isset($errors['note']) && mb_strlen($raw['note']) > 1000) {
            $errors['note'] = 'Note cannot exceed 1000 characters.';
        }

        if (!isset($errors['establishment_no'])) {
            $dupEst = EInvoiceEstablishment::withTrashed()
                ->where('establishment_no', $raw['establishment_no'])
                ->when($ignoreId, fn ($q) => $q->where('id', '!=', $ignoreId))
                ->first();
            if ($dupEst) {
                $errors['establishment_no'] = $dupEst->trashed()
                    ? 'This Establishment No already exists in Deleted records; restore it from the Deleted tab.'
                    : 'This Establishment No is already registered.';
            }
        }

        if (!isset($errors['source_no']) && $raw['source_no'] !== '') {
            $dupSource = EInvoiceEstablishment::query()
                ->where('source_no', $raw['source_no'])
                ->when($ignoreId, fn ($q) => $q->where('id', '!=', $ignoreId))
                ->first();
            if ($dupSource) {
                $owner = $dupSource->branch_name ?: $dupSource->establishment_no;
                $errors['source_no'] = "This Source Number is already assigned to {$owner}.";
            }
        }

        if (!empty($errors)) {
            throw ValidationException::withMessages($errors);
        }

        return $raw;
    }

    private function isValidDate(string $date): bool
    {
        $dt = \DateTime::createFromFormat('Y-m-d', $date);
        return $dt && $dt->format('Y-m-d') === $date;
    }

    private function getCertificateDefaults(): array
    {
        return [
            'full_name' => CaseSetting::get('einvoice_contact_name') ?: 'Tihitena Ayele',
            'address' => CaseSetting::get('einvoice_contact_address') ?: 'Addis Ababa',
            'telephone' => CaseSetting::get('einvoice_contact_phone') ?: '0911177440',
            'email' => CaseSetting::get('einvoice_contact_email') ?: 'Tihitena@kaldisbunna.et',
            'organization_name' => CaseSetting::get('einvoice_org_name') ?: 'KALDIS COFFEE PRIVATE LIMITED COMPANY',
            'tin' => CaseSetting::get('einvoice_org_tin') ?: '0004346744',
        ];
    }
}
