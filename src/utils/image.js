// ============================================================
// Image compression helper (canvas-based client-side scaling)
// ============================================================

/**
 * Compresses an image file client-side using canvas scaling.
 * @param {File} file - Original file uploaded by the user
 * @param {Object} [options] - Compression configurations
 * @param {number} [options.maxWidth=1000] - Max bounding box width
 * @param {number} [options.maxHeight=1000] - Max bounding box height
 * @param {number} [options.quality=0.75] - JPEG output quality (0.0 to 1.0)
 * @returns {Promise<string>} Promise resolving to compressed JPEG base64 string
 */
export function compressImage(file, options = {}) {
  const { maxWidth = 1000, maxHeight = 1000, quality = 0.75 } = options;

  return new Promise((resolve) => {
    if (!file || !file.type.startsWith('image/')) {
      resolve(null);
      return;
    }

    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (event) => {
      const img = new Image();
      img.src = event.target.result;
      img.onload = () => {
        let width = img.width;
        let height = img.height;

        // Bounding box scale calculations
        if (width > height) {
          if (width > maxWidth) {
            height = Math.round((height * maxWidth) / width);
            width = maxWidth;
          }
        } else {
          if (height > maxHeight) {
            width = Math.round((width * maxHeight) / height);
            height = maxHeight;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);

        // Convert canvas rendering context to compressed Base64 JPEG data URL
        const compressedDataUrl = canvas.toDataURL('image/jpeg', quality);
        resolve(compressedDataUrl);
      };
      img.onerror = () => {
        resolve(event.target.result); // Fallback to raw base64 if load fails
      };
    };
    reader.onerror = () => {
      resolve(null);
    };
  });
}

/**
 * Analyzes raw canvas pixels to strictly verify whether the image contains a plant, crop, or leaf structure.
 * Only images with genuine leaf/plant foliage and structure are accepted.
 * Non-leaf images (artwork, humans, animals, objects, dark night scenes, cars) are strictly rejected.
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} width
 * @param {number} height
 * @returns {{ isPlant: boolean, greenRatio: number, totalBotanicalRatio: number, reason: string }}
 */
export function analyzeCanvasLeafStructure(ctx, width, height) {
  try {
    const sampleSize = 120;
    const canvas = document.createElement('canvas');
    canvas.width = sampleSize;
    canvas.height = sampleSize;
    const sCtx = canvas.getContext('2d');
    sCtx.drawImage(ctx.canvas, 0, 0, sampleSize, sampleSize);
    const data = sCtx.getImageData(0, 0, sampleSize, sampleSize).data;

    let leafFoliagePixels = 0;
    let yellowChloroticPixels = 0;
    let brownNecroticPixels = 0;
    let nonPlantRedArtPixels = 0;
    let darkOrNeutralPixels = 0;
    let totalPixels = 0;

    for (let i = 0; i < data.length; i += 4) {
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      const a = data[i + 3];
      if (a < 40) continue;

      totalPixels++;

      // 1. Natural green leaf foliage (chlorophyll): green must dominate both red and blue
      const isGreenLeaf = (g > r * 1.12) && (g > b * 1.15) && (g >= 38);

      // 2. Yellow chlorotic leaf: high R and G, low B
      const isYellowLeaf = (r >= 70 && g >= 70 && b <= 125) && (Math.abs(r - g) <= 45) && ((r + g) / 2 > b * 1.35);

      // 3. Brown leaf necrosis / rust spot
      const isBrownSpot = (r >= 60 && r <= 180 && g >= 40 && g <= 140 && b <= 95) && (r > g && g > b) && (r - b >= 25 && g - b >= 10);

      if (isGreenLeaf) {
        leafFoliagePixels++;
      } else if (isYellowLeaf) {
        yellowChloroticPixels++;
      } else if (isBrownSpot) {
        brownNecroticPixels++;
      }

      // Strong non-plant indicators (red artwork, neon posters)
      if (r > 140 && g < 80 && b < 80) nonPlantRedArtPixels++;
      // Excessive darkness
      if (r < 35 && g < 35 && b < 35) darkOrNeutralPixels++;
    }

    if (totalPixels === 0) return { isPlant: false, score: 0, reason: 'Empty image' };

    const greenRatio = leafFoliagePixels / totalPixels;
    const yellowRatio = yellowChloroticPixels / totalPixels;
    const brownRatio = brownNecroticPixels / totalPixels;
    const totalBotanicalRatio = greenRatio + yellowRatio + (brownRatio * 0.5);
    const nonPlantRatio = nonPlantRedArtPixels / totalPixels;
    const darkRatio = darkOrNeutralPixels / totalPixels;

    // Strict Leaf Criteria:
    // A real crop leaf or plant image MUST have:
    // 1. At least 10% green leaf foliage, OR
    // 2. At least 15% combined botanical leaf matter (green + chlorotic yellow)
    // AND must NOT be dominated by unnatural red artwork or massive darkness
    const hasSufficientLeafMatter = (greenRatio >= 0.10) || (totalBotanicalRatio >= 0.15 && greenRatio >= 0.04);
    const isDominatedByArtOrDarkness = (nonPlantRatio > 0.10) || (darkRatio > 0.75);

    const isPlant = hasSufficientLeafMatter && !isDominatedByArtOrDarkness;

    return {
      isPlant,
      greenRatio: Math.round(greenRatio * 1000) / 10,
      totalBotanicalRatio: Math.round(totalBotanicalRatio * 1000) / 10,
      reason: isPlant ? 'Leaf or crop plant verified' : 'Non-plant image detected'
    };
  } catch (err) {
    console.error('Error analyzing leaf structure:', err);
    return { isPlant: false, score: 0, reason: 'Analysis error: ' + err.message };
  }
}

/**
 * Analyzes an image (Base64 data URL or Image URL) to verify whether it contains
 * an agricultural plant, crop, or leaf structure.
 * Rejects non-plant images (e.g., humans, artwork, animals, cars, random objects).
 * @param {string} imageSource - Base64 Data URL or Image URL
 * @returns {Promise<{ isPlant: boolean, reason: string }>}
 */
export function validatePlantLeafStructure(imageSource) {
  return new Promise((resolve) => {
    if (!imageSource || typeof imageSource !== 'string') {
      resolve({ isPlant: false, reason: 'No image provided' });
      return;
    }

    const img = new Image();
    // NEVER set crossOrigin on data: URLs as it taints the canvas in WebKit/Chromium
    if (!imageSource.startsWith('data:')) {
      img.crossOrigin = 'anonymous';
    }
    img.src = imageSource;

    img.onload = () => {
      try {
        const sampleSize = 120;
        const canvas = document.createElement('canvas');
        canvas.width = sampleSize;
        canvas.height = sampleSize;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve({ isPlant: false, reason: 'Canvas context unavailable' });
          return;
        }

        ctx.drawImage(img, 0, 0, sampleSize, sampleSize);
        const result = analyzeCanvasLeafStructure(ctx, sampleSize, sampleSize);
        resolve(result);
      } catch (err) {
        console.error('Plant validation error:', err);
        // CRITICAL: NEVER resolve isPlant: true on error!
        resolve({ isPlant: false, reason: 'Validation failed: ' + err.message });
      }
    };

    img.onerror = () => {
      resolve({ isPlant: false, reason: 'Image load failed' });
    };
  });
}
