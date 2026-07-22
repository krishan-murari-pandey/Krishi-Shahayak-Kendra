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
