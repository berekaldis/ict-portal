<?php

namespace Tests\Feature;

use App\Models\EInvoiceEstablishment;
use App\Models\EInvoiceFile;
use App\Models\User;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class EInvoiceModuleTest extends TestCase
{
    public function test_it_user_has_default_einvoice_crud_permissions_and_non_it_user_is_denied(): void
    {
        $itUser = null;
        $branchUser = null;

        try {
            $suffix = uniqid();
            $itUser = User::create([
                'name' => 'IT Tester',
                'username' => "it_einvoice_{$suffix}",
                'email' => "it_einvoice_{$suffix}@kaldisbunna.et",
                'password' => bcrypt('password'),
                'department' => 'IT',
                'role' => 'IT Staff',
                'is_active' => true,
            ]);
            Role::firstOrCreate(['name' => 'IT Staff', 'guard_name' => 'web']);
            $itUser->assignRole('IT Staff');

            $this->assertTrue($itUser->can('einvoice.view'));
            $this->assertTrue($itUser->can('einvoice.create'));
            $this->assertTrue($itUser->can('einvoice.edit'));
            $this->assertTrue($itUser->can('einvoice.delete'));

            $branchUser = User::create([
                'name' => 'Branch Tester',
                'username' => "branch_einvoice_{$suffix}",
                'email' => "branch_einvoice_{$suffix}@kaldisbunna.et",
                'password' => bcrypt('password'),
                'department' => 'Operations',
                'role' => 'Branch User',
                'is_active' => true,
            ]);
            Role::firstOrCreate(['name' => 'Branch User', 'guard_name' => 'web']);
            $branchUser->assignRole('Branch User');

            $this->assertFalse($branchUser->can('einvoice.view'));
            $this->actingAs($branchUser)->get('/e-invoice')->assertStatus(403);
            $this->actingAs($branchUser)->get('/e-invoice/certificate-request')->assertStatus(403);
        } finally {
            foreach (array_filter([$itUser, $branchUser]) as $u) {
                DB::table('model_has_roles')->where('model_id', $u->id)->delete();
                $u->delete();
            }
        }
    }

    public function test_it_user_can_crud_establishment_upload_four_files_and_open_certificate_form(): void
    {
        Storage::fake('local');

        $itStaff = null;
        $testEstNo = '9988776655';

        try {
            $suffix = uniqid();
            $itStaff = User::create([
                'name' => 'IT Staff Operator',
                'username' => "it_op_einvoice_{$suffix}",
                'email' => "it_op_einvoice_{$suffix}@kaldisbunna.et",
                'password' => bcrypt('password'),
                'department' => 'IT',
                'role' => 'IT Staff',
                'is_active' => true,
            ]);
            Role::firstOrCreate(['name' => 'IT Staff', 'guard_name' => 'web']);
            $itStaff->assignRole('IT Staff');

            $this->actingAs($itStaff);

            $this->get('/e-invoice')->assertStatus(200);
            $this->get('/e-invoice/certificate-request')->assertStatus(200);

            EInvoiceEstablishment::withTrashed()->where('establishment_no', $testEstNo)->forceDelete();

            $this->post('/e-invoice/establishments', [
                'establishment_no' => $testEstNo,
                'branch_name' => 'Test E-Invoice Branch',
                'source_no' => 'ABCDEF1234',
                'city' => 'Bole',
                'woreda' => '3',
                'house_no' => 'NEW',
                'phone' => '251911223344',
                'email' => 'test@kaldisbunna.et',
                'registered_name' => 'KALDIS COFFEE PRIVATE LIMITED COMPANY',
                'start_date' => '2026-01-01',
                'end_date' => '',
                'note' => 'Unit test branch',
            ])->assertRedirect();

            $created = EInvoiceEstablishment::where('establishment_no', $testEstNo)->first();
            $this->assertNotNull($created);
            $this->assertSame('ABCDEF1234', $created->source_no);

            $this->put("/e-invoice/establishments/{$created->id}", [
                'establishment_no' => $testEstNo,
                'branch_name' => 'Updated Test Branch',
                'source_no' => 'ABCDEF1234',
                'city' => 'Kirkos',
                'woreda' => '4',
                'house_no' => 'ECA',
                'phone' => '251911223344',
                'email' => 'test@kaldisbunna.et',
                'registered_name' => 'KALDIS COFFEE PRIVATE LIMITED COMPANY',
                'start_date' => '2026-01-01',
                'end_date' => '',
                'note' => 'Updated note',
            ])->assertRedirect();

            $this->assertSame('Updated Test Branch', $created->fresh()->branch_name);

            foreach ([1, 2, 3, 4] as $slot) {
                $this->post('/e-invoice/files', [
                    'establishment_id' => $created->id,
                    'slot' => $slot,
                    'file' => UploadedFile::fake()->create("doc_{$slot}.pdf", 10, 'application/pdf'),
                ])->assertRedirect();
            }

            $files = EInvoiceFile::where('establishment_id', $created->id)->get();
            $this->assertCount(4, $files);

            $this->get("/e-invoice/files/{$files->first()->id}/download")->assertStatus(200);
            $this->delete("/e-invoice/files/{$files->first()->id}")->assertRedirect();
            $this->assertCount(3, EInvoiceFile::where('establishment_id', $created->id)->get());

            $this->post('/e-invoice/certificate-request/defaults', [
                'full_name' => 'Tihitena Ayele',
                'address' => 'Addis Ababa',
                'telephone' => '0911177440',
                'email' => 'Tihitena@kaldisbunna.et',
                'organization_name' => 'KALDIS COFFEE PRIVATE LIMITED COMPANY',
                'tin' => '0004346744',
            ])->assertRedirect();

            $this->delete("/e-invoice/establishments/{$created->id}")->assertRedirect();
            $this->assertSoftDeleted('einvoice_establishments', ['id' => $created->id]);

            $this->post("/e-invoice/establishments/{$created->id}/restore")->assertRedirect();
            $this->assertNull($created->fresh()->deleted_at);
        } finally {
            $estIds = EInvoiceEstablishment::withTrashed()->where('establishment_no', $testEstNo)->pluck('id');
            if ($estIds->isNotEmpty()) {
                EInvoiceFile::whereIn('establishment_id', $estIds)->delete();
                EInvoiceEstablishment::withTrashed()->whereIn('id', $estIds)->forceDelete();
            }
            if ($itStaff) {
                DB::table('model_has_roles')->where('model_id', $itStaff->id)->delete();
                $itStaff->delete();
            }
        }
    }
}
