import type { Memorial, Memory } from '@bowie/firebase';

export function generateMemoryBookHTML(memorial: Memorial, memories: Memory[]): string {
  const sorted = [...memories].sort(
    (a, b) => (a.createdAt?.seconds ?? 0) - (b.createdAt?.seconds ?? 0)
  );

  const memoriesHTML = sorted.map((m) => {
    const date = m.createdAt?.toDate?.()?.toLocaleDateString('pt-BR', {
      day: '2-digit', month: 'long', year: 'numeric',
    }) ?? '';
    const photoHTML = m.mediaUrls[0]
      ? `<img src="${m.mediaUrls[0].url}" style="width:100%;max-height:300px;object-fit:cover;border-radius:12px;margin-bottom:12px;" />`
      : '';
    const tagsHTML = m.tags && m.tags.length > 0
      ? `<p style="color:#9ca3af;font-size:12px;margin-top:8px;">${m.tags.map((t) => `#${t}`).join(' ')}</p>`
      : '';
    return `
      <div style="page-break-inside:avoid;margin-bottom:32px;padding:24px;background:#faf8f5;border-radius:16px;">
        ${photoHTML}
        <p style="color:#6b7280;font-size:12px;margin-bottom:8px;">${date} · ${m.authorName}</p>
        <p style="color:#374151;font-size:16px;line-height:1.6;">${m.text}</p>
        ${tagsHTML}
        ${m.aiResponse ? `<p style="color:#3b82f6;font-size:14px;margin-top:12px;padding:12px;background:#eff6ff;border-radius:8px;">${m.aiResponse.text}</p>` : ''}
      </div>
    `;
  }).join('');

  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8" />
      <style>
        body { font-family: Georgia, serif; margin: 0; padding: 32px; background: white; color: #1e3a5f; }
        h1 { font-size: 48px; text-align: center; margin-bottom: 4px; }
        .subtitle { text-align: center; color: #6b7280; letter-spacing: 0.2em; text-transform: uppercase; font-size: 12px; margin-bottom: 8px; }
        .hero { width: 100%; max-height: 400px; object-fit: cover; border-radius: 16px; margin: 24px 0; }
        .section-title { font-size: 24px; margin: 32px 0 16px; border-bottom: 2px solid #dbeafe; padding-bottom: 8px; }
      </style>
    </head>
    <body>
      <h1>${memorial.name}</h1>
      <p class="subtitle">— Living Memorial —</p>
      ${memorial.heroImageUrl ? `<img class="hero" src="${memorial.heroImageUrl}" />` : ''}
      <p style="text-align:center;color:#6b7280;">${memorial.species}${memorial.breed ? ' · ' + memorial.breed : ''}</p>

      <h2 class="section-title">Lembranças</h2>
      ${memoriesHTML || '<p style="color:#9ca3af;">Nenhuma lembrança registrada.</p>'}

      <p style="text-align:center;color:#9ca3af;margin-top:48px;font-size:12px;">
        Gerado com Bowie Forever • ${new Date().toLocaleDateString('pt-BR')}
      </p>
    </body>
    </html>
  `;
}
