// ===========================================================
// VisCrypto Studio Pro
// Main Orchestration Controller
// ===========================================================

document.addEventListener("DOMContentLoaded", () => {
    // Navigation & Tabs
    const navTabs = document.querySelectorAll(".nav-tab");
    const glassPages = document.querySelectorAll(".glass-page");
    const themeToggleBtn = document.getElementById("themeToggleBtn");
    const startFlowBtns = document.querySelectorAll(".start-flow-btn");
    const heroDemoVideo = document.getElementById("heroDemoVideo");

    // Encryption Viewport Mappings
    const uploadBtn = document.getElementById("uploadBtn");
    const imageInput = document.getElementById("imageInput");
    const encryptPreviewBox = document.getElementById("encryptPreviewBox");
    const thresholdSlider = document.getElementById("thresholdSlider");
    const thresholdVal = document.getElementById("thresholdVal");
    const cryptoModeSelect = document.getElementById("cryptoModeSelect");
    const processBtn = document.getElementById("processBtn");
    
    const sourceCanvas = document.getElementById("sourceCanvas");
    const binaryCanvas = document.getElementById("binaryCanvas");
    const share1Canvas = document.getElementById("share1Canvas");
    const share2Canvas = document.getElementById("share2Canvas");
    
    const downloadShare1 = document.getElementById("downloadShare1");
    const downloadShare2 = document.getElementById("downloadShare2");

    // Steganography Viewport Mappings
    const uploadCoverBtn = document.getElementById("uploadCoverBtn");
    const coverInput = document.getElementById("coverInput");
    const stegoPreviewBox = document.getElementById("stegoPreviewBox");
    const coverCanvas = document.getElementById("coverCanvas");
    const stegoCanvas = document.getElementById("stegoCanvas");
    const embedStegoBtn = document.getElementById("embedStegoBtn");
    const extractStegoBtn = document.getElementById("extractStegoBtn");
    const downloadStegoBtn = document.getElementById("downloadStegoBtn");

    // Decryption Viewport Mappings
    const uploadShare1Btn = document.getElementById("uploadShare1Btn");
    const uploadShare2Btn = document.getElementById("uploadShare2Btn");
    const share1Input = document.getElementById("share1Input");
    const share2Input = document.getElementById("share2Input");
    const decryptPreviewBox = document.getElementById("decryptPreviewBox");
    const compositeCanvas = document.getElementById("compositeCanvas");
    const mergeBtn = document.getElementById("mergeBtn");
    const clearCompositeBtn = document.getElementById("clearCompositeBtn");

    // Telemetry DOM nodes
    const entropyVal = document.getElementById("entropyVal");
    const mseVal = document.getElementById("mseVal");
    const psnrVal = document.getElementById("psnrVal");
    const histogramCanvas = document.getElementById("histogramCanvas");

    // State Tracking
    let uploadedSourceImage = null;
    let uploadedCoverImage = null;
    let loadedShare1Image = null;
    let loadedShare2Image = null;

    // Canvas Contexts
    const srcCtx = sourceCanvas.getContext("2d");
    const binCtx = binaryCanvas.getContext("2d");
    const s1Ctx = share1Canvas.getContext("2d");
    const s2Ctx = share2Canvas.getContext("2d");
    const coverCtx = coverCanvas.getContext("2d");
    const stegoCtx = stegoCanvas.getContext("2d");
    const compCtx = compositeCanvas.getContext("2d");

    // Initial Hero Video Speed Setup (1.5x)
    if (heroDemoVideo) {
        heroDemoVideo.playbackRate = 1.5;
        heroDemoVideo.play().catch(() => {
            console.log("Autoplay waiting for user gesture interaction.");
        });
    }

    // 1. Navigation & Tab Switching
    function switchTab(targetPageId) {
        navTabs.forEach(t => {
            t.classList.remove("active");
            if (t.dataset.target === targetPageId) t.classList.add("active");
        });

        glassPages.forEach(page => {
            page.classList.remove("active-page");
            if (page.id === targetPageId) page.classList.add("active-page");
        });

        // Smart Video Lifecycle: Pause when off-screen & enforce 1.5x playback on resume
        if (heroDemoVideo) {
            if (targetPageId === "guide-page") {
                heroDemoVideo.playbackRate = 1.5;
                heroDemoVideo.play().catch(() => {});
            } else {
                heroDemoVideo.pause();
            }
        }

        if (targetPageId === "telemetry-page") {
            updateLiveTelemetry();
        }
    }

    navTabs.forEach(tab => {
        tab.addEventListener("click", () => switchTab(tab.dataset.target));
    });

    startFlowBtns.forEach(btn => {
        btn.addEventListener("click", () => {
            const targetPage = btn.dataset.jump;
            switchTab(targetPage);
        });
    });

    // 2. Theme Toggle
    themeToggleBtn.addEventListener("click", () => {
        document.body.classList.toggle("light");
        const isLight = document.body.classList.contains("light");
        themeToggleBtn.querySelector("i").className = isLight ? "fa-solid fa-moon" : "fa-solid fa-sun";
    });

    // 3. Encryption Pipeline
    uploadBtn.addEventListener("click", () => imageInput.click());

    imageInput.addEventListener("change", (e) => {
        const file = e.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (event) => {
            uploadedSourceImage = new Image();
            uploadedSourceImage.onload = () => {
                const maxDim = 300;
                let w = uploadedSourceImage.width;
                let h = uploadedSourceImage.height;

                if (w > maxDim || h > maxDim) {
                    if (w > h) { h = Math.round((h * maxDim) / w); w = maxDim; }
                    else { w = Math.round((w * maxDim) / h); h = maxDim; }
                }

                sourceCanvas.width = w; sourceCanvas.height = h;
                binaryCanvas.width = w; binaryCanvas.height = h;

                srcCtx.drawImage(uploadedSourceImage, 0, 0, w, h);
                encryptPreviewBox.style.display = "none";
                sourceCanvas.style.display = "block";
                binaryCanvas.style.display = "block";

                processBtn.disabled = false;
                renderLivePreview();
            };
            uploadedSourceImage.src = event.target.result;
        };
        reader.readAsDataURL(file);
    });

    if (thresholdSlider) {
        thresholdSlider.addEventListener("input", (e) => {
            thresholdVal.textContent = e.target.value;
            if (uploadedSourceImage) renderLivePreview();
        });
    }

    if (cryptoModeSelect) {
        cryptoModeSelect.addEventListener("change", () => {
            if (uploadedSourceImage) renderLivePreview();
        });
    }

    function renderLivePreview() {
        const w = sourceCanvas.width;
        const h = sourceCanvas.height;
        const mode = cryptoModeSelect ? cryptoModeSelect.value : "binary";

        if (mode === "rgb") {
            binCtx.drawImage(sourceCanvas, 0, 0);
        } else {
            const imgData = srcCtx.getImageData(0, 0, w, h);
            const thresh = parseInt(thresholdSlider.value);
            const binMatrix = VisualCrypto.binarizeImage(imgData, thresh);
            
            const binImgData = binCtx.createImageData(w, h);
            for (let i = 0; i < binMatrix.length; i++) {
                const val = binMatrix[i] === 1 ? 255 : 0;
                const base = i * 4;
                binImgData.data[base] = val;
                binImgData.data[base + 1] = val;
                binImgData.data[base + 2] = val;
                binImgData.data[base + 3] = 255;
            }
            binCtx.putImageData(binImgData, 0, 0);
        }
    }

    processBtn.addEventListener("click", () => {
        if (!uploadedSourceImage) return;

        const w = sourceCanvas.width;
        const h = sourceCanvas.height;
        const mode = cryptoModeSelect ? cryptoModeSelect.value : "binary";

        if (mode === "rgb") {
            share1Canvas.width = w; share1Canvas.height = h;
            share2Canvas.width = w; share2Canvas.height = h;
            const imgData = srcCtx.getImageData(0, 0, w, h);
            const shares = VisualCrypto.generateRGBShares(imgData, w, h, s1Ctx, s2Ctx);
            s1Ctx.putImageData(shares.share1, 0, 0);
            s2Ctx.putImageData(shares.share2, 0, 0);
        } else {
            share1Canvas.width = w * 2; share1Canvas.height = h * 2;
            share2Canvas.width = w * 2; share2Canvas.height = h * 2;
            const imgData = srcCtx.getImageData(0, 0, w, h);
            const thresh = parseInt(thresholdSlider.value);
            const binaryMatrix = VisualCrypto.binarizeImage(imgData, thresh);
            const shares = VisualCrypto.generateShares(binaryMatrix, w, h, s1Ctx, s2Ctx);
            s1Ctx.putImageData(shares.share1, 0, 0);
            s2Ctx.putImageData(shares.share2, 0, 0);
        }

        share1Canvas.style.display = "block";
        share2Canvas.style.display = "block";

        downloadShare1.disabled = false;
        downloadShare2.disabled = false;
        mergeBtn.disabled = false;
        embedStegoBtn.disabled = false;
    });

    downloadShare1.addEventListener("click", () => saveCanvasFile(share1Canvas, "vis-crypto-share1.png"));
    downloadShare2.addEventListener("click", () => saveCanvasFile(share2Canvas, "vis-crypto-share2.png"));

    // 4. Steganography Pipeline
    uploadCoverBtn.addEventListener("click", () => coverInput.click());

    coverInput.addEventListener("change", (e) => {
        const file = e.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (ev) => {
            uploadedCoverImage = new Image();
            uploadedCoverImage.onload = () => {
                const w = share1Canvas.width || 300;
                const h = share1Canvas.height || 300;

                coverCanvas.width = w; coverCanvas.height = h;
                stegoCanvas.width = w; stegoCanvas.height = h;

                coverCtx.drawImage(uploadedCoverImage, 0, 0, w, h);
                stegoPreviewBox.style.display = "none";
                coverCanvas.style.display = "block";
                embedStegoBtn.disabled = false;
            };
            uploadedCoverImage.src = ev.target.result;
        };
        reader.readAsDataURL(file);
    });

    embedStegoBtn.addEventListener("click", () => {
        if (!uploadedCoverImage) return;

        const w = coverCanvas.width;
        const h = coverCanvas.height;
        const coverData = coverCtx.getImageData(0, 0, w, h);
        
        const targetShare = document.getElementById("stegoTargetSelect").value;
        const shareCtxToUse = targetShare === "1" ? s1Ctx : s2Ctx;
        const shareData = shareCtxToUse.getImageData(0, 0, w, h);

        const stegoImgData = VisualCrypto.embedLSB(coverData, shareData);
        stegoCtx.putImageData(stegoImgData, 0, 0);

        stegoCanvas.style.display = "block";
        downloadStegoBtn.disabled = false;
    });

    extractStegoBtn.addEventListener("click", () => {
        const w = stegoCanvas.width || coverCanvas.width;
        const h = stegoCanvas.height || coverCanvas.height;
        if (w === 0) return;

        const stegoData = stegoCtx.getImageData(0, 0, w, h);
        const extracted = VisualCrypto.extractLSB(stegoData);
        
        s1Ctx.putImageData(extracted, 0, 0);
        share1Canvas.style.display = "block";
        alert("Extracted share loaded directly into Share 1 buffer!");
    });

    downloadStegoBtn.addEventListener("click", () => saveCanvasFile(stegoCanvas, "vis-crypto-stego-carrier.png"));

    // 5. Decryption Pipeline
    uploadShare1Btn.addEventListener("click", () => share1Input.click());
    uploadShare2Btn.addEventListener("click", () => share2Input.click());

    share1Input.addEventListener("change", (e) => processIncomingShare(e, 1));
    share2Input.addEventListener("change", (e) => processIncomingShare(e, 2));

    function processIncomingShare(event, id) {
        const file = event.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (ev) => {
            const img = new Image();
            img.onload = () => {
                if (id === 1) { loadedShare1Image = img; uploadShare1Btn.innerHTML = `<i class="fa-solid fa-check"></i> Share 1 Mounted`; }
                else { loadedShare2Image = img; uploadShare2Btn.innerHTML = `<i class="fa-solid fa-check"></i> Share 2 Mounted`; }
                if (loadedShare1Image && loadedShare2Image) mergeBtn.disabled = false;
            };
            img.src = ev.target.result;
        };
        reader.readAsDataURL(file);
    }

    mergeBtn.addEventListener("click", () => {
        let canvas1Data, canvas2Data;
        let w, h;

        if (loadedShare1Image && loadedShare2Image) {
            w = loadedShare1Image.naturalWidth;
            h = loadedShare1Image.naturalHeight;
            const tempC1 = document.createElement("canvas");
            const tempC2 = document.createElement("canvas");
            tempC1.width = w; tempC1.height = h; tempC2.width = w; tempC2.height = h;

            const tctx1 = tempC1.getContext("2d");
            const tctx2 = tempC2.getContext("2d");
            tctx1.drawImage(loadedShare1Image, 0, 0);
            tctx2.drawImage(loadedShare2Image, 0, 0);

            canvas1Data = tctx1.getImageData(0, 0, w, h);
            canvas2Data = tctx2.getImageData(0, 0, w, h);
        } else {
            w = share1Canvas.width;
            h = share1Canvas.height;
            canvas1Data = s1Ctx.getImageData(0, 0, w, h);
            canvas2Data = s2Ctx.getImageData(0, 0, w, h);
        }

        compositeCanvas.width = w; compositeCanvas.height = h;
        const mode = cryptoModeSelect ? cryptoModeSelect.value : "binary";

        if (mode === "rgb") {
            const reconstructed = compCtx.createImageData(w, h);
            const d1 = canvas1Data.data; const d2 = canvas2Data.data; const target = reconstructed.data;

            for (let i = 0; i < d1.length; i += 4) {
                target[i]     = d1[i] ^ d2[i];
                target[i + 1] = d1[i + 1] ^ d2[i + 1];
                target[i + 2] = d1[i + 2] ^ d2[i + 2];
                target[i + 3] = 255;
            }
            compCtx.putImageData(reconstructed, 0, 0);
        } else {
            if (loadedShare1Image) compCtx.drawImage(loadedShare1Image, 0, 0);
            else compCtx.drawImage(share1Canvas, 0, 0);

            compCtx.globalCompositeOperation = "multiply";

            if (loadedShare2Image) compCtx.drawImage(loadedShare2Image, 0, 0);
            else compCtx.drawImage(share2Canvas, 0, 0);

            compCtx.globalCompositeOperation = "source-over";
        }

        decryptPreviewBox.style.display = "none";
        compositeCanvas.style.display = "block";
    });

    clearCompositeBtn.addEventListener("click", () => {
        loadedShare1Image = null; loadedShare2Image = null;
        uploadShare1Btn.innerHTML = `<i class="fa-solid fa-file-image"></i> Load Share 1`;
        uploadShare2Btn.innerHTML = `<i class="fa-solid fa-file-image"></i> Load Share 2`;
        compositeCanvas.style.display = "none";
        decryptPreviewBox.style.display = "block";
        mergeBtn.disabled = true;
    });

    // 6. Live Telemetry Update & Histogram Rendering
    function updateLiveTelemetry() {
        let histData = new Array(256).fill(0);

        if (share1Canvas.width && share1Canvas.width > 0) {
            const w = share1Canvas.width;
            const h = share1Canvas.height;
            const shareData = s1Ctx.getImageData(0, 0, w, h);
            
            let srcData = null;
            if (sourceCanvas.width) {
                srcData = srcCtx.getImageData(0, 0, sourceCanvas.width, sourceCanvas.height);
            }

            let decData = null;
            if (compositeCanvas.width) {
                decData = compCtx.getImageData(0, 0, compositeCanvas.width, compositeCanvas.height);
            }

            const metrics = VisualCrypto.computeTelemetry(srcData, decData, shareData);

            entropyVal.textContent = metrics.entropy + " Bits";
            mseVal.textContent = metrics.mse;
            psnrVal.textContent = metrics.psnr + " dB";

            histData = metrics.histogram || histData;
        } else {
            entropyVal.textContent = "0.0000 Bits";
            mseVal.textContent = "0.00";
            psnrVal.textContent = "0.00 dB";
        }

        renderHistogram(histData);
    }

    function renderHistogram(histData) {
        if (!histogramCanvas || !histData || histData.length === 0) return;

        const hCtx = histogramCanvas.getContext("2d");
        
        // Auto-scale width dynamically from container
        const containerWidth = histogramCanvas.parentElement ? histogramCanvas.parentElement.clientWidth - 40 : 600;
        const w = histogramCanvas.width = containerWidth > 0 ? containerWidth : 600;
        const h = histogramCanvas.height = 180;

        hCtx.clearRect(0, 0, w, h);

        const maxVal = Math.max(...histData) || 1;

        // Subtle background grid lines
        hCtx.strokeStyle = "rgba(255, 255, 255, 0.05)";
        hCtx.lineWidth = 1;
        for (let y = 0; y <= h; y += 45) {
            hCtx.beginPath();
            hCtx.moveTo(0, y);
            hCtx.lineTo(w, y);
            hCtx.stroke();
        }

        // Gradient fill
        const gradient = hCtx.createLinearGradient(0, h, 0, 0);
        gradient.addColorStop(0, "rgba(0, 242, 254, 0.2)");
        gradient.addColorStop(1, "rgba(0, 242, 254, 0.8)");
        hCtx.fillStyle = gradient;

        // Render 256 intensity bins
        const barWidth = w / 256;
        for (let i = 0; i < 256; i++) {
            const barHeight = (histData[i] / maxVal) * (h - 10);
            hCtx.fillRect(i * barWidth, h - barHeight, barWidth + 0.5, barHeight);
        }
    }

    function saveCanvasFile(canvasElement, fileName) {
        const hyperlink = document.createElement("a");
        hyperlink.download = fileName;
        hyperlink.href = canvasElement.toDataURL("image/png");
        hyperlink.click();
    }
});