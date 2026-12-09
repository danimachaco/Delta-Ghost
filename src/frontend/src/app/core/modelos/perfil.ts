/** Perfil del corredor → GET y PUT /api/perfil (PS-93, `PerfilResponse` del backend) */
export interface Perfil {
  id: string;
  nombre: string;
  email: string;
  username: string;
  pesoKg: number | null;
  alturaCm: number | null;
  /** Frase personal que se enseña en el perfil */
  lema: string | null;
  /** Foto como data URL, o null si no tiene */
  foto: string | null;
  /** Fecha ISO de alta en la app */
  fechaRegistro: string;
}

/** Datos que se envían al guardar el perfil (sustituyen a los anteriores) */
export interface DatosPerfil {
  nombre: string;
  username: string;
  pesoKg: number | null;
  alturaCm: number | null;
  lema: string | null;
  foto: string | null;
}
