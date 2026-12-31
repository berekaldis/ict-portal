<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class EInvoiceFile extends Model
{
    use HasFactory;

    protected $table = 'einvoice_files';

    protected $fillable = [
        'establishment_id',
        'slot',
        'slot_label',
        'original_name',
        'file_path',
        'mime_type',
        'file_size',
        'uploaded_by',
    ];

    protected $casts = [
        'slot' => 'integer',
        'file_size' => 'integer',
    ];

    public function establishment(): BelongsTo
    {
        return $this->belongsTo(EInvoiceEstablishment::class, 'establishment_id');
    }
}
