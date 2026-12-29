import Phaser from 'phaser';

const files = import.meta.glob('../assets/art/*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;

/** Queue every painted image; the texture key is the file name. */
export function loadArt(scene: Phaser.Scene): void {
  for (const [path, url] of Object.entries(files)) {
    scene.load.image(path.split('/').pop()!.replace('.webp', ''), url);
  }
}
