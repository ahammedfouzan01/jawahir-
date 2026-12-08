/**
 * Compress an uploaded image in the browser before storing it.
 *
 * Photos were previously inserted as raw base64 data URIs, which could exceed
 * database/request limits and surfaced as "Failed query" errors (e.g. when
 * creating a committee member). This downscales and re-encodes the file so the
 * stored string stays comfortably small.
 */
export async function fileToCompressedDataUrl(
  file: File,
  maxSize = 640,
  quality = 0.72
): Promise<string> {
  const readAsDataUrl = () =>
    new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result ?? ""));
      reader.onerror = () => reject(new Error("Could not read that file."));
      reader.readAsDataURL(file);
    });

  const original = await readAsDataUrl();

  // SVG and GIF cannot be safely re-encoded through a canvas.
  if (file.type === "image/svg+xml" || file.type === "image/gif") {
    if (original.length > 400_000) {
      throw new Error("That image is too large. Please choose a smaller file.");
    }
    return original;
  }

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error("Could not read that image."));
      image.src = original;
    });

    const ratio = Math.min(1, maxSize / Math.max(img.width, img.height));
    const width = Math.max(1, Math.round(img.width * ratio));
    const height = Math.max(1, Math.round(img.height * ratio));

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return original;
    ctx.drawImage(img, 0, 0, width, height);

    let out = canvas.toDataURL("image/jpeg", quality);
    // Step down quality once more if still heavy.
    if (out.length > 200_000) out = canvas.toDataURL("image/jpeg", 0.55);
    if (out.length > 350_000) {
      throw new Error("That image is too large even after compression.");
    }
    return out;
  } catch {
    if (original.length > 350_000) {
      throw new Error("That image is too large. Please choose a smaller file.");
    }
    return original;
  }
}
