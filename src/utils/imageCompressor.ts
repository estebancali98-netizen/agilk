/**
 * Utilidad de compresión ligera de imágenes para reducir el uso de almacenamiento
 * Reduce imágenes de cámaras de celular (3-10MB) a Web JPEG optimizados (~30-50KB)
 */
export async function comprimirImagen(
  origen: string | File,
  maxDimension: number = 480,
  calidad: number = 0.5
): Promise<string> {
  return new Promise((resolve) => {
    // Si no es un entorno con window/Image, retornar string si existe
    if (typeof window === "undefined") {
      if (typeof origen === "string") return resolve(origen);
      return resolve("");
    }

    const img = new Image();

    img.onload = () => {
      let width = img.width;
      let height = img.height;

      // Calcular nuevas dimensiones manteniendo relación de aspecto
      if (width > height) {
        if (width > maxDimension) {
          height = Math.round((height * maxDimension) / width);
          width = maxDimension;
        }
      } else {
        if (height > maxDimension) {
          width = Math.round((width * maxDimension) / height);
          height = maxDimension;
        }
      }

      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;

      const ctx = canvas.getContext("2d");
      if (!ctx) {
        if (typeof origen === "string") return resolve(origen);
        return resolve("");
      }

      // Dibujar con suavizado
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "medium";
      ctx.drawImage(img, 0, 0, width, height);

      // Exportar en JPEG comprimido
      try {
        const dataUrl = canvas.toDataURL("image/jpeg", calidad);
        resolve(dataUrl);
      } catch {
        if (typeof origen === "string") resolve(origen);
        else resolve("");
      }
    };

    img.onerror = () => {
      if (typeof origen === "string") resolve(origen);
      else resolve("");
    };

    if (typeof origen === "string") {
      img.src = origen;
    } else {
      const url = URL.createObjectURL(origen);
      
      // We overwrite onload to also revoke the object URL
      const originalOnload = img.onload;
      img.onload = (e) => {
        if (originalOnload) originalOnload.bind(img)(e);
        URL.revokeObjectURL(url);
      };

      img.onerror = () => {
        URL.revokeObjectURL(url);
        resolve("");
      };
      img.src = url;
    }
  });
}
