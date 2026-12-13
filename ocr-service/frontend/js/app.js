// OCR Web Application - Pure Vanilla JavaScript

document.addEventListener('DOMContentLoaded', () => {
    // DOM Elements
    const dropZone = document.getElementById('dropZone');
    const fileInput = document.getElementById('fileInput');
    const selectFileBtn = document.getElementById('selectFileBtn');
    const fileInfo = document.getElementById('fileInfo');
    const fileName = document.getElementById('fileName');
    const fileSize = document.getElementById('fileSize');
    const removeFileBtn = document.getElementById('removeFileBtn');
    const ocrForm = document.getElementById('ocrForm');
    const submitBtn = document.getElementById('submitBtn');
    const langSelect = document.getElementById('langSelect');
    const detCheckbox = document.getElementById('detCheckbox');
    const recCheckbox = document.getElementById('recCheckbox');
    const clsCheckbox = document.getElementById('clsCheckbox');
    const pageRangeInput = document.getElementById('pageRangeInput');
    const gpuStatusBadge = document.getElementById('gpuStatusBadge');

    const emptyState = document.getElementById('emptyState');
    const loadingState = document.getElementById('loadingState');
    const resultsContainer = document.getElementById('resultsContainer');
    const errorAlert = document.getElementById('errorAlert');
    const errorMessage = document.getElementById('errorMessage');

    const statPages = document.getElementById('statPages');
    const statBlocks = document.getElementById('statBlocks');
    const statConfidence = document.getElementById('statConfidence');
    const statTime = document.getElementById('statTime');

    const ocrCanvas = document.getElementById('ocrCanvas');
    const canvasContainer = document.getElementById('canvasContainer');
    const boxTooltip = document.getElementById('boxTooltip');
    const prevPageBtn = document.getElementById('prevPageBtn');
    const nextPageBtn = document.getElementById('nextPageBtn');
    const pageIndicator = document.getElementById('pageIndicator');

    const tabTextBtn = document.getElementById('tabTextBtn');
    const tabJsonBtn = document.getElementById('tabJsonBtn');
    const tabBlocksBtn = document.getElementById('tabBlocksBtn');
    const tabText = document.getElementById('tabText');
    const tabJson = document.getElementById('tabJson');
    const tabBlocks = document.getElementById('tabBlocks');

    const textOutput = document.getElementById('textOutput');
    const copyTextBtn = document.getElementById('copyTextBtn');
    const jsonOutput = document.getElementById('jsonOutput');
    const copyJsonBtn = document.getElementById('copyJsonBtn');
    const downloadJsonBtn = document.getElementById('downloadJsonBtn');
    const blocksTableBody = document.getElementById('blocksTableBody');

    // App State
    let selectedFile = null;
    let ocrResultData = null;
    let currentPageIndex = 0;
    let currentImage = new Image();
    let isDrawing = false;
    let hoveredBlock = null;

    // Check backend health on load
    checkHealth();

    async function checkHealth() {
        try {
            const res = await fetch('/api/v1/health');
            if (res.ok) {
                const data = await res.json();
                if (data.device === 'gpu' || data.cuda_available) {
                    gpuStatusBadge.textContent = '🟢 GPU Active';
                    gpuStatusBadge.style.color = '#10b981';
                } else {
                    gpuStatusBadge.textContent = '🟢 Ready (CPU)';
                    gpuStatusBadge.style.color = '#3b82f6';
                }
            } else {
                gpuStatusBadge.textContent = '🔴 Server Error';
                gpuStatusBadge.style.color = '#ef4444';
            }
        } catch (err) {
            gpuStatusBadge.textContent = '🟡 Offline';
            gpuStatusBadge.style.color = '#f59e0b';
        }
    }

    // Drag & Drop handlers
    dropZone.addEventListener('click', () => fileInput.click());
    selectFileBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        fileInput.click();
    });

    ['dragenter', 'dragover'].forEach(eventName => {
        dropZone.addEventListener(eventName, (e) => {
            e.preventDefault();
            e.stopPropagation();
            dropZone.classList.add('drag-over');
        });
    });

    ['dragleave', 'drop'].forEach(eventName => {
        dropZone.addEventListener(eventName, (e) => {
            e.preventDefault();
            e.stopPropagation();
            dropZone.classList.remove('drag-over');
        });
    });

    dropZone.addEventListener('drop', (e) => {
        const files = e.dataTransfer.files;
        if (files && files.length > 0) {
            handleFileSelect(files[0]);
        }
    });

    fileInput.addEventListener('change', (e) => {
        if (e.target.files && e.target.files.length > 0) {
            handleFileSelect(e.target.files[0]);
        }
    });

    removeFileBtn.addEventListener('click', () => {
        selectedFile = null;
        fileInput.value = '';
        fileInfo.style.display = 'none';
        dropZone.style.display = 'block';
        submitBtn.disabled = true;
    });

    function formatBytes(bytes) {
        if (bytes === 0) return '0 B';
        const k = 1024;
        const sizes = ['B', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    }

    function handleFileSelect(file) {
        const validExtensions = ['pdf', 'jpg', 'jpeg', 'png'];
        const ext = file.name.split('.').pop().toLowerCase();
        if (!validExtensions.includes(ext)) {
            showError(`Định dạng tệp .${ext} không được hỗ trợ! Vui lòng chọn PDF, JPG hoặc PNG.`);
            return;
        }

        selectedFile = file;
        fileName.textContent = file.name;
        fileSize.textContent = formatBytes(file.size);
        dropZone.style.display = 'none';
        fileInfo.style.display = 'flex';
        submitBtn.disabled = false;
        hideError();
    }

    function showError(msg) {
        errorMessage.textContent = msg;
        errorAlert.style.display = 'flex';
    }

    function hideError() {
        errorAlert.style.display = 'none';
    }

    // Submit OCR Form
    ocrForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (!selectedFile) return;

        hideError();
        emptyState.style.display = 'none';
        resultsContainer.style.display = 'none';
        loadingState.style.display = 'flex';
        submitBtn.disabled = true;

        const formData = new FormData();
        formData.append('file', selectedFile);
        formData.append('lang', langSelect.value);
        formData.append('det', detCheckbox.checked);
        formData.append('rec', recCheckbox.checked);
        formData.append('cls', clsCheckbox.checked);
        formData.append('include_image', 'true');
        if (pageRangeInput.value.trim()) {
            formData.append('page_range', pageRangeInput.value.trim());
        }

        try {
            const res = await fetch('/api/v1/ocr', {
                method: 'POST',
                body: formData
            });

            const data = await res.json();
            if (!res.ok) {
                throw new Error(data.detail || data.message || 'Lỗi xử lý OCR từ máy chủ.');
            }

            ocrResultData = data;
            currentPageIndex = 0;
            displayResults(data);
        } catch (err) {
            console.error('OCR Error:', err);
            showError(err.message || 'Đã xảy ra sự cố khi gọi API OCR.');
            emptyState.style.display = 'flex';
        } finally {
            loadingState.style.display = 'none';
            submitBtn.disabled = false;
        }
    });

    // Display Results
    function displayResults(data) {
        resultsContainer.style.display = 'block';

        // Update Stats
        statPages.textContent = data.total_pages;
        const pageList = data.results || [];
        statBlocks.textContent = pageList.reduce((acc, p) => acc + (p.blocks ? p.blocks.length : 0), 0);
        
        let allScores = [];
        pageList.forEach(p => {
            if (p.blocks) {
                p.blocks.forEach(b => {
                    if (typeof b.confidence === 'number') allScores.push(b.confidence);
                });
            }
        });
        const avgScore = allScores.length > 0 
            ? ((allScores.reduce((a, b) => a + b, 0) / allScores.length) * 100).toFixed(1) + '%'
            : '0%';
        statConfidence.textContent = avgScore;
        statTime.textContent = Math.round(data.processing_time_ms) + 'ms';

        // Update JSON view
        jsonOutput.textContent = JSON.stringify(data, null, 2);

        // Render Current Page
        renderPage(0);
    }

    function renderPage(index) {
        const pageList = (ocrResultData && ocrResultData.results) ? ocrResultData.results : [];
        if (!pageList[index]) return;
        currentPageIndex = index;
        const page = pageList[currentPageIndex];

        // Pagination buttons
        pageIndicator.textContent = `Trang ${currentPageIndex + 1} / ${pageList.length}`;
        prevPageBtn.disabled = currentPageIndex === 0;
        nextPageBtn.disabled = currentPageIndex === pageList.length - 1;

        // Text tab
        textOutput.value = page.full_text || '';

        // Blocks table
        blocksTableBody.innerHTML = '';
        if (page.blocks && page.blocks.length > 0) {
            page.blocks.forEach((block, idx) => {
                const tr = document.createElement('tr');
                const confPercent = (block.confidence * 100).toFixed(1);
                const confClass = block.confidence >= 0.85 ? 'badge-high' : (block.confidence >= 0.65 ? 'badge-med' : 'badge-low');
                
                tr.innerHTML = `
                    <td>${idx + 1}</td>
                    <td><strong>${escapeHtml(block.text)}</strong></td>
                    <td><span class="conf-badge ${confClass}">${confPercent}%</span></td>
                    <td><code>${JSON.stringify(block.box)}</code></td>
                `;
                tr.addEventListener('mouseenter', () => {
                    hoveredBlock = block;
                    drawCanvas(page);
                });
                tr.addEventListener('mouseleave', () => {
                    hoveredBlock = null;
                    drawCanvas(page);
                });
                blocksTableBody.appendChild(tr);
            });
        } else {
            blocksTableBody.innerHTML = `<tr><td colspan="4" style="text-align:center; color: var(--text-muted);">Không phát hiện khối chữ nào trên trang này.</td></tr>`;
        }

        // Draw Canvas
        if (page.image_data) {
            currentImage = new Image();
            currentImage.onload = () => {
                drawCanvas(page);
            };
            currentImage.src = page.image_data;
        } else {
            // Draw placeholder on canvas
            const ctx = ocrCanvas.getContext('2d');
            ocrCanvas.width = 600;
            ocrCanvas.height = 800;
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, ocrCanvas.width, ocrCanvas.height);
            ctx.fillStyle = '#94a3b8';
            ctx.font = '16px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('Ảnh xem trước không có sẵn', ocrCanvas.width / 2, ocrCanvas.height / 2);
        }
    }

    prevPageBtn.addEventListener('click', () => {
        if (currentPageIndex > 0) renderPage(currentPageIndex - 1);
    });

    nextPageBtn.addEventListener('click', () => {
        const pageList = (ocrResultData && ocrResultData.results) ? ocrResultData.results : [];
        if (currentPageIndex < pageList.length - 1) {
            renderPage(currentPageIndex + 1);
        }
    });

    function drawCanvas(page) {
        if (!currentImage.complete) return;
        const ctx = ocrCanvas.getContext('2d');
        ocrCanvas.width = currentImage.naturalWidth;
        ocrCanvas.height = currentImage.naturalHeight;

        // Draw background image
        ctx.clearRect(0, 0, ocrCanvas.width, ocrCanvas.height);
        ctx.drawImage(currentImage, 0, 0);

        // Draw Bounding Boxes
        if (page.blocks && page.blocks.length > 0) {
            page.blocks.forEach(block => {
                const isHovered = hoveredBlock === block;
                const box = block.box;
                if (!box || box.length < 4) return;

                ctx.beginPath();
                ctx.moveTo(box[0][0], box[0][1]);
                for (let i = 1; i < box.length; i++) {
                    ctx.lineTo(box[i][0], box[i][1]);
                }
                ctx.closePath();

                if (isHovered) {
                    ctx.fillStyle = 'rgba(239, 68, 68, 0.3)';
                    ctx.strokeStyle = '#ef4444';
                    ctx.lineWidth = 3;
                } else {
                    ctx.fillStyle = 'rgba(59, 130, 246, 0.15)';
                    ctx.strokeStyle = '#2563eb';
                    ctx.lineWidth = 2;
                }
                ctx.fill();
                ctx.stroke();
            });
        }
    }

    // Canvas Mouse Interaction for Tooltip
    ocrCanvas.addEventListener('mousemove', (e) => {
        const pageList = (ocrResultData && ocrResultData.results) ? ocrResultData.results : [];
        const page = pageList[currentPageIndex];
        if (!page || !page.blocks) return;

        const rect = ocrCanvas.getBoundingClientRect();
        const scaleX = ocrCanvas.width / rect.width;
        const scaleY = ocrCanvas.height / rect.height;

        const mouseX = (e.clientX - rect.left) * scaleX;
        const mouseY = (e.clientY - rect.top) * scaleY;

        let found = null;
        for (let i = page.blocks.length - 1; i >= 0; i--) {
            const block = page.blocks[i];
            if (isPointInPolygon([mouseX, mouseY], block.box)) {
                found = block;
                break;
            }
        }

        if (found !== hoveredBlock) {
            hoveredBlock = found;
            drawCanvas(page);
        }

        if (found) {
            const conf = (found.confidence * 100).toFixed(1);
            boxTooltip.innerHTML = `<strong>${escapeHtml(found.text)}</strong><br><small style="color: #60a5fa;">Độ tin cậy: ${conf}%</small>`;
            boxTooltip.style.display = 'block';

            const containerRect = canvasContainer.getBoundingClientRect();
            boxTooltip.style.left = (e.clientX - containerRect.left + 15) + 'px';
            boxTooltip.style.top = (e.clientY - containerRect.top + 15) + 'px';
        } else {
            boxTooltip.style.display = 'none';
        }
    });

    ocrCanvas.addEventListener('mouseleave', () => {
        boxTooltip.style.display = 'none';
        if (hoveredBlock) {
            hoveredBlock = null;
            const pageList = (ocrResultData && ocrResultData.results) ? ocrResultData.results : [];
            if (pageList[currentPageIndex]) {
                drawCanvas(pageList[currentPageIndex]);
            }
        }
    });

    // Point in polygon Ray-Casting algorithm
    function isPointInPolygon(point, polygon) {
        if (!polygon || polygon.length < 3) return false;
        const x = point[0], y = point[1];
        let inside = false;
        for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
            const xi = polygon[i][0], yi = polygon[i][1];
            const xj = polygon[j][0], yj = polygon[j][1];
            const intersect = ((yi > y) !== (yj > y)) &&
                (x < (xj - xi) * (y - yi) / (yj - yi) + xi);
            if (intersect) inside = !inside;
        }
        return inside;
    }

    // Tabs switching
    tabTextBtn.addEventListener('click', () => switchTab('text'));
    tabJsonBtn.addEventListener('click', () => switchTab('json'));
    tabBlocksBtn.addEventListener('click', () => switchTab('blocks'));

    function switchTab(tab) {
        [tabTextBtn, tabJsonBtn, tabBlocksBtn].forEach(btn => btn.classList.remove('active'));
        [tabText, tabJson, tabBlocks].forEach(content => content.classList.remove('active'));

        if (tab === 'text') {
            tabTextBtn.classList.add('active');
            tabText.classList.add('active');
        } else if (tab === 'json') {
            tabJsonBtn.classList.add('active');
            tabJson.classList.add('active');
        } else if (tab === 'blocks') {
            tabBlocksBtn.classList.add('active');
            tabBlocks.classList.add('active');
        }
    }

    // Copy and Download Handlers
    copyTextBtn.addEventListener('click', () => {
        navigator.clipboard.writeText(textOutput.value).then(() => {
            showTemporaryText(copyTextBtn, 'Đã sao chép!');
        });
    });

    copyJsonBtn.addEventListener('click', () => {
        navigator.clipboard.writeText(jsonOutput.textContent).then(() => {
            showTemporaryText(copyJsonBtn, 'Đã sao chép!');
        });
    });

    downloadJsonBtn.addEventListener('click', () => {
        if (!ocrResultData) return;
        const blob = new Blob([JSON.stringify(ocrResultData, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `ocr_result_${Date.now()}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    });

    function showTemporaryText(button, text) {
        const orig = button.textContent;
        button.textContent = text;
        button.style.backgroundColor = 'var(--success-color)';
        setTimeout(() => {
            button.textContent = orig;
            button.style.backgroundColor = '';
        }, 1800);
    }

    function escapeHtml(string) {
        return String(string)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }
});
