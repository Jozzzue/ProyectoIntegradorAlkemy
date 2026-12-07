import { Router } from "express";
import {
  actualizarProducto,
  crearProducto,
  darDeBajaProducto,
  listarProductos,
} from "../controladores/productos";
import { autenticar } from "../middlewares/autenticar";
import { requerirRol } from "../middlewares/requerirRol";

const router = Router();

router.post("/", autenticar, requerirRol("cooperativa"), crearProducto);
router.get("/", autenticar, listarProductos);
router.patch("/:id", autenticar, requerirRol("cooperativa"), actualizarProducto);
router.delete("/:id", autenticar, requerirRol("cooperativa"), darDeBajaProducto);

export default router;
