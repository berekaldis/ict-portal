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
        if (Schema::hasTable('pension_contributions')) {
            return;
        }

        Schema::create('pension_contributions', function (Blueprint $table) {
            $table->id();
            $table->string('emp_code', 50)->nullable()->index();
            $table->integer('branch_id')->nullable()->index();
            $table->decimal('7%', 18, 2)->default(0);
            $table->decimal('11%', 18, 2)->default(0);
            $table->decimal('18%', 18, 2)->default(0);
            $table->string('payroll_month', 50)->nullable();
            $table->integer('payroll_year')->nullable();
            $table->unsignedBigInteger('created_by')->nullable();
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('pension_contributions');
    }
};
