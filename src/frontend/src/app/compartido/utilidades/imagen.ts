/** Lado máximo de la foto de perfil en píxeles: de sobra para un avatar y pesa muy poco */
export const LADO_FOTO = 320;

/**
 * Reduce una foto del móvil antes de subirla (PS-94): la recorta en cuadrado por el centro, la deja
 * en LADO_FOTO × LADO_FOTO y la convierte a JPEG. Una foto de 4 MB de la cámara pasa a unos 30 KB,
 * que es lo que acepta el backend como foto de perfil (PS-93).
 */
export async function reducirFoto(archivo: File, lado = LADO_FOTO): Promise<string> {
  if (!archivo.type.startsWith('image/')) {
    throw new Error('El archivo no es una imagen.');
  }
  const imagen = await createImageBitmap(archivo);
  const corte = Math.min(imagen.width, imagen.height);
  const lienzo = document.createElement('canvas');
  lienzo.width = lado;
  lienzo.height = lado;
  const contexto = lienzo.getContext('2d');
  if (!contexto) {
    throw new Error('Este navegador no puede preparar la foto.');
  }
  contexto.drawImage(
    imagen,
    (imagen.width - corte) / 2,
    (imagen.height - corte) / 2,
    corte,
    corte,
    0,
    0,
    lado,
    lado,
  );
  imagen.close();
  return lienzo.toDataURL('image/jpeg', 0.82);
}
