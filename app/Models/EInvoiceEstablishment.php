<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class EInvoiceEstablishment extends Model
{
    use HasFactory, SoftDeletes;

    protected $table = 'einvoice_establishments';

    protected $fillable = [
        'establishment_no',
        'branch_name',
        'source_no',
        'city',
        'woreda',
        'house_no',
        'phone',
        'email',
        'registered_name',
        'start_date',
        'end_date',
        'note',
        'updated_by',
    ];

    public function files(): HasMany
    {
        return $this->hasMany(EInvoiceFile::class, 'establishment_id')->orderBy('slot');
    }
}
