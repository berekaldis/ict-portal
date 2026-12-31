<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('hr_internship_requests') && !Schema::hasColumn('hr_internship_requests', 'rejection_reason')) {
            Schema::table('hr_internship_requests', function (Blueprint $table) {
                $table->text('rejection_reason')->nullable()->after('reference_status');
            });
        }

        if (Schema::hasTable('hr_qualifications') && !Schema::hasColumn('hr_qualifications', 'rejection_reason')) {
            Schema::table('hr_qualifications', function (Blueprint $table) {
                $table->text('rejection_reason')->nullable()->after('reference_status');
            });
        }
    }

    public function down(): void
    {
        if (Schema::hasColumn('hr_internship_requests', 'rejection_reason')) {
            Schema::table('hr_internship_requests', function (Blueprint $table) {
                $table->dropColumn('rejection_reason');
            });
        }

        if (Schema::hasColumn('hr_qualifications', 'rejection_reason')) {
            Schema::table('hr_qualifications', function (Blueprint $table) {
                $table->dropColumn('rejection_reason');
            });
        }
    }
};
