// What the plastic and the metal mirror: the studio of studio.ts, worked out offline (scripts/look/air.mjs).
import { CubeUVReflectionMapping, DataTexture, DataUtils, HalfFloatType, LinearFilter, RGBAFormat, type Mapping } from 'three';
import packed from './model/air.json';
import { inflate } from './unpack';

export const loadAir = async (): Promise<DataTexture> => {
  const { width, height, top, data } = packed;
  const bytes = await inflate(data);
  // A byte is the root of the light, so the dark keeps its steps.
  const light = Uint16Array.from({ length: 256 }, (_, i) => DataUtils.toHalfFloat((i / 255) ** 2 * top));
  const pixels = new Uint16Array(width * height * 4).fill(DataUtils.toHalfFloat(1));
  for (let c = 0; c < 3; c++) {
    let value = 0;
    for (let i = 0; i < width * height; i++) {
      value = (value + bytes[c * width * height + i]) & 255;
      pixels[i * 4 + c] = light[value];
    }
  }
  const texture = new DataTexture(pixels, width, height, RGBAFormat, HalfFloatType, CubeUVReflectionMapping as unknown as Mapping);
  texture.magFilter = texture.minFilter = LinearFilter;
  texture.needsUpdate = true;
  return texture;
};
