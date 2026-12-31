<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('hr_recruitments')) {
            Schema::table('hr_recruitments', function (Blueprint $table) {
                if (!Schema::hasColumn('hr_recruitments', 'username')) {
                    $table->string('username', 100)->nullable()->after('qualification_ref_id');
                }
                if (!Schema::hasColumn('hr_recruitments', 'password')) {
                    $table->string('password', 255)->nullable()->after('username');
                }
            });
        }
    }

    public function down(): void
    {
        if (Schema::hasTable('hr_recruitments')) {
            Schema::table('hr_recruitments', function (Blueprint $table) {
                if (Schema::hasColumn('hr_recruitments', 'password')) {
                    $table->dropColumn('password');
                }
                if (Schema::hasColumn('hr_recruitments', 'username')) {
                    $table->dropColumn('username');
                }
            });
        }
    }
};
