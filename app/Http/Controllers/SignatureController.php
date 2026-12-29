<?php

namespace App\Http\Controllers;

use App\Models\Signature;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\View\View;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class SignatureController extends Controller
{
    /**
     * Render the Inertia wrapper page inside the main portal layout.
     */
    public function page(): Response
    {
        return Inertia::render('signatures/index');
    }

    /**
     * Render the AI Signature Extractor workspace.
     */
    public function index(): View
    {
        return view('signatures.index');
    }

    /**
     * List saved signatures for the gallery.
     */
    public function list(Request $request): JsonResponse
    {
        $query = Signature::query()->latest();

        if ($search = trim((string) $request->query('q', ''))) {
            $query->where('employee_name', 'like', "%{$search}%");
        }

        $signatures = $query->get()->map(fn (Signature $signature) => [
            'id' => $signature->id,
            'employee_name' => $signature->employee_name,
            'source_type' => $signature->source_type,
            'file_size' => $signature->file_size,
            'url' => $signature->url,
            'download_url' => route('signatures.download', $signature),
            'created_at' => $signature->created_at?->toIso8601String(),
            'created_at_human' => $signature->created_at?->diffForHumans(),
        ]);

        return response()->json([
            'signatures' => $signatures,
        ]);
    }

    /**
     * Store an extracted signature PNG in Laravel public storage and database.
     */
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'employee_name' => ['required', 'string', 'max:120'],
            'image_data' => ['required', 'string'],
            'source_type' => ['nullable', 'in:draw,upload'],
        ]);

        $imageData = $validated['image_data'];
        if (! str_starts_with($imageData, 'data:image/png;base64,')) {
            return response()->json([
                'message' => 'Invalid signature image format. Expected PNG data URL.',
            ], 422);
        }

        $encoded = substr($imageData, strlen('data:image/png;base64,'));
        $binary = base64_decode($encoded, true);

        if ($binary === false || strlen($binary) < 64) {
            return response()->json([
                'message' => 'Corrupted or empty signature image data.',
            ], 422);
        }

        // Verify PNG magic bytes (\x89PNG\r\n\x1a\n)
        if (substr($binary, 0, 8) !== "\x89PNG\r\n\x1a\n") {
            return response()->json([
                'message' => 'Uploaded data is not a valid PNG image.',
            ], 422);
        }

        $slug = Str::slug($validated['employee_name']) ?: 'signature';
        $filename = sprintf(
            'signatures/%s-%s-%s.png',
            $slug,
            now()->format('YmdHis'),
            Str::lower(Str::random(5))
        );

        Storage::disk('public')->put($filename, $binary);

        $signature = Signature::create([
            'employee_name' => trim($validated['employee_name']),
            'file_path' => $filename,
            'source_type' => $validated['source_type'] ?? 'upload',
            'mime_type' => 'image/png',
            'file_size' => strlen($binary),
        ]);

        return response()->json([
            'message' => 'Signature saved successfully.',
            'signature' => [
                'id' => $signature->id,
                'employee_name' => $signature->employee_name,
                'source_type' => $signature->source_type,
                'file_size' => $signature->file_size,
                'url' => $signature->url,
                'download_url' => route('signatures.download', $signature),
                'created_at' => $signature->created_at?->toIso8601String(),
                'created_at_human' => $signature->created_at?->diffForHumans(),
            ],
        ], 201);
    }

    /**
     * Download a saved signature PNG.
     */
    public function download(Signature $signature): StreamedResponse
    {
        abort_unless(Storage::disk('public')->exists($signature->file_path), 404);

        $downloadName = (Str::slug($signature->employee_name) ?: 'signature') . '-signature.png';

        return Storage::disk('public')->download($signature->file_path, $downloadName);
    }

    /**
     * Delete a saved signature and its stored file.
     */
    public function destroy(Signature $signature): JsonResponse
    {
        if (Storage::disk('public')->exists($signature->file_path)) {
            Storage::disk('public')->delete($signature->file_path);
        }

        $signature->delete();

        return response()->json([
            'deleted' => true,
        ]);
    }
}
