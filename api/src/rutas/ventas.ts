import { Router } from "express";
import { listarVentas } from "../controladores/ventas";
import { autenticar } from "../middlewares/autenticar";
import { requerirRol } from "../middlewares/requerirRol";

const router = Router();

router.get("/", autenticar, requerirRol("cooperativa"), listarVentas);

export default router;
