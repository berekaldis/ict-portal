<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Storage;

class Signature extends Model
{
    use HasFactory;

    protected $fillable = [
        'employee_name',
        'file_path',
        'source_type',
        'mime_type',
        'file_size',
    ];

    protected $appends = [
        'url',
    ];

    /**
     * Public URL for the stored signature image.
     */
    public function getUrlAttribute(): string
    {
        return Storage::disk('public')->url($this->file_path);
    }
}
