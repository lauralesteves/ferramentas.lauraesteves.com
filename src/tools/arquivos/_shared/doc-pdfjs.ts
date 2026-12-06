/**
 * Carrega o pdf.js sob demanda (só nas ferramentas que precisam) e aponta o
 * worker para o arquivo empacotado pelo Vite. Nada sai do navegador.
 */
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

type PdfJs = typeof import('pdfjs-dist');

let loading: Promise<PdfJs> | null = null;

export function loadPdfJs(): Promise<PdfJs> {
  if (!loading) {
    loading = import('pdfjs-dist').then((pdfjs) => {
      pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;
      return pdfjs;
    });
  }
  return loading;
}

export type PdfDocument = Awaited<ReturnType<PdfJs['getDocument']>['promise']>;

/** Abre um PDF a partir dos bytes. Copia o buffer porque o pdf.js o transfere ao worker. */
export async function openPdf(
  bytes: ArrayBuffer,
  password?: string,
): Promise<PdfDocument> {
  const pdfjs = await loadPdfJs();
  return pdfjs.getDocument({
    data: new Uint8Array(bytes.slice(0)),
    password,
  }).promise;
}

/** Diz se o erro é de senha: 'pedir' (falta senha) ou 'errada'. */
export function passwordProblem(error: unknown): 'pedir' | 'errada' | null {
  const err = error as { name?: string; code?: number };
  if (err?.name !== 'PasswordException') return null;
  return err.code === 2 ? 'errada' : 'pedir';
}

/** Libera o worker e a memória do documento. */
export async function closePdf(doc: PdfDocument): Promise<void> {
  await doc.loadingTask.destroy();
}

/** Renderiza uma página em uma imagem (data URL) com largura máxima em px. */
export async function renderPageThumbnail(
  doc: PdfDocument,
  pageNumber: number,
  maxWidth = 160,
): Promise<string> {
  const page = await doc.getPage(pageNumber);
  const base = page.getViewport({ scale: 1 });
  const scale = Math.min(2, maxWidth / base.width);
  const viewport = page.getViewport({ scale });
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.floor(viewport.width));
  canvas.height = Math.max(1, Math.floor(viewport.height));
  await page.render({ canvas, viewport }).promise;
  const url = canvas.toDataURL('image/jpeg', 0.8);
  page.cleanup();
  return url;
}

/** Mensagem amigável para erros comuns ao abrir PDFs. */
export function pdfErrorMessage(error: unknown): string {
  const name = (error as { name?: string })?.name ?? '';
  const message = (error as { message?: string })?.message ?? '';
  if (name === 'PasswordException' || /encrypt|password/i.test(message)) {
    return 'Este PDF está protegido por senha. Remova a senha antes de usar a ferramenta.';
  }
  if (name === 'InvalidPDFException' || /invalid pdf/i.test(message)) {
    return 'O arquivo não parece ser um PDF válido.';
  }
  return 'Não foi possível ler este PDF.';
}
