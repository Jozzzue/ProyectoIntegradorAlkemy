import app from "./app";
import { obtenerSecretoJwt } from "./seguridad/jwt";

obtenerSecretoJwt();
const port = Number(process.env.PORT ?? 3000);

app.listen(port, () => {
  console.log(`API listening on port ${port}`);
});
