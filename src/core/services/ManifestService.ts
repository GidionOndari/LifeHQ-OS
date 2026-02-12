export class ManifestService {
  private static currentUrl: string | null = null;

  static async updateManifest(discreetMode: boolean, iconSet: 'calculator' | 'weather' | 'notes' = 'calculator'): Promise<void> {
    if (!discreetMode) {
      this.setManifest('/manifest.json');
      return;
    }

    const names = {
      calculator: { name: 'Calculator', short_name: 'Calc' },
      weather: { name: 'Weather', short_name: 'Weather' },
      notes: { name: 'Notes', short_name: 'Notes' }
    } as const;

    const manifest = {
      ...names[iconSet],
      start_url: '/',
      display: 'standalone',
      theme_color: '#000000',
      background_color: '#ffffff',
      icons: [
        { src: `/icons/discreet/${iconSet}-192.png`, sizes: '192x192', type: 'image/png' },
        { src: `/icons/discreet/${iconSet}-512.png`, sizes: '512x512', type: 'image/png' }
      ]
    };

    const blob = new Blob([JSON.stringify(manifest)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    this.setManifest(url);
    if (this.currentUrl?.startsWith('blob:')) URL.revokeObjectURL(this.currentUrl);
    this.currentUrl = url;
  }

  private static setManifest(href: string): void {
    const link = document.querySelector<HTMLLinkElement>('link[rel="manifest"]') ?? document.createElement('link');
    link.rel = 'manifest';
    link.href = href;
    if (!link.parentNode) document.head.appendChild(link);
  }
}
