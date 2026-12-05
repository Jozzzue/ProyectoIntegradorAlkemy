import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";

const longitudSal = 16;
const longitudHash = 64;
const opcionesScrypt = { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };
const salFicticia = Buffer.alloc(longitudSal);
const hashFicticio = `scrypt$${salFicticia.toString("base64")}$${Buffer.alloc(longitudHash).toString("base64")}`;

function derivarClave(contraseña: string, sal: Buffer): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(contraseña, sal, longitudHash, opcionesScrypt, (error, clave) => {
      if (error) return reject(error);

      resolve(clave);
    });
  });
}

/**
 * Crea un hash scrypt de contraseña con una sal aleatoria.
 */
export async function crearHashContraseña(contraseña: string): Promise<string> {
  const sal = randomBytes(longitudSal);
  const clave = await derivarClave(contraseña, sal);

  return `scrypt$${sal.toString("base64")}$${clave.toString("base64")}`;
}

/**
 * Verifica una contraseña; también deriva una clave con una sal ficticia si el usuario no existe.
 */
export async function verificarContraseña(contraseña: string, hash: string | undefined): Promise<boolean> {
  const hashAComparar = hash ?? hashFicticio;
  const [algoritmo, salBase64, claveBase64, ...resto] = hashAComparar.split("$");

  if (algoritmo !== "scrypt" || !salBase64 || !claveBase64 || resto.length > 0) {
    throw new Error("El hash de contraseña almacenado no tiene un formato válido.");
  }

  const sal = Buffer.from(salBase64, "base64");
  const claveEsperada = Buffer.from(claveBase64, "base64");

  if (sal.length !== longitudSal || claveEsperada.length !== longitudHash) {
    throw new Error("El hash de contraseña almacenado no tiene longitudes válidas.");
  }

  const claveDerivada = await derivarClave(contraseña, sal);
  const coincide = timingSafeEqual(claveDerivada, claveEsperada);

  return hash !== undefined && coincide;
}
