<?php

namespace App\Http\Controllers\Hr;

use App\Http\Controllers\Controller;
use App\Models\Branch;
use App\Models\HrInternshipRequest;
use App\Models\HrQualification;
use App\Models\HrRecruitment;
use App\Models\HrSetting;
use App\Services\HrService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class HrRecruitmentController extends Controller
{
    public function index(Request $request): Response
    {
        $search = $request->query('search', '');
        $branch = $request->query('branch', 'all');

        $query = HrRecruitment::query();

        if (!empty($search)) {
            $query->where(function ($q) use ($search) {
                $q->where('request_id', 'like', "%{$search}%")
                    ->orWhere('name', 'like', "%{$search}%")
                    ->orWhere('requested_job', 'like', "%{$search}%")
                    ->orWhere('assigned_job', 'like', "%{$search}%");
            });
        }

        if ($branch !== 'all' && !empty($branch)) {
            $query->where('branch', $branch);
        }

        $recruitments = $query->orderByDesc('id')->paginate(15)->withQueryString();

        $branches = Branch::where('is_active', true)
            ->orderBy('branch_name')
            ->pluck('branch_name')
            ->filter()
            ->values()
            ->toArray();

        if (empty($branches)) {
            $branches = HrSetting::where('type', 'branch')->pluck('value')->filter()->values()->toArray();
        }
        $jobs = HrSetting::where('type', 'job')->pluck('value')->toArray();

        // Qualified candidates that can be recruited (exclude already recorded in recruitments)
        $usedQualificationIds = HrRecruitment::whereNotNull('qualification_ref_id')
            ->pluck('qualification_ref_id')
            ->filter()
            ->values();

        $qualifications = HrQualification::select('request_id', 'name', 'gender', 'branch', 'job')
            ->whereNotIn('request_id', $usedQualificationIds)
            ->whereNotIn('reference_status', ['Rejected', 'Completed'])
            ->orderByDesc('id')
            ->take(50)
            ->get();

        return Inertia::render('hr/recruitments/index', [
            'recruitments' => $recruitments,
            'branches' => $branches,
            'jobs' => $jobs,
            'qualifications' => $qualifications,
            'filters' => [
                'search' => $search,
                'branch' => $branch,
            ],
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'name' => 'required|string|max:150',
            'gender' => 'required|string|in:አቶ,ወ/ሪት,ወ/ሮ,Mr.,Ms.,Mrs.',
            'branch' => 'required|string|max:100',
            'requested_job' => 'required|string|max:100',
            'assigned_job' => 'required|string|max:100',
            'start_date' => 'required|date',
            'destination' => 'nullable|string|max:150',
            'qualification_ref_id' => 'nullable|string|max:50',
        ]);

        $requestId = HrService::generateId('RF', HrRecruitment::class, 'request_id');

        $record = HrRecruitment::create(array_merge($validated, [
            'request_id' => $requestId,
        ]));

        // If linked to a qualification record, mark qualification & its internship completed
        if (!empty($validated['qualification_ref_id'])) {
            $qual = HrQualification::where('request_id', $validated['qualification_ref_id'])->first();
            if ($qual) {
                $qual->update(['reference_status' => 'Completed']);
                if (!empty($qual->internship_ref_id)) {
                    HrInternshipRequest::where('request_id', $qual->internship_ref_id)
                        ->update(['reference_status' => 'Completed']);
                }
            }
        }

        // Dispatch Telegram alert
        HrService::notifyBranch($record->branch, "📢 💼 Recruitment Placement Confirmed ({$requestId})", [
            'Record ID' => $requestId,
            'Candidate' => "{$record->gender} {$record->name}",
            'Branch' => $record->branch,
            'Assigned Position' => $record->assigned_job,
            'Start Date' => (string) $record->start_date,
        ]);

        return back()->with('success', "Recruitment notification {$requestId} created successfully.");
    }

    public function update(Request $request, $id): RedirectResponse
    {
        $validated = $request->validate([
            'name' => 'required|string|max:150',
            'gender' => 'required|string|in:አቶ,ወ/ሪት,ወ/ሮ,Mr.,Ms.,Mrs.',
            'branch' => 'required|string|max:100',
            'requested_job' => 'required|string|max:100',
            'assigned_job' => 'required|string|max:100',
            'start_date' => 'required|date',
            'destination' => 'nullable|string|max:150',
            'username' => 'nullable|string|max:100',
            'password' => 'nullable|string|max:255',
        ]);

        $record = HrRecruitment::findOrFail($id);
        $record->update($validated);

        // Send credentials & placement update to Assigned Branch via Telegram
        HrService::notifyBranch($record->branch, "📢 🔐 Staff Account & Placement ({$record->request_id})", [
            'Record ID' => $record->request_id,
            'Staff Name' => "{$record->gender} {$record->name}",
            'Branch' => $record->branch,
            'Assigned Position' => $record->assigned_job,
            'User Name' => $record->username ?: '-',
            'Password' => $record->password ?: '-',
            '📌 Remark' => "You can change your password if you wish.\nከፈለጋችሁ ፓስዎርድ መቀየር ትችላላችሁ",
        ]);

        return back()->with('success', "Recruitment record {$record->request_id} updated and sent to {$record->branch}.");
    }

    public function reject(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'qualification_ref_id' => 'required|string|max:50',
            'rejection_reason' => 'required|string|max:500',
        ]);

        $qualification = HrQualification::where('request_id', $validated['qualification_ref_id'])->firstOrFail();
        $qualification->update([
            'reference_status' => 'Rejected',
            'rejection_reason' => $validated['rejection_reason'],
        ]);

        if (!empty($qualification->internship_ref_id)) {
            HrInternshipRequest::where('request_id', $qualification->internship_ref_id)
                ->update([
                    'reference_status' => 'Rejected',
                    'rejection_reason' => $validated['rejection_reason'],
                ]);
        }

        HrService::notifyBranch($qualification->branch, "❌ Qualification Rejected ({$qualification->request_id})", [
            'Record ID' => $qualification->request_id,
            'Candidate' => "{$qualification->gender} {$qualification->name}",
            'Reason' => $validated['rejection_reason'],
        ]);

        return back()->with('success', "Qualification record {$qualification->request_id} rejected.");
    }

    public function letter($id): JsonResponse
    {
        $record = HrRecruitment::findOrFail($id);
        return response()->json(HrService::getRecruitmentLetterData($record));
    }

    public function destroy($id): RedirectResponse
    {
        $record = HrRecruitment::findOrFail($id);
        $record->delete();
        return back()->with('success', "Recruitment record deleted successfully.");
    }
}
