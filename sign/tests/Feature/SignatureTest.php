<?php

namespace Tests\Feature;

use App\Models\Signature;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class SignatureTest extends TestCase
{
    use RefreshDatabase;

    private function samplePngDataUrl(): string
    {
        // Minimal valid 1x1 transparent PNG
        $base64 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=';

        return 'data:image/png;base64,' . $base64;
    }

    public function test_home_page_renders_ai_signature_extractor(): void
    {
        $response = $this->get('/');

        $response->assertStatus(200);
        $response->assertSee('AI Signature Extractor');
        $response->assertSee('Employee Name');
    }

    public function test_can_store_list_download_and_delete_signature(): void
    {
        Storage::fake('public');

        $storeResponse = $this->postJson('/signatures', [
            'employee_name' => 'Jane Doe',
            'image_data' => $this->samplePngDataUrl(),
            'source_type' => 'upload',
        ]);

        $storeResponse->assertCreated()
            ->assertJsonPath('signature.employee_name', 'Jane Doe')
            ->assertJsonPath('signature.source_type', 'upload');

        $signature = Signature::firstOrFail();
        Storage::disk('public')->assertExists($signature->file_path);

        // List & search
        $this->getJson('/signatures?q=Jane')
            ->assertOk()
            ->assertJsonCount(1, 'signatures');

        $this->getJson('/signatures?q=Nobody')
            ->assertOk()
            ->assertJsonCount(0, 'signatures');

        // Download
        $this->get("/signatures/{$signature->id}/download")
            ->assertOk();

        // Delete
        $this->deleteJson("/signatures/{$signature->id}")
            ->assertOk()
            ->assertJson(['deleted' => true]);

        Storage::disk('public')->assertMissing($signature->file_path);
        $this->assertDatabaseCount('signatures', 0);
    }

    public function test_store_rejects_invalid_image_data(): void
    {
        Storage::fake('public');

        $this->postJson('/signatures', [
            'employee_name' => 'Jane Doe',
            'image_data' => 'not-a-valid-png',
        ])->assertStatus(422);
    }
}
