export interface ImagemComprimida {
  dataUrl: string;
  bytes: number;
  largura: number;
  altura: number;
}

export interface OpcoesCompressao {
  /** Maior lado em px (padrão 1400 – nítido em telas retina para cards). */
  ladoMaximo?: number;
  /** Tamanho máximo do arquivo final em bytes (padrão 700 KB; o doc do Firestore aceita 1 MiB). */
  bytesMaximos?: number;
}

function exportar(canvas: HTMLCanvasElement, tipo: string, q: number): Promise<Blob> {
  return new Promise((res, rej) =>
    canvas.toBlob((b) => (b ? res(b) : rej(new Error('Falha ao comprimir a imagem'))), tipo, q),
  );
}

/** WebP quando o navegador suporta; no Safari/iPhone (que devolveria PNG), JPEG. */
async function toBlob(canvas: HTMLCanvasElement, q: number): Promise<Blob> {
  const webp = await exportar(canvas, 'image/webp', q);
  return webp.type === 'image/webp' ? webp : exportar(canvas, 'image/jpeg', q);
}

function toDataUrl(blob: Blob): Promise<string> {
  return new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(r.result as string);
    r.onerror = () => rej(r.error);
    r.readAsDataURL(blob);
  });
}

/**
 * Redimensiona (só se passar do limite) e converte para WebP com qualidade
 * alta (0.92 → desce só se necessário para caber no limite). Visualmente sem perdas.
 */
export async function comprimirImagem(file: Blob, opts: OpcoesCompressao = {}): Promise<ImagemComprimida> {
  if (file.type && !file.type.startsWith('image/')) throw new Error('O arquivo precisa ser uma imagem');
  const bytesMax = opts.bytesMaximos ?? 700 * 1024;
  let lado = opts.ladoMaximo ?? 1400;

  const bmp = await createImageBitmap(file);
  try {
    for (let tentativa = 0; tentativa < 6; tentativa++) {
      const escala = Math.min(1, lado / Math.max(bmp.width, bmp.height));
      const w = Math.round(bmp.width * escala);
      const h = Math.round(bmp.height * escala);
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d')!;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(bmp, 0, 0, w, h);

      for (const q of [0.92, 0.88, 0.84, 0.8]) {
        const blob = await toBlob(canvas, q);
        if (blob.size <= bytesMax) {
          return { dataUrl: await toDataUrl(blob), bytes: blob.size, largura: w, altura: h };
        }
      }
      lado = Math.round(lado * 0.85);
    }
  } finally {
    bmp.close();
  }
  throw new Error('Não foi possível reduzir a imagem o suficiente');
}
