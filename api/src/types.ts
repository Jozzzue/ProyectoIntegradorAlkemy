export type RolUsuario = "cooperativa" | "comprador";

export interface UsuarioAutenticado {
  id: number;
  rol: RolUsuario;
  cooperativaId: number | null;
}

export interface RespuestaLogin {
  token: string;
  rol: RolUsuario;
  cooperativaId: number | null;
}

declare module "express-serve-static-core" {
  interface Request {
    usuario?: UsuarioAutenticado;
  }
}
