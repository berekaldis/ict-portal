<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Spatie\Permission\PermissionRegistrar;

return new class extends Migration
{
    public function up(): void
    {
        if (!Schema::hasTable('einvoice_establishments')) {
            Schema::create('einvoice_establishments', function (Blueprint $table) {
                $table->id();
                $table->string('establishment_no', 100)->unique();
                $table->string('branch_name', 200)->default('');
                $table->string('source_no', 100)->default('')->index();
                $table->string('city', 200);
                $table->string('woreda', 200);
                $table->string('house_no', 200)->default('');
                $table->string('phone', 50)->default('');
                $table->string('email', 200)->default('');
                $table->string('registered_name', 255);
                $table->string('start_date', 20)->default('');
                $table->string('end_date', 20)->default('');
                $table->text('note')->nullable();
                $table->string('updated_by', 200)->default('');
                $table->softDeletes();
                $table->timestamps();
            });
        }

        if (!Schema::hasTable('einvoice_files')) {
            Schema::create('einvoice_files', function (Blueprint $table) {
                $table->id();
                $table->unsignedBigInteger('establishment_id')->nullable()->index();
                $table->unsignedTinyInteger('slot');
                $table->string('slot_label', 150)->default('');
                $table->string('original_name', 255);
                $table->string('file_path', 500);
                $table->string('mime_type', 150)->nullable();
                $table->unsignedBigInteger('file_size')->nullable();
                $table->string('uploaded_by', 150)->nullable();
                $table->timestamps();

                $table->foreign('establishment_id')
                    ->references('id')
                    ->on('einvoice_establishments')
                    ->nullOnDelete();
                $table->index(['establishment_id', 'slot']);
            });
        }

        // Seed initial 35 establishments from einvoice seed JSON if table is empty
        $seedPath = database_path('seeders/data/einvoice_establishments.json');
        if (Schema::hasTable('einvoice_establishments') && DB::table('einvoice_establishments')->count() === 0 && is_file($seedPath)) {
            $rows = json_decode((string) file_get_contents($seedPath), true);
            if (is_array($rows)) {
                $now = now();
                foreach ($rows as $r) {
                    $estNo = trim((string) ($r['establishment_no'] ?? ''));
                    if ($estNo === '') {
                        continue;
                    }
                    DB::table('einvoice_establishments')->insert([
                        'establishment_no' => $estNo,
                        'branch_name' => trim((string) ($r['branch_name'] ?? '')),
                        'source_no' => strtoupper(trim((string) ($r['source_no'] ?? ''))),
                        'city' => trim((string) ($r['city'] ?? '')),
                        'woreda' => trim((string) ($r['woreda'] ?? '')),
                        'house_no' => trim((string) ($r['house_no'] ?? '')),
                        'phone' => trim((string) ($r['phone'] ?? '')),
                        'email' => trim((string) ($r['email'] ?? '')),
                        'registered_name' => trim((string) ($r['registered_name'] ?? '')),
                        'start_date' => trim((string) ($r['start_date'] ?? '')),
                        'end_date' => trim((string) ($r['end_date'] ?? '')),
                        'note' => trim((string) ($r['note'] ?? '')),
                        'updated_by' => 'seed',
                        'created_at' => $now,
                        'updated_at' => $now,
                    ]);
                }
            }
        }

        // Define CRUD permissions for E-Invoice and assign to IT & Admin roles by default
        app(PermissionRegistrar::class)->forgetCachedPermissions();

        $permissions = [
            'einvoice.view',
            'einvoice.create',
            'einvoice.edit',
            'einvoice.delete',
        ];

        $now = now();
        foreach ($permissions as $perm) {
            if (!DB::table('permissions')->where('name', $perm)->exists()) {
                DB::table('permissions')->insert([
                    'name' => $perm,
                    'guard_name' => 'web',
                    'created_at' => $now,
                    'updated_at' => $now,
                ]);
            }
        }

        $permIds = DB::table('permissions')->whereIn('name', $permissions)->pluck('id');
        $itAndAdminRoles = DB::table('roles')
            ->whereIn('name', [
                'Super Admin',
                'super-admin',
                'superadmin',
                'Admin',
                'admin',
                'IT Admin',
                'IT Staff',
                'IT Manager',
                'IT Support',
                'IT Specialist',
                'IT',
            ])
            ->get();

        foreach ($itAndAdminRoles as $role) {
            foreach ($permIds as $permId) {
                $exists = DB::table('role_has_permissions')
                    ->where('role_id', $role->id)
                    ->where('permission_id', $permId)
                    ->exists();
                if (!$exists) {
                    DB::table('role_has_permissions')->insert([
                        'role_id' => $role->id,
                        'permission_id' => $permId,
                    ]);
                }
            }
        }

        app(PermissionRegistrar::class)->forgetCachedPermissions();
        Cache::forget('all_permissions_list');
    }

    public function down(): void
    {
        $permIds = DB::table('permissions')
            ->whereIn('name', ['einvoice.view', 'einvoice.create', 'einvoice.edit', 'einvoice.delete'])
            ->pluck('id');

        if ($permIds->isNotEmpty()) {
            DB::table('role_has_permissions')->whereIn('permission_id', $permIds)->delete();
            DB::table('model_has_permissions')->whereIn('permission_id', $permIds)->delete();
            DB::table('permissions')->whereIn('id', $permIds)->delete();
        }

        Schema::dropIfExists('einvoice_files');
        Schema::dropIfExists('einvoice_establishments');

        app(PermissionRegistrar::class)->forgetCachedPermissions();
        Cache::forget('all_permissions_list');
    }
};
