import Phaser from 'phaser';

/** Bakes a soft coloured halo of each texture's silhouette into `<key>_glow`, padded so its centre matches the source. */
export function makeGlowTextures(scene: Phaser.Scene, keys: string[], color: string, radius: number, blur: number): void {
  const pad = radius + blur * 2;
  for (const key of keys) {
    const src = scene.textures.get(key).getSourceImage() as HTMLImageElement;
    const w = src.width + pad * 2;
    const h = src.height + pad * 2;
    const solid = document.createElement('canvas');
    solid.width = w;
    solid.height = h;
    const sc = solid.getContext('2d')!;
    for (let a = 0; a < 16; a++) {
      const t = (a / 16) * Math.PI * 2;
      sc.drawImage(src, pad + Math.cos(t) * radius, pad + Math.sin(t) * radius);
    }
    sc.drawImage(src, pad, pad);
    sc.globalCompositeOperation = 'source-in';
    sc.fillStyle = color;
    sc.fillRect(0, 0, w, h);

    const tex = scene.textures.createCanvas(`${key}_glow`, w, h)!;
    const ctx = tex.getContext();
    ctx.filter = `blur(${blur}px)`;
    ctx.drawImage(solid, 0, 0);
    ctx.filter = 'none';
    ctx.drawImage(solid, 0, 0);
    tex.refresh();
  }
}
