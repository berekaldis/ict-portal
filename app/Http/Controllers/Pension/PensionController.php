<?php

namespace App\Http\Controllers\Pension;

use App\Http\Controllers\Controller;
use App\Models\CaseSetting;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;
use Throwable;

class PensionController extends Controller
{
    /**
     * Load distinct branches from source.pension_import with 30-minute caching,
     * 2-minute offline fast-fail cache, and local pension_import fallback.
     *
     * @return array{branches: array<int, array{branch_id: mixed, branch_name: string}>, error: string|null}
     */
    private function getSourceBranches(bool $forceRefresh = false): array
    {
        $cacheKey = 'pension.source.branches';
        $offlineKey = 'pension.source.offline';

        if ($forceRefresh) {
            Cache::forget($cacheKey);
            Cache::forget($offlineKey);
        }

        $cached = Cache::get($cacheKey);
        if (is_array($cached)) {
            return ['branches' => $cached, 'error' => null];
        }

        $offlineMsg = Cache::get($offlineKey);
        if (is_string($offlineMsg) && $offlineMsg !== '') {
            return $this->getLocalFallbackBranches($offlineMsg);
        }

        try {
            $branches = DB::connection('source')
                ->table('pension_import')
                ->select('branch_id', 'branch_name')
                ->whereNotNull('branch_name')
                ->where('branch_name', '!=', '')
                ->distinct()
                ->orderBy('branch_name')
                ->get()
                ->map(fn ($row) => [
                    'branch_id' => $row->branch_id,
                    'branch_name' => trim((string) $row->branch_name),
                ])
                ->values()
                ->all();

            Cache::put($cacheKey, $branches, now()->addMinutes(30));

            return ['branches' => $branches, 'error' => null];
        } catch (Throwable $e) {
            $msg = 'Source database (91.204.209.46) is unreachable: ' . $e->getMessage();
            Cache::put($offlineKey, $msg, now()->addMinutes(2));

            return $this->getLocalFallbackBranches($msg);
        }
    }

    /**
     * Fallback to local kaldisbp_ict.pension_import when remote source is offline.
     *
     * @return array{branches: array<int, array{branch_id: mixed, branch_name: string}>, error: string|null}
     */
    private function getLocalFallbackBranches(string $sourceError): array
    {
        try {
            $local = DB::table('pension_import')
                ->select('branch_id', 'branch_name')
                ->whereNotNull('branch_name')
                ->where('branch_name', '!=', '')
                ->distinct()
                ->orderBy('branch_name')
                ->get()
                ->map(fn ($row) => [
                    'branch_id' => $row->branch_id,
                    'branch_name' => trim((string) $row->branch_name),
                ])
                ->values()
                ->all();

            if (!empty($local)) {
                return ['branches' => $local, 'error' => null];
            }
        } catch (Throwable) {
            // ignore local fallback errors
        }

        return ['branches' => [], 'error' => $sourceError];
    }

    /**
     * Lookup employee details by emp_code with offline fast-fail and local fallback.
     *
     * @param  array<int, string>  $empCodes
     * @return array{rows: \Illuminate\Support\Collection, error: string|null}
     */
    private function lookupSourceEmployees(array $empCodes): array
    {
        if (empty($empCodes)) {
            return ['rows' => collect(), 'error' => null];
        }

        $empCacheKey = 'pension.source.emp_lookup.' . md5(implode(',', $empCodes));
        $cached = Cache::get($empCacheKey);
        if ($cached instanceof \Illuminate\Support\Collection) {
            return ['rows' => $cached, 'error' => null];
        }

        $cols = [
            'emp_code',
            'first_name',
            'second_name',
            'third_name',
            'tin',
            'employeement_date',
            'branch_id',
            'branch_name',
            'gross_total',
        ];

        $offlineMsg = Cache::get('pension.source.offline');
        if (!is_string($offlineMsg) || $offlineMsg === '') {
            try {
                $rows = DB::connection('source')
                    ->table('pension_import')
                    ->select($cols)
                    ->whereIn('emp_code', $empCodes)
                    ->get()
                    ->keyBy('emp_code');

                Cache::put($empCacheKey, $rows, now()->addMinutes(15));

                return ['rows' => $rows, 'error' => null];
            } catch (Throwable $e) {
                $offlineMsg = 'Source database (91.204.209.46) is unreachable: ' . $e->getMessage();
                Cache::put('pension.source.offline', $offlineMsg, now()->addMinutes(2));
            }
        }

        try {
            $localRows = DB::table('pension_import')
                ->select($cols)
                ->whereIn('emp_code', $empCodes)
                ->get()
                ->keyBy('emp_code');

            if ($localRows->isNotEmpty()) {
                return ['rows' => $localRows, 'error' => null];
            }
        } catch (Throwable) {
            // ignore local fallback errors
        }

        return ['rows' => collect(), 'error' => $offlineMsg];
    }

    /**
     * Display the Pension Contribution Form (ERCA Form P1/2011).
     */
    public function index(Request $request): Response
    {
        $forceRefresh = $request->boolean('refresh');
        $result = $this->getSourceBranches($forceRefresh);

        return Inertia::render('pension/index', [
            'branches' => $result['branches'],
            'sourceError' => $result['error'],
            'pensionLogo' => (string) CaseSetting::get('pension_logo', ''),
        ]);
    }

    /**
     * Fetch employees from source pension_import table for the selected branch (cached 15 min).
     */
    public function employees(Request $request): JsonResponse
    {
        $branchId = $request->query('branch_id');
        $branchName = $request->query('branch_name');

        if (blank($branchId) && blank($branchName)) {
            return response()->json(['employees' => []]);
        }

        $cacheKey = 'pension.source.employees.' . md5(($branchId ?? '') . '|' . ($branchName ?? ''));
        if ($request->boolean('refresh')) {
            Cache::forget($cacheKey);
        }

        $rows = Cache::remember($cacheKey, now()->addMinutes(15), function () use ($branchId, $branchName) {
            $query = DB::connection('source')
                ->table('pension_import')
                ->select([
                    'emp_code',
                    'first_name',
                    'second_name',
                    'third_name',
                    'tin',
                    'employeement_date',
                    'branch_id',
                    'branch_name',
                    'gross_total',
                ]);

            if (filled($branchId)) {
                $query->where('branch_id', $branchId);
            } else {
                $query->where('branch_name', $branchName);
            }

            return $query
                ->orderBy('first_name')
                ->orderBy('second_name')
                ->orderBy('third_name')
                ->get()
                ->map(function ($row, int $index) {
                    $fullName = collect([$row->first_name, $row->second_name, $row->third_name])
                        ->map(fn ($part) => trim((string) $part))
                        ->filter()
                        ->implode(' ');

                    $hireDate = '';
                    if (!empty($row->employeement_date)) {
                        try {
                            $hireDate = Carbon::parse($row->employeement_date)->format('Y-m-d');
                        } catch (Throwable) {
                            $hireDate = '';
                        }
                    }

                    $salary = (float) ($row->gross_total ?? 0);
                    $employeeShare = round($salary * 0.07, 2);
                    $employerShare = round($salary * 0.11, 2);
                    $totalShare = round($employeeShare + $employerShare, 2);

                    return [
                        'serial_number' => (string) ($index + 1),
                        'emp_code' => trim((string) ($row->emp_code ?? '')),
                        'employee_id' => trim((string) ($row->tin ?? '')),
                        'employee_name' => $fullName,
                        'hire_date' => $hireDate,
                        'basic_salary' => number_format($salary, 2, '.', ''),
                        'employee_contribution' => number_format($employeeShare, 2, '.', ''),
                        'employer_contribution' => number_format($employerShare, 2, '.', ''),
                        'total_contribution' => number_format($totalShare, 2, '.', ''),
                        'signature' => '',
                    ];
                })
                ->values()
                ->all();
        });

        return response()->json(['employees' => $rows]);
    }

    /**
     * Save only emp_code, branch_id, 7%, 11%, and 18% (plus payroll month/year) to pension_contributions.
     * - First save for (branch_id, payroll_month, payroll_year): inserts all rows.
     * - Subsequent save with changes: updates only changed rows (and inserts new emp_code rows).
     * - Subsequent save with no changes: returns an "Already saved" message.
     */
    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'branch_id' => ['nullable', 'integer'],
            'branch' => ['nullable', 'string', 'max:255'],
            'payroll_month' => ['required', 'string', 'max:50'],
            'payroll_year' => ['required', 'integer'],
            'employees' => ['required', 'array', 'min:1'],
            'employees.*.emp_code' => ['nullable', 'string', 'max:50'],
            'employees.*.employee_contribution' => ['required', 'numeric', 'min:0'],
            'employees.*.employer_contribution' => ['required', 'numeric', 'min:0'],
            'employees.*.total_contribution' => ['required', 'numeric', 'min:0'],
        ]);

        $now = now();
        $userId = $request->user()?->id;
        $branchId = $validated['branch_id'] ?? null;
        $month = $validated['payroll_month'];
        $year = (int) $validated['payroll_year'];
        $branchLabel = $validated['branch'] ?: 'N/A';

        $existingQuery = DB::table('pension_contributions')
            ->where('payroll_month', $month)
            ->where('payroll_year', $year);

        if ($branchId !== null) {
            $existingQuery->where('branch_id', $branchId);
        } else {
            $existingQuery->whereNull('branch_id');
        }

        $existingRows = $existingQuery->get();

        // First time saving for this branch + month + year
        if ($existingRows->isEmpty()) {
            $records = collect($validated['employees'])->map(function (array $emp) use ($branchId, $month, $year, $userId, $now) {
                return [
                    'emp_code' => $emp['emp_code'] ?? null,
                    'branch_id' => $branchId,
                    '7%' => round((float) $emp['employee_contribution'], 2),
                    '11%' => round((float) $emp['employer_contribution'], 2),
                    '18%' => round((float) $emp['total_contribution'], 2),
                    'payroll_month' => $month,
                    'payroll_year' => $year,
                    'created_by' => $userId,
                    'created_at' => $now,
                    'updated_at' => $now,
                ];
            })->all();

            DB::table('pension_contributions')->insert($records);

            $count = count($records);

            return redirect()
                ->route('pension.index')
                ->with('success', "Save successful! Saved {$count} employee(s) for {$branchLabel} ({$month} {$year}).");
        }

        // Already saved before: update only changed rows (or insert new emp_code rows)
        $existingByEmpCode = $existingRows->keyBy(fn ($r) => (string) ($r->emp_code ?? ''));
        $updatedCount = 0;
        $insertedRecords = [];

        foreach ($validated['employees'] as $emp) {
            $empCode = (string) ($emp['emp_code'] ?? '');
            $val7 = round((float) $emp['employee_contribution'], 2);
            $val11 = round((float) $emp['employer_contribution'], 2);
            $val18 = round((float) $emp['total_contribution'], 2);

            $existing = $existingByEmpCode->get($empCode);

            if ($existing) {
                $old7 = round((float) ($existing->{'7%'} ?? 0), 2);
                $old11 = round((float) ($existing->{'11%'} ?? 0), 2);
                $old18 = round((float) ($existing->{'18%'} ?? 0), 2);

                if ($old7 !== $val7 || $old11 !== $val11 || $old18 !== $val18) {
                    DB::table('pension_contributions')
                        ->where('id', $existing->id)
                        ->update([
                            '7%' => $val7,
                            '11%' => $val11,
                            '18%' => $val18,
                            'updated_at' => $now,
                        ]);
                    $updatedCount++;
                }
            } else {
                $insertedRecords[] = [
                    'emp_code' => $empCode !== '' ? $empCode : null,
                    'branch_id' => $branchId,
                    '7%' => $val7,
                    '11%' => $val11,
                    '18%' => $val18,
                    'payroll_month' => $month,
                    'payroll_year' => $year,
                    'created_by' => $userId,
                    'created_at' => $now,
                    'updated_at' => $now,
                ];
            }
        }

        if (!empty($insertedRecords)) {
            DB::table('pension_contributions')->insert($insertedRecords);
        }

        $addedCount = count($insertedRecords);
        if ($updatedCount > 0 || $addedCount > 0) {
            return redirect()
                ->route('pension.index')
                ->with('success', "Updated {$updatedCount} changed and added {$addedCount} new record(s) for {$branchLabel} ({$month} {$year}).");
        }

        return back()->with('message', "Already saved: {$branchLabel} ({$month} {$year}) is already saved with no changes.");
    }

    /**
     * Display all saved pension contributions enriched with full details from source.pension_import.
     */
    public function history(Request $request): Response
    {
        $branchFilter = $request->query('branch_id', '');
        $monthFilter = $request->query('payroll_month', '');
        $yearFilter = $request->query('payroll_year', '');

        $query = DB::table('pension_contributions')->orderByDesc('id');

        if (filled($branchFilter)) {
            $query->where('branch_id', (int) $branchFilter);
        }
        if (filled($monthFilter)) {
            $query->where('payroll_month', $monthFilter);
        }
        if (filled($yearFilter)) {
            $query->where('payroll_year', (int) $yearFilter);
        }

        $savedRows = $query->limit(500)->get();

        $empCodes = $savedRows->pluck('emp_code')->filter()->unique()->sort()->values()->all();

        $branchResult = $this->getSourceBranches($request->boolean('refresh'));
        $sourceBranches = $branchResult['branches'];
        $sourceError = $branchResult['error'];

        $empLookup = $this->lookupSourceEmployees($empCodes);
        $sourceByEmp = $empLookup['rows'];
        $sourceError = $sourceError ?: $empLookup['error'];

        $branchNameById = collect($sourceBranches)->pluck('branch_name', 'branch_id');

        $records = $savedRows->map(function ($row) use ($sourceByEmp, $branchNameById) {
            $src = $row->emp_code ? $sourceByEmp->get($row->emp_code) : null;

            $fullName = $src
                ? collect([$src->first_name, $src->second_name, $src->third_name])
                    ->map(fn ($p) => trim((string) $p))
                    ->filter()
                    ->implode(' ')
                : '-';

            $hireDate = '';
            if ($src && !empty($src->employeement_date)) {
                try {
                    $hireDate = Carbon::parse($src->employeement_date)->format('d-m-Y');
                } catch (Throwable) {
                    $hireDate = '';
                }
            }

            return [
                'id' => $row->id,
                'emp_code' => $row->emp_code ?? '-',
                'branch_id' => $row->branch_id,
                'branch_name' => $src->branch_name ?? ($row->branch_id ? ($branchNameById[$row->branch_id] ?? 'Branch #' . $row->branch_id) : '-'),
                'employee_name' => $fullName,
                'pid' => '',
                'tin' => $src->tin ?? '-',
                'hire_date' => $hireDate ?: '-',
                'end_date' => '',
                'gross_total' => $src ? number_format((float) ($src->gross_total ?? 0), 2, '.', '') : '0.00',
                'employee_contribution' => number_format((float) ($row->{'7%'} ?? 0), 2, '.', ''),
                'employer_contribution' => number_format((float) ($row->{'11%'} ?? 0), 2, '.', ''),
                'total_contribution' => number_format((float) ($row->{'18%'} ?? 0), 2, '.', ''),
                'payroll_month' => $row->payroll_month ?? '-',
                'payroll_year' => $row->payroll_year ?? '-',
                'created_at' => $row->created_at ? Carbon::parse($row->created_at)->format('Y-m-d H:i') : '-',
            ];
        })->values()->all();

        $months = DB::table('pension_contributions')
            ->whereNotNull('payroll_month')
            ->distinct()
            ->pluck('payroll_month')
            ->values()
            ->all();

        $years = DB::table('pension_contributions')
            ->whereNotNull('payroll_year')
            ->distinct()
            ->orderByDesc('payroll_year')
            ->pluck('payroll_year')
            ->values()
            ->all();

        return Inertia::render('pension/history', [
            'records' => $records,
            'branches' => $sourceBranches,
            'months' => $months,
            'years' => $years,
            'filters' => [
                'branch_id' => $branchFilter,
                'payroll_month' => $monthFilter,
                'payroll_year' => $yearFilter,
            ],
            'sourceError' => $sourceError,
        ]);
    }

    /**
     * Delete a saved pension contribution record.
     */
    public function destroy(int $id): RedirectResponse
    {
        DB::table('pension_contributions')->where('id', $id)->delete();

        return back()->with('success', 'Saved pension record deleted.');
    }

    /**
     * Delete multiple selected saved pension contribution records.
     */
    public function bulkDestroy(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'ids' => ['required', 'array', 'min:1'],
            'ids.*' => ['integer'],
        ]);

        $deleted = DB::table('pension_contributions')
            ->whereIn('id', $validated['ids'])
            ->delete();

        return back()->with('success', "Deleted {$deleted} selected pension record(s).");
    }

    /**
     * Display a read-only, print-ready Contribution Form filtered from Saved Data.
     */
    public function printDocument(Request $request): Response
    {
        $branchFilter = $request->query('branch_id', '');
        $monthFilter = $request->query('payroll_month', '');
        $yearFilter = $request->query('payroll_year', '');

        $branchResult = $this->getSourceBranches($request->boolean('refresh'));
        $sourceBranches = $branchResult['branches'];
        $sourceError = $branchResult['error'];
        $branchNameById = collect($sourceBranches)->pluck('branch_name', 'branch_id');

        $savedBranchIds = DB::table('pension_contributions')
            ->whereNotNull('branch_id')
            ->distinct()
            ->pluck('branch_id')
            ->all();

        $branches = collect($savedBranchIds)
            ->map(fn ($id) => [
                'branch_id' => (int) $id,
                'branch_name' => $branchNameById[$id] ?? ('Branch #' . $id),
            ])
            ->sortBy('branch_name')
            ->values()
            ->all();

        $months = DB::table('pension_contributions')
            ->whereNotNull('payroll_month')
            ->distinct()
            ->pluck('payroll_month')
            ->values()
            ->all();

        $years = DB::table('pension_contributions')
            ->whereNotNull('payroll_year')
            ->distinct()
            ->orderByDesc('payroll_year')
            ->pluck('payroll_year')
            ->values()
            ->all();

        $records = [];
        $selectedBranchName = '';

        if (filled($branchFilter)) {
            $selectedBranchName = $branchNameById[(int) $branchFilter] ?? ('Branch #' . $branchFilter);

            $query = DB::table('pension_contributions')
                ->where('branch_id', (int) $branchFilter)
                ->orderBy('id');

            if (filled($monthFilter)) {
                $query->where('payroll_month', $monthFilter);
            }
            if (filled($yearFilter)) {
                $query->where('payroll_year', (int) $yearFilter);
            }

            $savedRows = $query->get();
            $empCodes = $savedRows->pluck('emp_code')->filter()->unique()->sort()->values()->all();

            $empLookup = $this->lookupSourceEmployees($empCodes);
            $sourceByEmp = $empLookup['rows'];
            $sourceError = $sourceError ?: $empLookup['error'];

            $records = $savedRows->values()->map(function ($row, int $idx) use ($sourceByEmp) {
                $src = $row->emp_code ? $sourceByEmp->get($row->emp_code) : null;

                $fullName = $src
                    ? collect([$src->first_name, $src->second_name, $src->third_name])
                        ->map(fn ($p) => trim((string) $p))
                        ->filter()
                        ->implode(' ')
                    : ($row->emp_code ?? '-');

                $hireDate = '';
                if ($src && !empty($src->employeement_date)) {
                    try {
                        $hireDate = Carbon::parse($src->employeement_date)->format('d-m-Y');
                    } catch (Throwable) {
                        $hireDate = '';
                    }
                }

                return [
                    'serial_number' => $idx + 1,
                    'emp_code' => $row->emp_code ?? '',
                    'employee_id' => $src->tin ?? '',
                    'employee_name' => $fullName,
                    'hire_date' => $hireDate ?: '-',
                    'basic_salary' => $src ? number_format((float) ($src->gross_total ?? 0), 2, '.', '') : '0.00',
                    'employee_contribution' => number_format((float) ($row->{'7%'} ?? 0), 2, '.', ''),
                    'employer_contribution' => number_format((float) ($row->{'11%'} ?? 0), 2, '.', ''),
                    'total_contribution' => number_format((float) ($row->{'18%'} ?? 0), 2, '.', ''),
                    'payroll_month' => $row->payroll_month ?? '',
                    'payroll_year' => $row->payroll_year ?? '',
                ];
            })->all();
        }

        return Inertia::render('pension/print', [
            'records' => $records,
            'branches' => $branches,
            'months' => $months,
            'years' => $years,
            'selectedBranchName' => $selectedBranchName,
            'filters' => [
                'branch_id' => $branchFilter,
                'payroll_month' => $monthFilter,
                'payroll_year' => $yearFilter,
            ],
            'pensionLogo' => (string) CaseSetting::get('pension_logo', ''),
            'sourceError' => $sourceError,
        ]);
    }
}
