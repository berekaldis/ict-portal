<?php

namespace App\Http\Controllers\Case;

use App\Http\Controllers\Controller;
use App\Models\CaseAssignee;
use App\Models\CaseSetting;
use App\Models\CaseType;
use App\Services\TelegramService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class CaseSettingController extends Controller
{
    /**
     * Default settings originating from legacy edit_request and case modules.
     */
    protected array $defaultSettings = [
        // 1. Edit & Void Requests Telegram Configuration
        'edit_request_telegram_bot_token' => '8485030522:AAFQrY-bzz15N1G_Xfen1zsrNPxNrPqf8k8',
        'edit_request_telegram_chat_id_admin' => '-1001502645326',
        'edit_request_telegram_chat_id_finance' => '-1003609053132',
        'edit_request_telegram_chat_id_fb' => '-1003821366530',
        'edit_request_telegram_chat_id_onhand_delete' => '-1002426639974',
        'edit_request_telegram_coordinator_chat_id' => '814523272',
        'edit_request_telegram_branch_managers_group_chat_id' => '1626288394',
        'edit_request_telegram_departments_group_chat_id' => '6492922880',

        // 2. Case Management Telegram Configuration
        'case_telegram_bot_token' => '8485030522:AAFQrY-bzz15N1G_Xfen1zsrNPxNrPqf8k8',
        'case_telegram_group_chat_id' => '-1001502645326',
        'case_notify_assignee_direct' => '1',

        // Legacy compatibility fallbacks
        'telegram_bot_token' => '8485030522:AAFQrY-bzz15N1G_Xfen1zsrNPxNrPqf8k8',
        'telegram_chat_id_admin' => '-1001502645326',
        'telegram_chat_id_finance' => '-1003609053132',
        'telegram_chat_id_fb' => '-1003821366530',
        'telegram_chat_id_onhand_delete' => '-1002426639974',

        // 3. General & Branding
        'company_name' => "Kaldi's Coffee ICT Portal",
        'company_phone' => '+251 11 661 6161',
        'support_email' => 'support.ict@kaldisbunna.et',
        'pension_logo' => '',
    ];

    public function index(): Response
    {
        $types = CaseType::orderBy('name')->get();
        $assignees = CaseAssignee::orderBy('name')->get();
        $savedSettings = CaseSetting::pluck('setting_value', 'setting_key')->toArray();

        // Merge defaults with saved settings
        $settings = array_merge($this->defaultSettings, $savedSettings);

        // Ensure legacy values are mirrored if not explicitly set in new separated keys
        if (empty($settings['edit_request_telegram_bot_token']) && !empty($settings['telegram_bot_token'])) {
            $settings['edit_request_telegram_bot_token'] = $settings['telegram_bot_token'];
        }
        if (empty($settings['case_telegram_bot_token']) && !empty($settings['telegram_bot_token'])) {
            $settings['case_telegram_bot_token'] = $settings['telegram_bot_token'];
        }
        if (empty($settings['case_telegram_group_chat_id']) && !empty($settings['telegram_chat_id_admin'])) {
            $settings['case_telegram_group_chat_id'] = $settings['telegram_chat_id_admin'];
        }

        return Inertia::render('cases/settings', [
            'types' => $types,
            'assignees' => $assignees,
            'settings' => $settings,
            'editTypes' => self::getEditTypes(),
            'voucherTypes' => self::getVoucherTypes(),
            'storeDepartments' => self::getStoreDepartments(),
        ]);
    }

    /**
     * Get configured Voucher Types for edit requests.
     */
    public static function getVoucherTypes(): array
    {
        $default = [
            'Store Issue Voucher',
            'Fresh Bazar Voucher',
            'Item Consumption Voucher',
            'Damage Return Voucher',
            'Cash Good Receiving Voucher',
            'Bank Deposit Voucher',
            'Branch Department Transfer Voucher',
            'Credit Good Receiving Voucher',
            'Internal Store Transfer Voucher',
            'Store Transfer Voucher',
            'Cash Sales Adjustment Voucher',
            'Motivation Voucher',
            'Customer Complaint Voucher',
            'Product Transfer Voucher',
        ];

        try {
            $val = DB::table('settings')->where('setting_key', 'voucher_types')->value('setting_value')
                ?? CaseSetting::get('voucher_types');

            if ($val) {
                $decoded = json_decode($val, true);
                if (is_array($decoded) && !empty($decoded)) {
                    return array_values(array_unique(array_filter(array_map('trim', $decoded))));
                }
            }
        } catch (\Throwable $e) {
            // fallback
        }

        return $default;
    }

    /**
     * Persist Voucher Types array to both settings and case_settings tables.
     */
    public static function saveVoucherTypes(array $items): void
    {
        $cleaned = array_values(array_unique(array_filter(array_map('trim', $items))));
        $json = json_encode($cleaned);

        try {
            DB::table('settings')->updateOrInsert(
                ['setting_key' => 'voucher_types'],
                ['setting_value' => $json]
            );
        } catch (\Throwable $e) {}

        try {
            CaseSetting::set('voucher_types', $json);
        } catch (\Throwable $e) {}
    }

    /**
     * Get configured Edit Types for edit requests.
     */
    public static function getEditTypes(): array
    {
        $default = [
            'Date Change',
            'Quantity and Price',
            'Quantity Only',
            'Price Only',
            'Supplier Name',
            'Incorrect Store Selection',
            'Incorrect Item Selection',
            'FS Number',
            'Item Only',
        ];

        try {
            $val = DB::table('settings')->where('setting_key', 'edit_types')->value('setting_value')
                ?? CaseSetting::get('edit_types');

            if ($val) {
                $decoded = json_decode($val, true);
                if (is_array($decoded) && !empty($decoded)) {
                    return array_values(array_unique(array_filter(array_map('trim', $decoded))));
                }
            }
        } catch (\Throwable $e) {
            // fallback
        }

        return $default;
    }

    /**
     * Get configured Store Departments for On Hand Delete requests.
     */
    public static function getStoreDepartments(): array
    {
        $default = [
            'Hot Beverage Store',
            'Bottled Beverage Store',
            'Pastry Store',
            'Food Store',
            'Juice Store',
            'Stuff Store',
            'Cup Store',
            'Ice Cream Store',
            'Coffee Roasted Store',
            'Milk Store',
            'Supply Store',
            'Stationery Store',
            'Cleaning Store',
            'Packing Material Store',
            'Spare Part Store',
            'Uniform Store',
            'Hot Kitchen',
            'Bottle & Can Bar',
            'Pastry',
            'Juice & Smoothie Bar',
            'Steward',
            'Ice Cream & Shake Bar',
            'Coffee Bar',
            'Super Market Store',
            'Staff Canteen',
        ];

        try {
            $val = DB::table('settings')->where('setting_key', 'store_departments')->value('setting_value')
                ?? CaseSetting::get('store_departments');

            if ($val) {
                $decoded = json_decode($val, true);
                if (is_array($decoded) && !empty($decoded)) {
                    return array_values(array_unique(array_filter(array_map('trim', $decoded))));
                }
            }
        } catch (\Throwable $e) {
            // fallback
        }

        return $default;
    }

    /**
     * Persist Edit Types array to both settings and case_settings tables.
     */
    public static function saveEditTypes(array $items): void
    {
        $cleaned = array_values(array_unique(array_filter(array_map('trim', $items))));
        $json = json_encode($cleaned);

        try {
            DB::table('settings')->updateOrInsert(
                ['setting_key' => 'edit_types'],
                ['setting_value' => $json]
            );
        } catch (\Throwable $e) {}

        try {
            CaseSetting::set('edit_types', $json);
        } catch (\Throwable $e) {}
    }

    /**
     * Persist Store Departments array to both settings and case_settings tables.
     */
    public static function saveStoreDepartments(array $items): void
    {
        $cleaned = array_values(array_unique(array_filter(array_map('trim', $items))));
        $json = json_encode($cleaned);

        try {
            DB::table('settings')->updateOrInsert(
                ['setting_key' => 'store_departments'],
                ['setting_value' => $json]
            );
        } catch (\Throwable $e) {}

        try {
            CaseSetting::set('store_departments', $json);
        } catch (\Throwable $e) {}
    }

    /**
     * Add a new Edit Type.
     */
    public function storeEditType(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'name' => 'required|string|max:100',
        ]);

        $name = trim($validated['name']);
        $current = self::getEditTypes();

        foreach ($current as $item) {
            if (strcasecmp($item, $name) === 0) {
                return back()->with('error', "Edit type '{$name}' already exists.");
            }
        }

        $current[] = $name;
        self::saveEditTypes($current);

        return back()->with('success', "Edit type '{$name}' added successfully.");
    }

    /**
     * Remove an Edit Type.
     */
    public function destroyEditType(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'name' => 'required|string|max:100',
        ]);

        $name = trim($validated['name']);
        $current = self::getEditTypes();

        $filtered = array_values(array_filter($current, fn ($item) => strcasecmp($item, $name) !== 0));

        self::saveEditTypes($filtered);

        return back()->with('success', "Edit type '{$name}' removed.");
    }

    /**
     * Add a new Voucher Type.
     */
    public function storeVoucherType(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'name' => 'required|string|max:100',
        ]);

        $name = trim($validated['name']);
        $current = self::getVoucherTypes();

        foreach ($current as $item) {
            if (strcasecmp($item, $name) === 0) {
                return back()->with('error', "Voucher type '{$name}' already exists.");
            }
        }

        $current[] = $name;
        self::saveVoucherTypes($current);

        return back()->with('success', "Voucher type '{$name}' added successfully.");
    }

    /**
     * Remove a Voucher Type.
     */
    public function destroyVoucherType(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'name' => 'required|string|max:100',
        ]);

        $name = trim($validated['name']);
        $current = self::getVoucherTypes();

        $filtered = array_values(array_filter($current, fn ($item) => strcasecmp($item, $name) !== 0));

        self::saveVoucherTypes($filtered);

        return back()->with('success', "Voucher type '{$name}' removed.");
    }

    /**
     * Add a new Store Department.
     */
    public function storeStoreDepartment(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'name' => 'required|string|max:100',
        ]);

        $name = trim($validated['name']);
        $current = self::getStoreDepartments();

        foreach ($current as $item) {
            if (strcasecmp($item, $name) === 0) {
                return back()->with('error', "Department store '{$name}' already exists.");
            }
        }

        $current[] = $name;
        self::saveStoreDepartments($current);

        return back()->with('success', "Department store '{$name}' added successfully.");
    }

    /**
     * Remove a Store Department.
     */
    public function destroyStoreDepartment(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'name' => 'required|string|max:100',
        ]);

        $name = trim($validated['name']);
        $current = self::getStoreDepartments();

        $filtered = array_values(array_filter($current, fn ($item) => strcasecmp($item, $name) !== 0));

        self::saveStoreDepartments($filtered);

        return back()->with('success', "Department store '{$name}' removed.");
    }

    public function update(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            // Edit Request settings
            'edit_request_telegram_bot_token' => 'nullable|string|max:255',
            'edit_request_telegram_chat_id_admin' => 'nullable|string|max:100',
            'edit_request_telegram_chat_id_finance' => 'nullable|string|max:100',
            'edit_request_telegram_chat_id_fb' => 'nullable|string|max:100',
            'edit_request_telegram_chat_id_onhand_delete' => 'nullable|string|max:100',
            'edit_request_telegram_coordinator_chat_id' => 'nullable|string|max:100',
            'edit_request_telegram_branch_managers_group_chat_id' => 'nullable|string|max:100',
            'edit_request_telegram_departments_group_chat_id' => 'nullable|string|max:100',

            // Case Management settings
            'case_telegram_bot_token' => 'nullable|string|max:255',
            'case_telegram_group_chat_id' => 'nullable|string|max:100',
            'case_notify_assignee_direct' => 'nullable|string|in:0,1',

            // General & Branding
            'company_name' => 'nullable|string|max:200',
            'company_phone' => 'nullable|string|max:100',
            'support_email' => 'nullable|email|max:150',
        ]);

        foreach ($validated as $key => $val) {
            CaseSetting::set($key, (string) ($val ?? ''));
        }

        // Also keep legacy keys in sync for backward compatibility
        if (isset($validated['edit_request_telegram_bot_token'])) {
            CaseSetting::set('telegram_bot_token', $validated['edit_request_telegram_bot_token']);
        }
        if (isset($validated['edit_request_telegram_chat_id_admin'])) {
            CaseSetting::set('telegram_chat_id_admin', $validated['edit_request_telegram_chat_id_admin']);
        }
        if (isset($validated['edit_request_telegram_chat_id_finance'])) {
            CaseSetting::set('telegram_chat_id_finance', $validated['edit_request_telegram_chat_id_finance']);
        }
        if (isset($validated['edit_request_telegram_chat_id_fb'])) {
            CaseSetting::set('telegram_chat_id_fb', $validated['edit_request_telegram_chat_id_fb']);
        }
        if (isset($validated['edit_request_telegram_chat_id_onhand_delete'])) {
            CaseSetting::set('telegram_chat_id_onhand_delete', $validated['edit_request_telegram_chat_id_onhand_delete']);
        }

        return back()->with('success', 'Separated Telegram and System configurations saved successfully.');
    }

    /**
     * Send an interactive test notification to confirm Telegram connectivity.
     */
    public function testTelegram(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'chat_id' => 'required|string',
            'channel_name' => 'nullable|string',
            'token_type' => 'nullable|string|in:edit_request,case',
        ]);

        $chatId = trim($validated['chat_id']);
        $channelName = $validated['channel_name'] ?? 'Target Channel';
        $tokenType = $validated['token_type'] ?? 'edit_request';
        $actor = $request->user()?->name ?? 'System Admin';
        $timestamp = now()->format('Y-m-d H:i:s');

        $token = ($tokenType === 'case')
            ? TelegramService::getCaseToken()
            : TelegramService::getEditRequestToken();

        $moduleLabel = ($tokenType === 'case') ? 'IT Case Management Bot' : 'Edit & Void Requests Bot';

        $message = "<b>🔔 TELEGRAM CONNECTION TEST</b>\n\n" .
            "<b>Module:</b> " . TelegramService::escape($moduleLabel) . "\n" .
            "<b>Channel:</b> " . TelegramService::escape($channelName) . "\n" .
            "<b>Chat ID:</b> <code>" . TelegramService::escape($chatId) . "</code>\n" .
            "<b>Initiated By:</b> " . TelegramService::escape($actor) . "\n" .
            "<b>Time:</b> {$timestamp}\n\n" .
            "✅ <i>If you received this message, this bot token is working and active!</i>";

        $success = TelegramService::sendMessage($chatId, $message, $token);

        if ($success) {
            return back()->with('success', "Test message delivered successfully to {$channelName} ({$chatId}) via {$moduleLabel}!");
        }

        return back()->with('error', "Failed to send test message to {$chatId}. Verify the Bot Token, Chat ID, and bot group membership.");
    }

    /**
     * Upload a custom logo for the Pension module.
     */
    public function uploadPensionLogo(Request $request): RedirectResponse
    {
        $request->validate([
            'pension_logo' => ['required', 'file', 'mimes:png,jpg,jpeg,webp,svg', 'max:2048'],
        ]);

        $file = $request->file('pension_logo');
        $dir = public_path('uploads/pension');
        if (!is_dir($dir)) {
            mkdir($dir, 0755, true);
        }

        // Remove any previous pension_logo.* files
        foreach (glob($dir . '/pension_logo.*') ?: [] as $oldFile) {
            @unlink($oldFile);
        }

        $ext = strtolower($file->getClientOriginalExtension() ?: 'png');
        $filename = 'pension_logo.' . $ext;
        $file->move($dir, $filename);

        $url = '/uploads/pension/' . $filename . '?v=' . time();
        CaseSetting::set('pension_logo', $url);

        return back()->with('success', 'Pension logo uploaded successfully.');
    }

    /**
     * Remove the custom Pension module logo.
     */
    public function destroyPensionLogo(): RedirectResponse
    {
        $dir = public_path('uploads/pension');
        foreach (glob($dir . '/pension_logo.*') ?: [] as $oldFile) {
            @unlink($oldFile);
        }

        CaseSetting::set('pension_logo', '');

        return back()->with('success', 'Pension logo removed.');
    }
}
