import { Router } from "express";
import { crearPedido } from "../controladores/pedidos";
import { autenticar } from "../middlewares/autenticar";
import { requerirRol } from "../middlewares/requerirRol";

const router = Router();

router.post("/", autenticar, requerirRol("comprador"), crearPedido);

export default router;
