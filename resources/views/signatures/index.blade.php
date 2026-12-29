<!DOCTYPE html>
<html lang="en" class="light">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="csrf-token" content="{{ csrf_token() }}">
    <title>AI Signature Extractor</title>
    <script src="https://cdn.tailwindcss.com"></script>
    <script>
        tailwind.config = {
            darkMode: 'class',
            theme: {
                extend: {
                    colors: {
                        brand: {
                            50: '#eef2ff',
                            500: '#4f46e5',
                            600: '#4338ca',
                            700: '#3730a3',
                        }
                    }
                }
            }
        }
    </script>
    <style>
        .checkerboard {
            background-color: #ffffff;
            background-image:
                linear-gradient(45deg, #e5e7eb 25%, transparent 25%),
                linear-gradient(-45deg, #e5e7eb 25%, transparent 25%),
                linear-gradient(45deg, transparent 75%, #e5e7eb 75%),
                linear-gradient(-45deg, transparent 75%, #e5e7eb 75%);
            background-size: 16px 16px;
            background-position: 0 0, 0 8px, 8px -8px, -8px 0;
        }
        .dark .checkerboard {
            background-color: #1f2937;
            background-image:
                linear-gradient(45deg, #374151 25%, transparent 25%),
                linear-gradient(-45deg, #374151 25%, transparent 25%),
                linear-gradient(45deg, transparent 75%, #374151 75%),
                linear-gradient(-45deg, transparent 75%, #374151 75%);
        }
        #drawCanvas {
            touch-action: none;
        }
    </style>
</head>
<body class="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100 transition-colors duration-200">

    <!-- Main Content -->
    <main class="max-w-7xl mx-auto p-4 sm:p-6">
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">

            <!-- Left Workspace (6 cols) -->
            <section class="lg:col-span-6 flex flex-col gap-4">
                <!-- Mode Switcher Tabs -->
                <div class="grid grid-cols-2 gap-3">
                    <button id="tabDraw" type="button"
                        class="flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg font-medium text-sm border transition cursor-pointer bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800">
                        <span>✏️</span>
                        <span>Draw</span>
                    </button>
                    <button id="tabUpload" type="button"
                        class="flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg font-medium text-sm border transition cursor-pointer bg-indigo-600 border-indigo-600 text-white shadow-sm">
                        <span>📷</span>
                        <span>Upload</span>
                    </button>
                </div>

                <!-- Main Stage Card -->
                <div class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-sm overflow-hidden">
                    <!-- Upload Mode Panel -->
                    <div id="uploadPanel" class="p-4 sm:p-6">
                        <input id="fileInput" type="file" accept="image/*" class="hidden">

                        <div id="dropZone"
                            class="relative min-h-[340px] sm:min-h-[420px] rounded-lg border-2 border-dashed border-slate-200 dark:border-slate-700 hover:border-indigo-400 dark:hover:border-indigo-500 transition flex flex-col items-center justify-center text-center p-6 cursor-pointer bg-slate-50/50 dark:bg-slate-950/40">

                            <div id="uploadPlaceholder" class="flex flex-col items-center gap-3 max-w-sm">
                                <div class="w-14 h-14 rounded-full bg-indigo-50 dark:bg-indigo-950/70 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
                                    <svg class="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.75">
                                        <path stroke-linecap="round" stroke-linejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" />
                                    </svg>
                                </div>
                                <div>
                                    <p class="text-sm font-semibold text-slate-700 dark:text-slate-200">
                                        Click to upload or drag &amp; drop a signature photo
                                    </p>
                                    <p class="text-xs text-slate-500 dark:text-slate-400 mt-1">
                                        Supports JPG, PNG, WebP or mobile camera capture. Large photos are auto-compressed.
                                    </p>
                                </div>
                                <span class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-indigo-600 text-white text-xs font-medium shadow-sm">
                                    Choose Image
                                </span>
                            </div>

                            <div id="uploadedPreviewWrap" class="hidden w-full flex flex-col items-center gap-3">
                                <img id="uploadedImagePreview" alt="Uploaded signature"
                                    class="max-h-[380px] w-auto object-contain rounded-lg shadow-sm border border-slate-200 dark:border-slate-700 bg-white">
                                <p id="uploadMetaText" class="text-xs text-slate-500 dark:text-slate-400"></p>
                            </div>
                        </div>
                    </div>

                    <!-- Draw Mode Panel -->
                    <div id="drawPanel" class="hidden p-4 sm:p-6">
                        <div class="flex flex-wrap items-center justify-between gap-3 mb-3">
                            <div class="flex items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-300">
                                <span>Pen Color:</span>
                                <button type="button" data-pen="#0f172a" class="pen-color-btn w-6 h-6 rounded-full bg-slate-900 ring-2 ring-offset-2 ring-indigo-500 dark:ring-offset-slate-900" title="Black Pen"></button>
                                <button type="button" data-pen="#1d4ed8" class="pen-color-btn w-6 h-6 rounded-full bg-blue-700" title="Blue Pen"></button>
                            </div>
                            <div class="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
                                <label for="penSize">Thickness:</label>
                                <input id="penSize" type="range" min="2" max="8" value="3.5" step="0.5" class="w-24 accent-indigo-600">
                            </div>
                        </div>

                        <div class="rounded-lg border border-slate-200 dark:border-slate-700 bg-white overflow-hidden">
                            <canvas id="drawCanvas" class="w-full h-[340px] sm:h-[390px] block cursor-crosshair"></canvas>
                        </div>
                    </div>
                </div>

                <!-- Bottom Action Bar -->
                <div class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 sm:px-4 flex flex-wrap items-center justify-between gap-3 shadow-sm">
                    <div class="flex items-center gap-2.5">
                        <button id="openGalleryBtn" type="button"
                            class="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium shadow-sm transition cursor-pointer">
                            <span>📁</span>
                            <span>Open Gallery</span>
                        </button>
                        <button id="resetBtn" type="button"
                            class="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-sm font-medium transition cursor-pointer">
                            <span>🔄</span>
                            <span>Reset</span>
                        </button>
                    </div>

                    <button id="extractBtn" type="button"
                        class="inline-flex items-center gap-2 px-5 py-2 rounded-lg bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 text-white text-sm font-semibold shadow-sm transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed">
                        <span>✨</span>
                        <span id="extractBtnText">AI Extract</span>
                    </button>
                </div>
            </section>

            <!-- Right Sidebar (6 cols) -->
            <aside class="lg:col-span-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5 shadow-sm flex flex-col gap-4">
                <div>
                    <label for="employeeName" class="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
                        Employee Name
                    </label>
                    <input id="employeeName" type="text" maxlength="120" placeholder="Enter Name"
                        class="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 placeholder-slate-400 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500">
                </div>

                <div>
                    <div class="flex items-center justify-between mb-1.5">
                        <span class="text-sm font-medium text-slate-700 dark:text-slate-200">Final Preview</span>
                        <div class="flex items-center gap-1.5">
                            <span id="previewDimensions" class="text-[11px] text-slate-400 mr-1"></span>
                            <button id="zoomOutBtn" type="button" title="Zoom Out"
                                class="w-6 h-6 inline-flex items-center justify-center rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer">−</button>
                            <button id="zoomResetBtn" type="button" title="Reset Zoom (100%)"
                                class="px-1.5 h-6 inline-flex items-center justify-center rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-[11px] font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer">100%</button>
                            <button id="zoomInBtn" type="button" title="Zoom In"
                                class="w-6 h-6 inline-flex items-center justify-center rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer">+</button>
                        </div>
                    </div>
                    <div id="finalPreviewBox" class="checkerboard rounded-lg border-2 border-dashed border-slate-300 dark:border-slate-700 h-72 flex items-center justify-center p-3 overflow-auto">
                        <img id="finalPreviewImg" alt="Extracted signature preview" class="hidden max-h-full max-w-full object-contain transition-transform duration-150 origin-center">
                        <span id="finalPreviewEmpty" class="text-xs text-slate-400 dark:text-slate-500 text-center">
                            Extracted transparent PNG will appear here
                        </span>
                    </div>
                </div>

                <!-- Sensitivity control for uploaded photos -->
                <div id="sensitivityBox" class="bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 rounded-lg p-3">
                    <div class="flex items-center justify-between text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                        <span>Extraction Sensitivity</span>
                        <span id="sensitivityVal">Auto</span>
                    </div>
                    <input id="sensitivitySlider" type="range" min="-100" max="120" value="0" step="2"
                        class="w-full accent-indigo-600">
                </div>

                <!-- Signature Color control -->
                <div class="bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 rounded-lg p-3 space-y-2">
                    <div class="flex items-center justify-between text-xs font-medium text-slate-600 dark:text-slate-300">
                        <span>Signature Color</span>
                        <span id="signColorLabel" class="text-[11px] text-slate-500">Original</span>
                    </div>
                    <div class="flex flex-wrap items-center gap-2">
                        <button type="button" data-sign-color="original" data-label="Original"
                            class="sign-color-btn px-2.5 py-1 rounded-md text-xs font-medium border border-indigo-600 bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300 cursor-pointer">
                            Original
                        </button>
                        <button type="button" data-sign-color="#000000" data-label="Black" title="Black"
                            class="sign-color-btn w-6 h-6 rounded-full border border-slate-300 bg-black cursor-pointer"></button>
                        <button type="button" data-sign-color="#1e3a8a" data-label="Navy Blue" title="Navy Blue"
                            class="sign-color-btn w-6 h-6 rounded-full border border-slate-300 bg-blue-900 cursor-pointer"></button>
                        <button type="button" data-sign-color="#2563eb" data-label="Blue" title="Blue"
                            class="sign-color-btn w-6 h-6 rounded-full border border-slate-300 bg-blue-600 cursor-pointer"></button>
                        <button type="button" data-sign-color="#dc2626" data-label="Red" title="Red"
                            class="sign-color-btn w-6 h-6 rounded-full border border-slate-300 bg-red-600 cursor-pointer"></button>
                        <button type="button" data-sign-color="#15803d" data-label="Green" title="Green"
                            class="sign-color-btn w-6 h-6 rounded-full border border-slate-300 bg-green-700 cursor-pointer"></button>
                        <label class="inline-flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300 ml-auto cursor-pointer">
                            <span>Custom</span>
                            <input id="signColorPicker" type="color" value="#1e3a8a"
                                class="w-7 h-7 p-0 border border-slate-300 dark:border-slate-700 rounded cursor-pointer bg-transparent">
                        </label>
                    </div>
                </div>

                <!-- Mobile Optimization Tip Card -->
                <div class="rounded-lg bg-blue-50/80 dark:bg-blue-950/30 border-l-4 border-indigo-600 p-3.5 text-xs text-slate-700 dark:text-slate-300 space-y-1">
                    <p class="font-semibold text-indigo-800 dark:text-indigo-300 flex items-center gap-1.5">
                        <span>💡</span>
                        <span>Optimized for Mobile:</span>
                    </p>
                    <ul class="space-y-0.5 pl-1 text-slate-600 dark:text-slate-300">
                        <li>• Large photos are auto-compressed.</li>
                        <li>• Processing is now super fast.</li>
                        <li>• Use Blue/Black pen on White paper.</li>
                    </ul>
                </div>

                <!-- Download Button -->
                <div>
                    <button id="downloadDirectBtn" type="button" disabled
                        class="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold shadow-sm transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed">
                        <span>⬇️</span>
                        <span>Download PNG</span>
                    </button>
                </div>

                <p id="statusToast" class="hidden text-xs font-medium text-center px-3 py-2 rounded-lg"></p>
            </aside>
        </div>
    </main>

    <!-- Gallery Modal -->
    <div id="galleryModal" class="hidden fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
        <div class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl w-full max-w-4xl max-h-[85vh] flex flex-col overflow-hidden">
            <div class="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
                <div class="flex items-center gap-2">
                    <span class="text-lg">📁</span>
                    <h2 class="text-base font-bold text-slate-800 dark:text-slate-100">Saved Signatures Gallery</h2>
                    <span id="galleryCount" class="text-xs px-2 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 font-medium">0</span>
                </div>
                <div class="flex items-center gap-2">
                    <input id="gallerySearch" type="search" placeholder="Search employee..."
                        class="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500">
                    <button id="closeGalleryBtn" type="button"
                        class="w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer">
                        ✕
                    </button>
                </div>
            </div>

            <div id="galleryBody" class="p-5 overflow-y-auto flex-1">
                <div id="galleryGrid" class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4"></div>
                <div id="galleryEmpty" class="hidden py-14 text-center text-sm text-slate-500 dark:text-slate-400">
                    No saved signatures found yet. Extract and save a signature to see it here.
                </div>
            </div>
        </div>
    </div>

    <script>
        (() => {
            const csrfToken = document.querySelector('meta[name="csrf-token"]').content;

            // Theme toggle
            const htmlEl = document.documentElement;
            const savedTheme = localStorage.getItem('sig_theme');
            if (savedTheme === 'dark') htmlEl.classList.add('dark');
            document.getElementById('themeToggle')?.addEventListener('click', () => {
                htmlEl.classList.toggle('dark');
                localStorage.setItem('sig_theme', htmlEl.classList.contains('dark') ? 'dark' : 'light');
            });

            // State
            let activeMode = 'upload'; // 'upload' | 'draw'
            let compressedSourceCanvas = null;
            let extractedPngDataUrl = null;

            // Elements
            const tabDraw = document.getElementById('tabDraw');
            const tabUpload = document.getElementById('tabUpload');
            const uploadPanel = document.getElementById('uploadPanel');
            const drawPanel = document.getElementById('drawPanel');
            const sensitivityBox = document.getElementById('sensitivityBox');
            const sensitivitySlider = document.getElementById('sensitivitySlider');
            const sensitivityVal = document.getElementById('sensitivityVal');

            const fileInput = document.getElementById('fileInput');
            const dropZone = document.getElementById('dropZone');
            const uploadPlaceholder = document.getElementById('uploadPlaceholder');
            const uploadedPreviewWrap = document.getElementById('uploadedPreviewWrap');
            const uploadedImagePreview = document.getElementById('uploadedImagePreview');
            const uploadMetaText = document.getElementById('uploadMetaText');

            const drawCanvas = document.getElementById('drawCanvas');
            const drawCtx = drawCanvas.getContext('2d');
            const penSizeInput = document.getElementById('penSize');
            let penColor = '#0f172a';
            let isDrawing = false;
            let hasDrawn = false;
            let lastPt = null;

            const finalPreviewImg = document.getElementById('finalPreviewImg');
            const finalPreviewEmpty = document.getElementById('finalPreviewEmpty');
            const previewDimensions = document.getElementById('previewDimensions');
            const employeeNameInput = document.getElementById('employeeName');
            const signaturesBaseUrl = @json(url('/signatures'));
            const signaturesStoreUrl = @json(route('signatures.store'));
            const signaturesListUrl = @json(route('signatures.list'));

            const extractBtn = document.getElementById('extractBtn');
            const resetBtn = document.getElementById('resetBtn');
            const saveBtn = document.getElementById('saveBtn');
            const downloadDirectBtn = document.getElementById('downloadDirectBtn');
            const statusToast = document.getElementById('statusToast');

            const galleryModal = document.getElementById('galleryModal');
            const openGalleryBtn = document.getElementById('openGalleryBtn');
            const closeGalleryBtn = document.getElementById('closeGalleryBtn');
            const galleryGrid = document.getElementById('galleryGrid');
            const galleryEmpty = document.getElementById('galleryEmpty');
            const galleryCount = document.getElementById('galleryCount');
            const gallerySearch = document.getElementById('gallerySearch');

            function showToast(msg, type = 'success') {
                statusToast.textContent = msg;
                statusToast.className = 'text-xs font-medium text-center px-3 py-2 rounded-lg ' +
                    (type === 'error'
                        ? 'bg-red-50 text-red-700 dark:bg-red-950/50 dark:text-red-300'
                        : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300');
                statusToast.classList.remove('hidden');
                clearTimeout(showToast._timer);
                showToast._timer = setTimeout(() => statusToast.classList.add('hidden'), 4000);
            }

            function setMode(mode) {
                activeMode = mode;
                const activeCls = 'bg-indigo-600 border-indigo-600 text-white shadow-sm';
                const inactiveCls = 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800';

                if (mode === 'draw') {
                    tabDraw.className = `flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg font-medium text-sm border transition cursor-pointer ${activeCls}`;
                    tabUpload.className = `flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg font-medium text-sm border transition cursor-pointer ${inactiveCls}`;
                    drawPanel.classList.remove('hidden');
                    uploadPanel.classList.add('hidden');
                    sensitivityBox.classList.add('hidden');
                    resizeDrawCanvas();
                } else {
                    tabUpload.className = `flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg font-medium text-sm border transition cursor-pointer ${activeCls}`;
                    tabDraw.className = `flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg font-medium text-sm border transition cursor-pointer ${inactiveCls}`;
                    uploadPanel.classList.remove('hidden');
                    drawPanel.classList.add('hidden');
                    sensitivityBox.classList.remove('hidden');
                }
            }

            tabDraw.addEventListener('click', () => setMode('draw'));
            tabUpload.addEventListener('click', () => setMode('upload'));

            // Drawing Canvas Setup
            function resizeDrawCanvas() {
                const rect = drawCanvas.getBoundingClientRect();
                if (!rect.width || !rect.height) return;
                if (drawCanvas.width === Math.round(rect.width) && drawCanvas.height === Math.round(rect.height)) return;

                // Preserve existing drawing if resizing
                const temp = document.createElement('canvas');
                temp.width = drawCanvas.width;
                temp.height = drawCanvas.height;
                if (hasDrawn) temp.getContext('2d').drawImage(drawCanvas, 0, 0);

                drawCanvas.width = Math.round(rect.width);
                drawCanvas.height = Math.round(rect.height);
                if (hasDrawn && temp.width > 0) {
                    drawCtx.drawImage(temp, 0, 0, drawCanvas.width, drawCanvas.height);
                }
            }

            window.addEventListener('resize', () => {
                if (activeMode === 'draw') resizeDrawCanvas();
            });

            document.querySelectorAll('.pen-color-btn').forEach(btn => {
                btn.addEventListener('click', () => {
                    penColor = btn.dataset.pen;
                    document.querySelectorAll('.pen-color-btn').forEach(b => b.classList.remove('ring-2', 'ring-offset-2', 'ring-indigo-500', 'dark:ring-offset-slate-900'));
                    btn.classList.add('ring-2', 'ring-offset-2', 'ring-indigo-500', 'dark:ring-offset-slate-900');
                });
            });

            function getPointerPos(e) {
                const rect = drawCanvas.getBoundingClientRect();
                const clientX = e.touches ? e.touches[0].clientX : e.clientX;
                const clientY = e.touches ? e.touches[0].clientY : e.clientY;
                return {
                    x: (clientX - rect.left) * (drawCanvas.width / rect.width),
                    y: (clientY - rect.top) * (drawCanvas.height / rect.height),
                };
            }

            function startDraw(e) {
                e.preventDefault();
                isDrawing = true;
                hasDrawn = true;
                lastPt = getPointerPos(e);
                drawCtx.beginPath();
                drawCtx.arc(lastPt.x, lastPt.y, parseFloat(penSizeInput.value) / 2, 0, Math.PI * 2);
                drawCtx.fillStyle = penColor;
                drawCtx.fill();
            }

            function moveDraw(e) {
                if (!isDrawing) return;
                e.preventDefault();
                const pt = getPointerPos(e);
                drawCtx.beginPath();
                drawCtx.moveTo(lastPt.x, lastPt.y);
                drawCtx.lineTo(pt.x, pt.y);
                drawCtx.strokeStyle = penColor;
                drawCtx.lineWidth = parseFloat(penSizeInput.value);
                drawCtx.lineCap = 'round';
                drawCtx.lineJoin = 'round';
                drawCtx.stroke();
                lastPt = pt;
            }

            function endDraw() {
                isDrawing = false;
                lastPt = null;
            }

            drawCanvas.addEventListener('mousedown', startDraw);
            drawCanvas.addEventListener('mousemove', moveDraw);
            window.addEventListener('mouseup', endDraw);
            drawCanvas.addEventListener('touchstart', startDraw, { passive: false });
            drawCanvas.addEventListener('touchmove', moveDraw, { passive: false });
            window.addEventListener('touchend', endDraw);

            // Upload & Auto-Compress
            dropZone.addEventListener('click', () => fileInput.click());
            dropZone.addEventListener('dragover', (e) => {
                e.preventDefault();
                dropZone.classList.add('border-indigo-500', 'bg-indigo-50/40');
            });
            dropZone.addEventListener('dragleave', () => {
                dropZone.classList.remove('border-indigo-500', 'bg-indigo-50/40');
            });
            dropZone.addEventListener('drop', (e) => {
                e.preventDefault();
                dropZone.classList.remove('border-indigo-500', 'bg-indigo-50/40');
                if (e.dataTransfer.files[0]) handleImageFile(e.dataTransfer.files[0]);
            });
            fileInput.addEventListener('change', () => {
                if (fileInput.files[0]) handleImageFile(fileInput.files[0]);
            });

            function handleImageFile(file) {
                if (!file.type.startsWith('image/')) {
                    showToast('Please select a valid image file.', 'error');
                    return;
                }
                const reader = new FileReader();
                reader.onload = (ev) => {
                    const img = new Image();
                    img.onload = () => {
                        const maxDim = 1600;
                        let w = img.naturalWidth;
                        let h = img.naturalHeight;
                        if (w > maxDim || h > maxDim) {
                            const ratio = Math.min(maxDim / w, maxDim / h);
                            w = Math.round(w * ratio);
                            h = Math.round(h * ratio);
                        }
                        const canvas = document.createElement('canvas');
                        canvas.width = w;
                        canvas.height = h;
                        canvas.getContext('2d').drawImage(img, 0, 0, w, h);
                        compressedSourceCanvas = canvas;

                        uploadedImagePreview.src = canvas.toDataURL('image/jpeg', 0.9);
                        uploadMetaText.textContent = `${file.name} • Auto-compressed to ${w}×${h}px`;
                        uploadPlaceholder.classList.add('hidden');
                        uploadedPreviewWrap.classList.remove('hidden');

                        // Auto-extract immediately for instant UX
                        runExtraction();
                    };
                    img.src = ev.target.result;
                };
                reader.readAsDataURL(file);
            }

            let previewZoom = 1;
            const zoomOutBtn = document.getElementById('zoomOutBtn');
            const zoomResetBtn = document.getElementById('zoomResetBtn');
            const zoomInBtn = document.getElementById('zoomInBtn');
            const finalPreviewBox = document.getElementById('finalPreviewBox');

            function applyPreviewZoom(nextZoom) {
                previewZoom = Math.max(0.25, Math.min(4, Math.round(nextZoom * 100) / 100));
                zoomResetBtn.textContent = `${Math.round(previewZoom * 100)}%`;
                finalPreviewImg.style.transform = `scale(${previewZoom})`;
            }

            zoomOutBtn.addEventListener('click', () => applyPreviewZoom(previewZoom - 0.25));
            zoomInBtn.addEventListener('click', () => applyPreviewZoom(previewZoom + 0.25));
            zoomResetBtn.addEventListener('click', () => applyPreviewZoom(1));
            finalPreviewBox.addEventListener('wheel', (e) => {
                if (finalPreviewImg.classList.contains('hidden')) return;
                e.preventDefault();
                applyPreviewZoom(previewZoom + (e.deltaY < 0 ? 0.25 : -0.25));
            }, { passive: false });

            let selectedSignColor = 'original';
            const signColorLabel = document.getElementById('signColorLabel');
            const signColorPicker = document.getElementById('signColorPicker');
            const signColorBtns = document.querySelectorAll('.sign-color-btn');

            function updateColorButtons(activeColor, labelText) {
                selectedSignColor = activeColor;
                signColorLabel.textContent = labelText;
                signColorBtns.forEach((btn) => {
                    const isMatch = btn.dataset.signColor === activeColor;
                    btn.classList.toggle('ring-2', isMatch);
                    btn.classList.toggle('ring-indigo-600', isMatch);
                    btn.classList.toggle('ring-offset-1', isMatch);
                });
                if ((activeMode === 'upload' && compressedSourceCanvas) || (activeMode === 'draw' && hasDrawn)) {
                    runExtraction();
                }
            }

            signColorBtns.forEach((btn) => {
                btn.addEventListener('click', () => {
                    const col = btn.dataset.signColor;
                    if (col !== 'original') {
                        signColorPicker.value = col;
                    }
                    updateColorButtons(col, btn.dataset.label || col);
                });
            });

            signColorPicker.addEventListener('input', (e) => {
                updateColorButtons(e.target.value, e.target.value.toUpperCase());
            });

            // Sensitivity slider live re-extract
            sensitivitySlider.addEventListener('input', () => {
                const v = parseInt(sensitivitySlider.value, 10);
                sensitivityVal.textContent = v === 0 ? 'Auto' : (v > 0 ? `+${v}` : `${v}`);
                if (activeMode === 'upload' && compressedSourceCanvas) {
                    runExtraction();
                }
            });

            // Fast Signature Extraction (Adaptive Background Removal + Auto-Crop)
            function cropTransparentCanvas(sourceCanvas, padding = 16) {
                const ctx = sourceCanvas.getContext('2d');
                const { width, height } = sourceCanvas;
                const data = ctx.getImageData(0, 0, width, height).data;

                let minX = width, minY = height, maxX = -1, maxY = -1;
                for (let y = 0; y < height; y++) {
                    for (let x = 0; x < width; x++) {
                        const alpha = data[(y * width + x) * 4 + 3];
                        if (alpha > 10) {
                            if (x < minX) minX = x;
                            if (x > maxX) maxX = x;
                            if (y < minY) minY = y;
                            if (y > maxY) maxY = y;
                        }
                    }
                }

                if (maxX < minX || maxY < minY) return null;

                const cropW = maxX - minX + 1;
                const cropH = maxY - minY + 1;
                const out = document.createElement('canvas');
                out.width = cropW + padding * 2;
                out.height = cropH + padding * 2;
                out.getContext('2d').drawImage(
                    sourceCanvas,
                    minX, minY, cropW, cropH,
                    padding, padding, cropW, cropH
                );
                return out;
            }

            function extractFromPhoto(sourceCanvas, sensitivityOffset = 0) {
                const w = sourceCanvas.width;
                const h = sourceCanvas.height;
                const work = document.createElement('canvas');
                work.width = w;
                work.height = h;
                const ctx = work.getContext('2d');
                ctx.drawImage(sourceCanvas, 0, 0);

                const imgData = ctx.getImageData(0, 0, w, h);
                const d = imgData.data;

                // Estimate paper background luminance using 75th percentile of sampled pixels
                const samples = [];
                const step = Math.max(1, Math.floor((w * h) / 8000));
                for (let i = 0; i < d.length; i += 4 * step) {
                    const lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
                    samples.push(lum);
                }
                samples.sort((a, b) => a - b);
                const bgLum = samples[Math.floor(samples.length * 0.75)] || 230;
                const threshold = Math.max(20, Math.min(252, bgLum - 38 + sensitivityOffset));
                const softRange = 28;

                for (let i = 0; i < d.length; i += 4) {
                    const r = d[i], g = d[i + 1], b = d[i + 2];
                    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
                    const maxC = Math.max(r, g, b);
                    const minC = Math.min(r, g, b);
                    const chroma = maxC - minC;

                    // Ink is either darker than threshold OR strongly colored (e.g. blue pen)
                    const effectiveLum = lum - chroma * 0.45;

                    if (effectiveLum >= threshold) {
                        d[i + 3] = 0;
                    } else if (effectiveLum >= threshold - softRange) {
                        const t = (threshold - effectiveLum) / softRange;
                        d[i + 3] = Math.round(t * 255);
                        // Darken faint edges slightly for crispness
                        d[i] = Math.max(0, Math.round(r * 0.85));
                        d[i + 1] = Math.max(0, Math.round(g * 0.85));
                        d[i + 2] = Math.max(0, Math.round(b * 0.85));
                    } else {
                        d[i + 3] = 255;
                        // Boost ink contrast cleanly
                        d[i] = Math.max(0, Math.round(r * 0.8));
                        d[i + 1] = Math.max(0, Math.round(g * 0.8));
                        d[i + 2] = Math.max(0, Math.round(b * 0.8));
                    }
                }

                ctx.putImageData(imgData, 0, 0);
                return cropTransparentCanvas(work, 16);
            }

            function recolorCanvas(sourceCanvas, hexColor) {
                if (!hexColor || hexColor === 'original') return sourceCanvas;
                const hex = hexColor.replace('#', '');
                if (hex.length !== 6) return sourceCanvas;
                const tr = parseInt(hex.substring(0, 2), 16);
                const tg = parseInt(hex.substring(2, 4), 16);
                const tb = parseInt(hex.substring(4, 6), 16);

                const ctx = sourceCanvas.getContext('2d');
                const imgData = ctx.getImageData(0, 0, sourceCanvas.width, sourceCanvas.height);
                const d = imgData.data;
                for (let i = 0; i < d.length; i += 4) {
                    if (d[i + 3] > 0) {
                        d[i] = tr;
                        d[i + 1] = tg;
                        d[i + 2] = tb;
                    }
                }
                ctx.putImageData(imgData, 0, 0);
                return sourceCanvas;
            }

            function runExtraction() {
                let cropped = null;
                if (activeMode === 'draw') {
                    if (!hasDrawn) {
                        showToast('Please draw a signature first.', 'error');
                        return;
                    }
                    cropped = cropTransparentCanvas(drawCanvas, 16);
                } else {
                    if (!compressedSourceCanvas) {
                        showToast('Please upload a signature photo first.', 'error');
                        return;
                    }
                    const offset = parseInt(sensitivitySlider.value, 10) || 0;
                    cropped = extractFromPhoto(compressedSourceCanvas, offset);
                }

                if (!cropped) {
                    showToast('No signature strokes detected. Try adjusting sensitivity.', 'error');
                    return;
                }

                recolorCanvas(cropped, selectedSignColor);

                extractedPngDataUrl = cropped.toDataURL('image/png');
                finalPreviewImg.src = extractedPngDataUrl;
                finalPreviewImg.classList.remove('hidden');
                finalPreviewEmpty.classList.add('hidden');
                previewDimensions.textContent = `${cropped.width}×${cropped.height}px`;
                downloadDirectBtn.disabled = false;
            }

            extractBtn.addEventListener('click', runExtraction);

            downloadDirectBtn.addEventListener('click', () => {
                if (!extractedPngDataUrl) {
                    showToast('Please extract a signature first.', 'error');
                    return;
                }
                const rawName = employeeNameInput.value.trim();
                const slug = rawName
                    ? rawName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
                    : 'signature';
                const a = document.createElement('a');
                a.href = extractedPngDataUrl;
                a.download = `${slug || 'signature'}-signature.png`;
                document.body.appendChild(a);
                a.click();
                a.remove();
            });

            // Reset
            resetBtn.addEventListener('click', () => {
                compressedSourceCanvas = null;
                extractedPngDataUrl = null;
                fileInput.value = '';
                uploadPlaceholder.classList.remove('hidden');
                uploadedPreviewWrap.classList.add('hidden');
                uploadedImagePreview.src = '';
                uploadMetaText.textContent = '';

                drawCtx.clearRect(0, 0, drawCanvas.width, drawCanvas.height);
                hasDrawn = false;

                finalPreviewImg.src = '';
                finalPreviewImg.classList.add('hidden');
                finalPreviewEmpty.classList.remove('hidden');
                previewDimensions.textContent = '';
                downloadDirectBtn.disabled = true;
                sensitivitySlider.value = 0;
                sensitivityVal.textContent = 'Auto';
                statusToast.classList.add('hidden');
            });

            // Gallery Modal
            async function loadGallery(query = '') {
                const url = query ? `${signaturesListUrl}?q=${encodeURIComponent(query)}` : signaturesListUrl;
                const res = await fetch(url, { headers: { 'Accept': 'application/json' } });
                const data = await res.json();
                const items = data.signatures || [];

                galleryCount.textContent = items.length;
                galleryGrid.innerHTML = '';

                if (items.length === 0) {
                    galleryEmpty.classList.remove('hidden');
                    return;
                }
                galleryEmpty.classList.add('hidden');

                items.forEach(sig => {
                    const card = document.createElement('div');
                    card.className = 'border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden bg-white dark:bg-slate-950 flex flex-col';
                    card.innerHTML = `
                        <div class="checkerboard h-32 p-3 flex items-center justify-center border-b border-slate-200 dark:border-slate-800">
                            <img src="${sig.url}" alt="${escapeHtml(sig.employee_name)}" class="max-h-full max-w-full object-contain">
                        </div>
                        <div class="p-3 flex flex-col gap-2">
                            <div class="flex items-start justify-between gap-2">
                                <div>
                                    <p class="font-semibold text-sm text-slate-800 dark:text-slate-100 truncate">${escapeHtml(sig.employee_name)}</p>
                                    <p class="text-[11px] text-slate-400">${sig.created_at_human || ''}</p>
                                </div>
                                <span class="text-[10px] uppercase font-semibold px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                                    ${escapeHtml(sig.source_type)}
                                </span>
                            </div>
                            <div class="flex items-center gap-2 pt-1">
                                <a href="${sig.download_url}"
                                    class="flex-1 text-center py-1.5 px-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-medium transition">
                                    Download PNG
                                </a>
                                <button type="button" data-delete="${sig.id}"
                                    class="py-1.5 px-2.5 rounded-lg border border-red-200 dark:border-red-900/60 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 text-xs font-medium transition cursor-pointer">
                                    Delete
                                </button>
                            </div>
                        </div>
                    `;
                    card.querySelector('[data-delete]').addEventListener('click', async () => {
                        await fetch(`${signaturesBaseUrl}/${sig.id}`, {
                            method: 'DELETE',
                            headers: { 'X-CSRF-TOKEN': csrfToken, 'Accept': 'application/json' },
                        });
                        loadGallery(gallerySearch.value.trim());
                    });
                    galleryGrid.appendChild(card);
                });
            }

            function escapeHtml(str) {
                return String(str).replace(/[&<>"']/g, s => ({
                    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
                }[s]));
            }

            openGalleryBtn.addEventListener('click', () => {
                galleryModal.classList.remove('hidden');
                loadGallery(gallerySearch.value.trim());
            });
            closeGalleryBtn.addEventListener('click', () => galleryModal.classList.add('hidden'));
            galleryModal.addEventListener('click', (e) => {
                if (e.target === galleryModal) galleryModal.classList.add('hidden');
            });

            let searchTimer;
            gallerySearch.addEventListener('input', () => {
                clearTimeout(searchTimer);
                searchTimer = setTimeout(() => loadGallery(gallerySearch.value.trim()), 250);
            });
        })();
    </script>
</body>
</html>
