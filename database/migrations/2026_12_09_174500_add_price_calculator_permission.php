<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Spatie\Permission\PermissionRegistrar;

return new class extends Migration
{
    public function up(): void
    {
        $now = now();
        $permissionName = 'price_calculator.view';

        $exists = DB::table('permissions')->where('name', $permissionName)->exists();
        if (!$exists) {
            DB::table('permissions')->insert([
                'name' => $permissionName,
                'guard_name' => 'web',
                'created_at' => $now,
                'updated_at' => $now,
            ]);
        }

        $permId = DB::table('permissions')->where('name', $permissionName)->value('id');

        if ($permId) {
            try {
                $adminRoles = DB::table('roles')->whereIn('name', [
                    'Super Admin',
                    'super-admin',
                    'superadmin',
                    'Admin',
                    'admin',
                    'IT Admin',
                ])->get();

                foreach ($adminRoles as $role) {
                    $has = DB::table('role_has_permissions')
                        ->where('role_id', $role->id)
                        ->where('permission_id', $permId)
                        ->exists();

                    if (!$has) {
                        DB::table('role_has_permissions')->insert([
                            'role_id' => $role->id,
                            'permission_id' => $permId,
                        ]);
                    }
                }
            } catch (\Throwable $e) {
                // Ignore if role_has_permissions does not match expected state
            }
        }

        app(PermissionRegistrar::class)->forgetCachedPermissions();
        Cache::forget('all_permissions_list');
    }

    public function down(): void
    {
        $permId = DB::table('permissions')->where('name', 'price_calculator.view')->value('id');
        if ($permId) {
            DB::table('role_has_permissions')->where('permission_id', $permId)->delete();
            DB::table('model_has_permissions')->where('permission_id', $permId)->delete();
            DB::table('permissions')->where('id', $permId)->delete();
        }

        app(PermissionRegistrar::class)->forgetCachedPermissions();
        Cache::forget('all_permissions_list');
    }
};
