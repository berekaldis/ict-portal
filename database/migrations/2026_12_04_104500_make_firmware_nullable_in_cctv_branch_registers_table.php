<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('cctv_branch_registers') && Schema::hasColumn('cctv_branch_registers', 'firmware')) {
            Schema::table('cctv_branch_registers', function (Blueprint $table) {
                $table->string('firmware', 100)->nullable()->default(null)->change();
            });
        }
    }

    public function down(): void
    {
        if (Schema::hasTable('cctv_branch_registers') && Schema::hasColumn('cctv_branch_registers', 'firmware')) {
            Schema::table('cctv_branch_registers', function (Blueprint $table) {
                $table->string('firmware', 100)->default('V4.002.0000000.1.R')->change();
            });
        }
    }
};
