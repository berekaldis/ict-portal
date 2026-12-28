<?php

use App\Http\Controllers\SignatureController;
use Illuminate\Support\Facades\Route;

Route::get('/', [SignatureController::class, 'index'])->name('home');

Route::prefix('signatures')->name('signatures.')->group(function () {
    Route::get('/', [SignatureController::class, 'list'])->name('list');
    Route::post('/', [SignatureController::class, 'store'])->name('store');
    Route::get('/{signature}/download', [SignatureController::class, 'download'])->name('download');
    Route::delete('/{signature}', [SignatureController::class, 'destroy'])->name('destroy');
});
