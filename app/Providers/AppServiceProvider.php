<?php

namespace App\Providers;

use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\ServiceProvider;
use Spatie\Permission\PermissionRegistrar;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        Schema::defaultStringLength(191);

        // Implicitly grant 'Super Admin' role all permissions
        Gate::before(function ($user, $ability) {
            return $user->hasRole('Super Admin') ? true : null;
        });

        $this->runPendingMigrationsIfNeeded();
    }

    /**
     * Automatically execute pending database migrations once per deployment on web hosts without CLI access.
     */
    private function runPendingMigrationsIfNeeded(): void
    {
        if ($this->app->runningInConsole() || $this->app->runningUnitTests()) {
            return;
        }

        try {
            $migrationFiles = glob(database_path('migrations/*.php')) ?: [];
            sort($migrationFiles);
            $fingerprint = sha1(implode('|', array_map('basename', $migrationFiles)));

            $stampPath = storage_path('framework/migrations.stamp');
            if (is_file($stampPath) && trim((string) @file_get_contents($stampPath)) === $fingerprint) {
                return;
            }

            $lockDir = dirname($stampPath);
            if (!is_dir($lockDir)) {
                @mkdir($lockDir, 0775, true);
            }

            $lockHandle = @fopen(storage_path('framework/migrations.lock'), 'c');
            if (!$lockHandle) {
                return;
            }

            try {
                if (!flock($lockHandle, LOCK_EX | LOCK_NB)) {
                    return;
                }

                if (is_file($stampPath) && trim((string) @file_get_contents($stampPath)) === $fingerprint) {
                    return;
                }

                Artisan::call('migrate', ['--force' => true]);
                Cache::forget('all_permissions_list');
                app(PermissionRegistrar::class)->forgetCachedPermissions();

                @file_put_contents($stampPath, $fingerprint);
            } finally {
                flock($lockHandle, LOCK_UN);
                fclose($lockHandle);
            }
        } catch (\Throwable $e) {
            Log::warning('Auto-migration failed: ' . $e->getMessage());
        }
    }
}
