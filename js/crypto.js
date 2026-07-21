const VisualCrypto = {
    /* Binarization Engine
     */
    binarizeImage(imageData, threshold) {
        const data = imageData.data;
        const binaryMatrix = new Uint8Array(imageData.width * imageData.height);

        for (let i = 0; i < binaryMatrix.length; i++) {
            const r = data[i * 4];
            const g = data[i * 4 + 1];
            const b = data[i * 4 + 2];
            const luminance = 0.299 * r + 0.587 * g + 0.114 * b;
            binaryMatrix[i] = luminance >= threshold ? 1 : 0;
        }
        return binaryMatrix;
    },

    /* Standard Naor-Shamir 2-Share Binary Engine
     */
    generateShares(binaryMatrix, width, height, ctx1, ctx2) {
        const destWidth = width * 2;
        const destHeight = height * 2;
        
        const imgData1 = ctx1.createImageData(destWidth, destHeight);
        const imgData2 = ctx2.createImageData(destWidth, destHeight);

        const patterns = [
            { s1: [1, 0, 0, 1], s2: [1, 0, 0, 1] }, 
            { s1: [0, 1, 1, 0], s2: [0, 1, 1, 0] }  
        ];

        for (let y = 0; y < height; y++) {
            for (let x = 0; x < width; x++) {
                const sourceIndex = y * width + x;
                const isPixelWhite = binaryMatrix[sourceIndex] === 1;

                const usePatternB = Math.random() >= 0.5;
                const pattern = usePatternB ? patterns[1] : patterns[0];

                let s1Block = [...pattern.s1];
                let s2Block = isPixelWhite ? [...s1Block] : s1Block.map(bit => bit === 1 ? 0 : 1);

                this._writeSubBlock(imgData1, x * 2, y * 2, destWidth, s1Block);
                this._writeSubBlock(imgData2, x * 2, y * 2, destWidth, s2Block);
            }
        }

        return { share1: imgData1, share2: imgData2 };
    },

    /*Bitwise XOR RGB Encryption Protocol
     */
    generateRGBShares(sourceImgData, width, height, ctx1, ctx2) {
        const imgData1 = ctx1.createImageData(width, height);
        const imgData2 = ctx2.createImageData(width, height);
        
        const src = sourceImgData.data;
        const s1 = imgData1.data;
        const s2 = imgData2.data;

        for (let i = 0; i < src.length; i += 4) {
            const r1 = Math.floor(Math.random() * 256);
            const g1 = Math.floor(Math.random() * 256);
            const b1 = Math.floor(Math.random() * 256);

            s1[i]     = r1;
            s1[i + 1] = g1;
            s1[i + 2] = b1;
            s1[i + 3] = 255;

            s2[i]     = src[i] ^ r1;
            s2[i + 1] = src[i + 1] ^ g1;
            s2[i + 2] = src[i + 2] ^ b1;
            s2[i + 3] = 255;
        }

        return { share1: imgData1, share2: imgData2 };
    },

    /* LSB Steganography Engine: Conceals a Share inside a Cover Image
     */
    embedLSB(coverImgData, shareImgData) {
        const cover = coverImgData.data;
        const share = shareImgData.data;
        const stegoData = new ImageData(new Uint8ClampedArray(cover), coverImgData.width, coverImgData.height);
        const stego = stegoData.data;

        for (let i = 0; i < stego.length; i += 4) {
            if (i < share.length) {
                // Hide top 2 bits of share into lower 2 bits of cover image
                stego[i]     = (stego[i] & 0xFC) | ((share[i] >> 6) & 0x03);
                stego[i + 1] = (stego[i + 1] & 0xFC) | ((share[i + 1] >> 6) & 0x03);
                stego[i + 2] = (stego[i + 2] & 0xFC) | ((share[i + 2] >> 6) & 0x03);
            }
        }
        return stegoData;
    },

    /* LSB Steganography Engine: Extracts concealed share back out from a Stego carrier
     */
    extractLSB(stegoImgData) {
        const stego = stegoImgData.data;
        const extractedData = new ImageData(stegoImgData.width, stegoImgData.height);
        const extracted = extractedData.data;

        for (let i = 0; i < stego.length; i += 4) {
            extracted[i]     = (stego[i] & 0x03) << 6;
            extracted[i + 1] = (stego[i + 1] & 0x03) << 6;
            extracted[i + 2] = (stego[i + 2] & 0x03) << 6;
            extracted[i + 3] = 255;
        }
        return extractedData;
    },

    /* Telemetry Calculations: Shannon Entropy, MSE, and PSNR */
    computeTelemetry(sourceImgData, decryptedImgData, shareImgData) {
        // 1. Shannon Entropy Calculation on Share 1
        const shareData = shareImgData.data;
        const histogram = new Array(256).fill(0);
        
        for (let i = 0; i < shareData.length; i += 4) {
            const gray = Math.round(0.299 * shareData[i] + 0.587 * shareData[i+1] + 0.114 * shareData[i+2]);
            histogram[gray]++;
        }

        const totalPixels = shareImgData.width * shareImgData.height;
        let entropy = 0;
        
        for (let i = 0; i < 256; i++) {
            if (histogram[i] > 0) {
                const p = histogram[i] / totalPixels;
                entropy -= p * (Math.log2 ? Math.log2(p) : Math.log(p) / Math.LN2);
            }
        }

        // 2. Mean Squared Error (MSE) & PSNR Calculation
        let mse = 0;
        if (sourceImgData && decryptedImgData) {
            const src = sourceImgData.data;
            const dec = decryptedImgData.data;
            const minLen = Math.min(src.length, dec.length);

            for (let i = 0; i < minLen; i += 4) {
                const diffR = src[i] - dec[i];
                const diffG = src[i + 1] - dec[i + 1];
                const diffB = src[i + 2] - dec[i + 2];
                mse += (diffR * diffR + diffG * diffG + diffB * diffB) / 3;
            }
            mse = mse / (minLen / 4);
        }

        const psnr = mse === 0 ? 99.99 : 10 * Math.log10((255 * 255) / mse);

        return {
            entropy: entropy.toFixed(4),
            mse: mse.toFixed(2),
            psnr: psnr.toFixed(2),
            histogram: histogram
        };
    },

    _writeSubBlock(targetImgData, destX, destY, destWidth, subBlock) {
        const bytes = targetImgData.data;
        const indices = [
            (destY * destWidth + destX) * 4,             
            (destY * destWidth + (destX + 1)) * 4,         
            ((destY + 1) * destWidth + destX) * 4,         
            ((destY + 1) * destWidth + (destX + 1)) * 4      
        ];

        subBlock.forEach((bit, i) => {
            const baseIdx = indices[i];
            if (bit === 1) {
                bytes[baseIdx] = 255; bytes[baseIdx + 1] = 255; bytes[baseIdx + 2] = 255; bytes[baseIdx + 3] = 255; 
            } else {
                bytes[baseIdx] = 15; bytes[baseIdx + 1] = 23; bytes[baseIdx + 2] = 42; bytes[baseIdx + 3] = 255; 
            }
        });
    }
};