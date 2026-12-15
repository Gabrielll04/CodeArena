export function formatSeconds(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

export function formatDuration(ms: number | null | undefined): string {
  if (ms === null || ms === undefined) return '-';
  const seconds = ms / 1000;
  if (seconds < 60) return `${seconds.toFixed(1).replace('.', ',')} s`;
  return `${Math.floor(seconds / 60)} min ${Math.round(seconds % 60)} s`;
}

export function formatXP(xp: number): string {
  return xp.toLocaleString('pt-BR');
}

export function plural(count: number, singular: string, pluralForm = `${singular}s`): string {
  return `${count} ${count === 1 ? singular : pluralForm}`;
}

type SaveFilePicker = (options: {
  suggestedName: string;
  types?: { description: string; accept: Record<string, string[]> }[];
}) => Promise<{ createWritable: () => Promise<{ write: (data: Blob) => Promise<void>; close: () => Promise<void> }> }>;

/**
 * Salva um arquivo gerado no navegador. `content` pode ser uma função: se ela falhar, o professor vê o erro em vez de
 * um botão que não faz nada.
 *
 * No Chrome e no Edge usa o "Salvar como" (File System Access API). O download comum por link passa pelo limite de
 * "vários downloads" do navegador: depois de alguns arquivos na mesma aba, ele bloqueia em silêncio e o botão parece
 * morto. Nos outros navegadores (e nos testes automáticos, que não têm diálogo) fica o link.
 */
export async function downloadFile(filename: string, content: string | (() => string), type = 'application/json'): Promise<void> {
  let text: string;
  try {
    text = typeof content === 'function' ? content() : content;
  } catch (err) {
    console.error(err);
    window.alert(`Não foi possível gerar o arquivo ${filename}: ${(err as Error).message}`);
    return;
  }
  const blob = new Blob([text], { type });

  const picker = (window as unknown as { showSaveFilePicker?: SaveFilePicker }).showSaveFilePicker;
  if (typeof picker === 'function' && !navigator.webdriver) {
    try {
      const extension = filename.slice(filename.lastIndexOf('.'));
      const handle = await picker({ suggestedName: filename, types: [{ description: filename, accept: { [type]: [extension] } }] });
      const writable = await handle.createWritable();
      await writable.write(blob);
      await writable.close();
      return;
    } catch (err) {
      // Cancelou o "Salvar como": não baixa nada. Qualquer outro problema: tenta o download comum.
      if ((err as DOMException).name === 'AbortError') return;
      console.warn('Salvar como falhou, usando download comum', err);
    }
  }

  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

export function slugify(text: string, fallback = 'item'): string {
  return (
    text
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 48) || fallback
  );
}
