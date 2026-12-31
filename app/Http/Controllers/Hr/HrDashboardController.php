<?php

namespace App\Http\Controllers\Hr;

use App\Http\Controllers\Controller;
use App\Models\Branch;
use App\Models\HrInternshipRequest;
use App\Models\HrQualification;
use App\Models\HrRecruitment;
use App\Models\HrSetting;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class HrDashboardController extends Controller
{
    public function index(Request $request): Response
    {
        $branchFilter = $request->query('branch', 'all');
        $jobFilter = $request->query('job', 'all');

        $internshipQuery = HrInternshipRequest::query();
        $qualificationQuery = HrQualification::query();
        $recruitmentQuery = HrRecruitment::query();

        if ($branchFilter !== 'all' && !empty($branchFilter)) {
            $internshipQuery->where(function ($q) use ($branchFilter) {
                $q->where('to_branch', $branchFilter)->orWhere('work_branch', $branchFilter);
            });
            $qualificationQuery->where('branch', $branchFilter);
            $recruitmentQuery->where('branch', $branchFilter);
        }

        if ($jobFilter !== 'all' && !empty($jobFilter)) {
            $internshipQuery->where('job', $jobFilter);
            $qualificationQuery->where('job', $jobFilter);
            $recruitmentQuery->where('assigned_job', $jobFilter);
        }

        $internshipCount = (clone $internshipQuery)
            ->where(function ($q) {
                $q->whereNull('reference_status')->orWhere('reference_status', '!=', 'Rejected');
            })
            ->count();
        $qualificationCount = (clone $qualificationQuery)
            ->where(function ($q) {
                $q->whereNull('reference_status')->orWhere('reference_status', '!=', 'Rejected');
            })
            ->count();
        $recruitmentCount = (clone $recruitmentQuery)->count();

        $internshipsRejected = (clone $internshipQuery)->where('reference_status', 'Rejected')->count();
        $qualificationsRejected = (clone $qualificationQuery)->where('reference_status', 'Rejected')->count();
        $totalActive = $internshipCount + $qualificationCount + $recruitmentCount;
        $totalRejected = $internshipsRejected + $qualificationsRejected;
        $totalCompleted = (clone $internshipQuery)->where('reference_status', 'Completed')->count()
            + (clone $qualificationQuery)->where('reference_status', 'Completed')->count()
            + $recruitmentCount;

        // Monthly Line Chart (Jan - Dec of current year): Internships, Qualifications, Recruitments, Rejected
        $months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        $year = now()->year;
        $monthlyLineChart = [];
        foreach ($months as $idx => $label) {
            $m = $idx + 1;
            $mInternships = (clone $internshipQuery)->whereYear('created_at', $year)->whereMonth('created_at', $m)
                ->where(function ($q) {
                    $q->whereNull('reference_status')->orWhere('reference_status', '!=', 'Rejected');
                })->count();
            $mQualifications = (clone $qualificationQuery)->whereYear('created_at', $year)->whereMonth('created_at', $m)
                ->where(function ($q) {
                    $q->whereNull('reference_status')->orWhere('reference_status', '!=', 'Rejected');
                })->count();
            $mRecruitments = (clone $recruitmentQuery)->whereYear('created_at', $year)->whereMonth('created_at', $m)->count();
            $mRejected = (clone $internshipQuery)->whereYear('created_at', $year)->whereMonth('created_at', $m)
                    ->where('reference_status', 'Rejected')->count()
                + (clone $qualificationQuery)->whereYear('created_at', $year)->whereMonth('created_at', $m)
                    ->where('reference_status', 'Rejected')->count();

            $monthlyLineChart[] = [
                'month' => $label,
                'internships' => $mInternships,
                'qualifications' => $mQualifications,
                'recruitments' => $mRecruitments,
                'rejected' => $mRejected,
            ];
        }

        // Bar Chart: Branch with Position breakdown (across active Internships, Qualifications, Recruitments)
        $branchPosMap = [];
        $addBranchPos = function (?string $b, ?string $j) use (&$branchPosMap) {
            $b = trim((string) $b);
            $j = trim((string) $j);
            if ($b === '' || $j === '') {
                return;
            }
            if (!isset($branchPosMap[$b])) {
                $branchPosMap[$b] = [];
            }
            $branchPosMap[$b][$j] = ($branchPosMap[$b][$j] ?? 0) + 1;
        };

        (clone $internshipQuery)
            ->where(function ($q) {
                $q->whereNull('reference_status')->orWhere('reference_status', '!=', 'Rejected');
            })
            ->get(['work_branch', 'job'])
            ->each(fn ($r) => $addBranchPos($r->work_branch, $r->job));

        (clone $qualificationQuery)
            ->where(function ($q) {
                $q->whereNull('reference_status')->orWhere('reference_status', '!=', 'Rejected');
            })
            ->get(['branch', 'job'])
            ->each(fn ($r) => $addBranchPos($r->branch, $r->job));

        (clone $recruitmentQuery)
            ->get(['branch', 'assigned_job'])
            ->each(fn ($r) => $addBranchPos($r->branch, $r->assigned_job));

        $branchPositionChart = collect($branchPosMap)
            ->map(function ($posCounts, $branchName) {
                arsort($posCounts);
                $positions = collect($posCounts)->map(fn ($c, $j) => ['job' => $j, 'count' => $c])->values()->all();
                return [
                    'branch' => $branchName,
                    'total' => array_sum($posCounts),
                    'positions' => $positions,
                ];
            })
            ->sortByDesc('total')
            ->take(8)
            ->values()
            ->all();

        $rejectedInternships = (clone $internshipQuery)
            ->where('reference_status', 'Rejected')
            ->orderByDesc('updated_at')
            ->take(5)
            ->get()
            ->map(fn ($item) => [
                'id' => $item->id,
                'request_id' => $item->request_id,
                'name' => "{$item->gender} {$item->name}",
                'branch' => $item->work_branch,
                'job' => $item->job,
                'stage' => 'Internship',
                'reason' => $item->rejection_reason ?? '-',
            ]);

        $rejectedQualifications = (clone $qualificationQuery)
            ->where('reference_status', 'Rejected')
            ->orderByDesc('updated_at')
            ->take(5)
            ->get()
            ->map(fn ($item) => [
                'id' => $item->id,
                'request_id' => $item->request_id,
                'name' => "{$item->gender} {$item->name}",
                'branch' => $item->branch,
                'job' => $item->job,
                'stage' => 'Qualification',
                'reason' => $item->rejection_reason ?? '-',
            ]);

        $rejectedItems = $rejectedInternships->concat($rejectedQualifications)->take(8)->values();

        // Recent items
        $recentInternships = (clone $internshipQuery)->orderByDesc('created_at')->take(5)->get();
        $recentQualifications = (clone $qualificationQuery)->orderByDesc('created_at')->take(5)->get();
        $recentRecruitments = (clone $recruitmentQuery)->orderByDesc('created_at')->take(5)->get();

        // Branches and jobs for filters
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

        return Inertia::render('hr/dashboard', [
            'stats' => [
                'internships' => $internshipCount,
                'qualifications' => $qualificationCount,
                'recruitments' => $recruitmentCount,
                'totalActive' => $totalActive,
                'totalCompleted' => $totalCompleted,
                'totalBranches' => count($branches),
                'internshipsRejected' => $internshipsRejected,
                'qualificationsRejected' => $qualificationsRejected,
                'totalRejected' => $totalRejected,
            ],
            'monthlyLineChart' => $monthlyLineChart,
            'branchPositionChart' => $branchPositionChart,
            'recentInternships' => $recentInternships,
            'recentQualifications' => $recentQualifications,
            'recentRecruitments' => $recentRecruitments,
            'rejectedItems' => $rejectedItems,
            'branches' => $branches,
            'jobs' => $jobs,
            'filters' => [
                'branch' => $branchFilter,
                'job' => $jobFilter,
            ],
        ]);
    }
}
