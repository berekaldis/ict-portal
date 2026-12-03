<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        if (Schema::hasTable('pension_import')) {
            return;
        }

        Schema::create('pension_import', function (Blueprint $table) {
            $table->engine = 'InnoDB';
            $table->charset = 'utf8mb4';
            $table->collation = 'utf8mb4_unicode_ci';

            $table->string('emp_code', 50)->nullable()->index('idx_emp_code');
            $table->string('first_name', 100)->nullable();
            $table->string('second_name', 100)->nullable();
            $table->string('third_name', 100)->nullable();
            $table->string('tin', 50)->nullable();
            $table->dateTime('employeement_date')->nullable();
            $table->integer('branch_id')->nullable()->index('idx_branch_id');
            $table->string('branch_name', 255)->nullable();
            $table->decimal('gross_total', 18, 2)->nullable();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('pension_import');
    }
};
