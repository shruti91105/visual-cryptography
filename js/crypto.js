// ===========================================================
// VisCrypto Studio Pro
// Core Cryptographic & Steganographic Algorithm Engine
// ===========================================================

const VisualCrypto = {
    /**
     * Binarizes an ImageData object based on a threshold value (0-255).
     */
    binarizeImage(imgData, threshold) {
        const data = imgData.data;
        const binaryMatrix = new Uint8Array(data.length / 4);

        for (let i = 0; i < data.length; i += 4) {
            const r = data[i];
            const g = data[i + 1];
            const b = data[i + 2];
            const gray = 0.299 * r + 0.587 * g + 0.114 * b;
            binaryMatrix[i / 4] = gray >= threshold ? 1 : 0;
        }

        return binaryMatrix;
    },

    /**
     * Naor-Shamir (2,2) Binary Visual Secret Sharing Subpixel Matrix Expansion
     */
    generateShares(binaryMatrix, width, height, ctx1, ctx2) {
        const shareW = width * 2;
        const shareH = height * 2;

        const share1Data = ctx1.createImageData(shareW, shareH);
        const share2Data = ctx2.createImageData(shareW, shareH);

        const d1 = share1Data.data;
        const d2 = share2Data.data;

        // Subpixel matrices for 2x2 expansion
        // 0 = White, 1 = Black
        const patterns = [
            [[1, 0], [0, 1]], // Pattern A
            [[0, 1], [1, 0]]  // Pattern B
        ];

        for (let y = 0; y < height; y++) {
            for (let x = 0; x < width; x++) {
                const pixelIdx = y * width + x;
                const pixelValue = binaryMatrix[pixelIdx];

                // Randomly select base pattern A or B
                const patternIdx = Math.floor(Math.random() * 2);
                const p1 = patterns[patternIdx];
                let p2;

                if (pixelValue === 1) { // White pixel: identical shares
                    p2 = p1;
                } else { // Black pixel: complementary shares
                    p2 = [
                        [1 - p1[0][0], 1 - p1[0][1]],
                        [1 - p1[1][0], 1 - p1[1][1]]
                    ];
                }

                // Render 2x2 subpixels into share buffers
                for (let py = 0; py < 2; py++) {
                    for (let px = 0; px < 2; px++) {
                        const sx = x * 2 + px;
                        const sy = y * 2 + py;
                        const targetIdx = (sy * shareW + sx) * 4;

                        const val1 = p1[py][px] === 1 ? 0 : 255;
                        const val2 = p2[py][px] === 1 ? 0 : 255;

                        d1[targetIdx]     = val1;
                        d1[targetIdx + 1] = val1;
                        d1[targetIdx + 2] = val1;
                        d1[targetIdx + 3] = 255;

                        d2[targetIdx]     = val2;
                        d2[targetIdx + 1] = val2;
                        d2[targetIdx + 2] = val2;
                        d2[targetIdx + 3] = 255;
                    }
                }
            }
        }

        return { share1: share1Data, share2: share2Data };
    },

    /**
     * Bitwise XOR Color RGB Cryptographic Secret Sharing
     */
    generateRGBShares(imgData, width, height, ctx1, ctx2) {
        const share1Data = ctx1.createImageData(width, height);
        const share2Data = ctx2.createImageData(width, height);

        const src = imgData.data;
        const d1 = share1Data.data;
        const d2 = share2Data.data;

        for (let i = 0; i < src.length; i += 4) {
            // Generate pseudo-random RGB key share
            const rKey = Math.floor(Math.random() * 256);
            const gKey = Math.floor(Math.random() * 256);
            const bKey = Math.floor(Math.random() * 256);

            // Share 1: Key
            d1[i]     = rKey;
            d1[i + 1] = gKey;
            d1[i + 2] = bKey;
            d1[i + 3] = 255;

            // Share 2: Source XOR Key
            d2[i]     = src[i] ^ rKey;
            d2[i + 1] = src[i + 1] ^ gKey;
            d2[i + 2] = src[i + 2] ^ bKey;
            d2[i + 3] = 255;
        }

        return { share1: share1Data, share2: share2Data };
    },

    /**
     * Least Significant Bit (LSB) Steganography - Conceal Share into Cover Photo
     */
    embedLSB(coverImageData, shareImageData) {
        const cover = coverImageData.data;
        const share = shareImageData.data;
        const stegoData = new ImageData(
            new Uint8ClampedArray(cover),
            coverImageData.width,
            coverImageData.height
        );
        const stego = stegoData.data;

        for (let i = 0; i < cover.length; i += 4) {
            // Obtain binarized luminance bit of secret share pixel
            const shareAvg = (share[i] + share[i + 1] + share[i + 2]) / 3;
            const secretBit = shareAvg > 128 ? 1 : 0;

            // Clear LSB of cover red channel and insert secret bit
            stego[i] = (cover[i] & 0xFE) | secretBit;
        }

        return stegoData;
    },

    /**
     * Extract Secret Share from LSB Stego Carrier
     */
    extractLSB(stegoImageData) {
        const stego = stegoImageData.data;
        const extractedData = new ImageData(stegoImageData.width, stegoImageData.height);
        const ext = extractedData.data;

        for (let i = 0; i < stego.length; i += 4) {
            // Extract LSB from red channel
            const bit = stego[i] & 1;
            const val = bit === 1 ? 255 : 0;

            ext[i]     = val;
            ext[i + 1] = val;
            ext[i + 2] = val;
            ext[i + 3] = 255;
        }

        return extractedData;
    },

    /**
     * Real-time Cryptographic Telemetry Engine
     */
    computeTelemetry(srcData, decData, shareData) {
        let entropy = 0.0;
        let mse = 0.0;
        let psnr = "0.00";
        const histogram = new Array(256).fill(0);

        if (shareData && shareData.data) {
            const data = shareData.data;
            const totalPixels = data.length / 4;

            // Calculate histogram distribution and Shannon entropy
            for (let i = 0; i < data.length; i += 4) {
                const intensity = Math.round(0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]);
                histogram[intensity]++;
            }

            for (let i = 0; i < 256; i++) {
                if (histogram[i] > 0) {
                    const p = histogram[i] / totalPixels;
                    entropy -= p * Math.log2(p);
                }
            }
        }

        // Calculate MSE and PSNR if original and decrypted datasets exist
        if (srcData && decData && srcData.data.length === decData.data.length) {
            const s = srcData.data;
            const d = decData.data;
            let sumSquaredErr = 0;

            for (let i = 0; i < s.length; i += 4) {
                const errR = s[i] - d[i];
                const errG = s[i + 1] - d[i + 1];
                const errB = s[i + 2] - d[i + 2];
                sumSquaredErr += (errR * errR + errG * errG + errB * errB) / 3;
            }

            const totalPixels = s.length / 4;
            mse = sumSquaredErr / totalPixels;

            if (mse === 0) {
                psnr = "∞ (100% Fidelity)";
            } else {
                const psnrVal = 10 * Math.log10((255 * 255) / mse);
                psnr = psnrVal.toFixed(2);
            }
        }

        return {
            entropy: entropy.toFixed(4),
            mse: mse.toFixed(2),
            psnr: psnr,
            histogram: histogram
        };
    }
};