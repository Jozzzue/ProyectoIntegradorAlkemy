import { Router } from "express";
import {
  cambiarEstadoPedido,
  crearPedido,
  listarPedidos,
} from "../controladores/pedidos";
import { autenticar } from "../middlewares/autenticar";
import { requerirRol } from "../middlewares/requerirRol";

const router = Router();

router.post("/", autenticar, requerirRol("comprador"), crearPedido);
router.get("/", autenticar, listarPedidos);
router.patch("/:id/estado", autenticar, requerirRol("cooperativa"), cambiarEstadoPedido);

export default router;
