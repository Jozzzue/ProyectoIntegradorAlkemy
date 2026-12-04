# crear-backlog.ps1
# Crea las etiquetas y las 14 historias del backlog de Feria Andina como issues
# y las agrega al proyecto de GitHub.
#
# Uso (desde la raíz del repo clonado, con gh autenticado y el scope "project"):
#   .\scripts\crear-backlog.ps1 -ProyectoNumero 1
#
# El número del proyecto sale de:  gh project list --owner "@me"

param(
  [Parameter(Mandatory = $true)][int]$ProyectoNumero,
  [string]$Owner = "@me"
)

[Console]::OutputEncoding = [System.Text.UTF8Encoding]::new()
$OutputEncoding = [Console]::OutputEncoding

$repo = gh repo view --json nameWithOwner -q .nameWithOwner
if (-not $repo) { throw "Ejecutalo dentro del repo clonado y con gh autenticado." }
Write-Host "Repo: $repo"

# ---------- Etiquetas ----------
$etiquetas = @(
  @("back", "1d76db"), @("front", "0e8a16"), @("qa", "fbca04"),
  @("devops", "5319e7"), @("docs", "c5def5"),
  @("prio-alta", "b60205"), @("prio-media", "d93f0b"), @("prio-baja", "fef2c0"),
  @("est-s", "ededed"), @("est-m", "cfcfcf"), @("est-l", "9e9e9e")
)
foreach ($e in $etiquetas) {
  gh label create $e[0] --color $e[1] --force | Out-Null
}

# ---------- Historias (en el mismo orden que docs/plan.md) ----------
$historias = @(
  @{
    titulo = "Estructura base del repo y scripts"
    labels = @("devops", "prio-alta", "est-s")
    cuerpo = @'
**Como** equipo, **quiero** una estructura base común (api/ y web/), **para** trabajar en paralelo sin pisarnos.

**Estimación:** S

**Criterios de aceptación**
- api/ y web/ tienen su propio package.json con los scripts start:dev, test, lint y build.
- ESLint falla si aparece un `any` en el código TypeScript.
- .env está en .gitignore y existe .env.example con los nombres de las variables, sin valores.
- El README base indica requisitos y cómo levantar api y web.
'@
  },
  @{
    titulo = "RF1 · Login con dos roles (API)"
    labels = @("back", "prio-alta", "est-m")
    cuerpo = @'
**Como** usuario, **quiero** iniciar sesión como cooperativa o comprador, **para** acceder solo a las funciones de mi rol.

**Estimación:** M

**Criterios de aceptación**
- POST /login con credenciales válidas responde 200 con un token que incluye el rol y, si es cooperativa, su cooperativaId.
- Credenciales inválidas responden 401 con { error }, sin decir qué dato falló.
- Un endpoint de cooperativa llamado con token de comprador responde 403; sin token, 401.
- El secreto de firma viene de una variable de entorno, no del repo.
'@
  },
  @{
    titulo = "RF1 · Pantalla de login por rol (front)"
    labels = @("front", "prio-alta", "est-s")
    cuerpo = @'
**Como** usuario, **quiero** una pantalla de login, **para** entrar a la app según mi rol.

**Estimación:** S

**Criterios de aceptación**
- Con login correcto, el comprador va al catálogo y la cooperativa a sus productos.
- Con credenciales inválidas se muestra el error con role="alert".
- El token y el rol viven en Redux, no en useState local.
- Se usa bien en un ancho de 360 px.
'@
  },
  @{
    titulo = "RF2 · ABM de productos con stock (API)"
    labels = @("back", "prio-alta", "est-m")
    cuerpo = @'
**Como** cooperativa, **quiero** crear, editar y dar de baja mis productos con su stock, **para** mantener el catálogo al día.

**Estimación:** M

**Criterios de aceptación**
- Crear con nombre, precio > 0 y stock entero >= 0 responde 201; datos inválidos responden 400 con { error }.
- Editar o dar de baja un producto de otra cooperativa responde 404.
- GET /productos filtra por cooperativaId, pagina de a 20 y trae solo las columnas que usa el front.
- Todas las consultas SQL son parametrizadas.
'@
  },
  @{
    titulo = "RF2 · Catálogo y gestión de productos (front)"
    labels = @("front", "prio-alta", "est-m")
    cuerpo = @'
**Como** comprador, **quiero** ver los productos de una cooperativa; **como** cooperativa, **quiero** gestionarlos, **para** vender lo que tengo en stock.

**Estimación:** M

**Criterios de aceptación**
- Cada producto muestra nombre, precio en pesos y stock; con stock 0 muestra «Sin stock».
- El slice catalogo maneja carga, éxito y error con createAsyncThunk.
- La cooperativa puede crear y editar productos desde un formulario con validación.
- Hay un test con Testing Library para el caso sin stock.
'@
  },
  @{
    titulo = "RF3 · Crear y confirmar pedido (API)"
    labels = @("back", "prio-alta", "est-l")
    cuerpo = @'
**Como** comprador, **quiero** armar un pedido y confirmarlo, **para** recibir productos de una cooperativa.

**Estimación:** L

**Decisión del equipo (a confirmar):** el stock se descuenta al crear/confirmar el pedido.

**Criterios de aceptación**
- POST /pedidos con items válidos responde 201 con estado "recibido" y el total calculado en el servidor.
- Una cantidad mayor al stock responde 409 y el stock no cambia.
- Items vacío, cantidad <= 0 o decimal, o productos de distintas cooperativas responden 400.
- Crear el pedido y descontar el stock ocurre en una transacción: si algo falla, no queda nada a medias.
- Hay un test de integración con base de prueba para el caso 409.
'@
  },
  @{
    titulo = "RF3 · Carrito y confirmación del pedido (front)"
    labels = @("front", "prio-alta", "est-m")
    cuerpo = @'
**Como** comprador, **quiero** agregar productos a un carrito y confirmar el pedido, **para** pedir sin anotar en un cuaderno.

**Estimación:** M

**Criterios de aceptación**
- Se pueden agregar y quitar productos y el total se actualiza.
- No deja pedir más que el stock visible; si la API responde 409 se muestra un mensaje claro.
- Al confirmar, se muestra el número de pedido.
- El estado del carrito vive en Redux.
'@
  },
  @{
    titulo = "RF4 · Cambio de estado del pedido (API)"
    labels = @("back", "prio-alta", "est-m")
    cuerpo = @'
**Como** cooperativa, **quiero** cambiar el estado de un pedido, **para** que el comprador sepa en qué etapa está.

**Estimación:** M

**Criterios de aceptación**
- Solo puede pasar de recibido a preparado y de preparado a entregado, en ese orden; cualquier otro salto responde 409.
- Si el pedido es de otra cooperativa, responde 404.
- Un comprador que intenta cambiar el estado recibe 403.
- El cambio queda registrado con fecha y hora.
'@
  },
  @{
    titulo = "RF4 · Bandeja de pedidos de la cooperativa (front)"
    labels = @("front", "prio-alta", "est-m")
    cuerpo = @'
**Como** cooperativa, **quiero** ver mis pedidos y avanzar su estado desde el celular, **para** trabajar en la feria sin computadora.

**Estimación:** M

**Criterios de aceptación**
- Lista solo los pedidos de mi cooperativa con su estado actual.
- Cada pedido ofrece solo la acción siguiente (Preparar o Entregar); tras "entregado" no hay acción.
- Si la API responde un error, se muestra el mensaje.
- Se usa bien en un ancho de 360 px.
'@
  },
  @{
    titulo = "RF5 · Ventas por producto y por mes (API)"
    labels = @("back", "prio-media", "est-m")
    cuerpo = @'
**Como** cooperativa, **quiero** ver las ventas por producto y por mes, **para** saber qué se vende más.

**Estimación:** M

**Decisión del equipo (a confirmar):** qué cuenta como venta (propuesta: pedidos en estado "entregado").

**Criterios de aceptación**
- GET /ventas devuelve, para la cooperativa del token, unidades e importe agrupados por producto y por mes.
- Un test con pedidos de dos meses distintos (incluido el cambio de mes) comprueba la agrupación.
- No incluye datos de otras cooperativas.
'@
  },
  @{
    titulo = "RF5 · Panel de ventas (front)"
    labels = @("front", "prio-media", "est-m")
    cuerpo = @'
**Como** cooperativa, **quiero** un panel con mis ventas, **para** decidir qué producir.

**Estimación:** M

**Criterios de aceptación**
- Muestra ventas por producto y por mes con los datos del endpoint.
- Tiene estados de carga y error; sin ventas muestra «Todavía no hay ventas».
- Es legible en celular (tabla con scroll horizontal o tarjetas).
'@
  },
  @{
    titulo = "Pipeline de CI en GitHub Actions"
    labels = @("devops", "prio-alta", "est-m")
    cuerpo = @'
**Como** equipo, **quiero** un pipeline que corra lint, tests y build en cada PR, **para** que main esté siempre en verde.

**Estimación:** M

**Criterios de aceptación**
- .github/workflows/ci.yml corre npm ci, lint, test y build en api/ y web/ en cada PR hacia main.
- permissions: contents: read, y las versiones de las actions verificadas en sus repos oficiales.
- Romper un test a propósito deja el PR en rojo.
- main exige el check en verde para mergear (regla de rama).
'@
  },
  @{
    titulo = "README verificado y OpenAPI actualizado"
    labels = @("docs", "prio-alta", "est-m")
    cuerpo = @'
**Como** persona nueva en el equipo, **quiero** un README y un OpenAPI que digan la verdad, **para** levantar el proyecto sin preguntar.

**Estimación:** M

**Criterios de aceptación**
- Seguir el README en una carpeta limpia levanta api y web; se anota cada paso que falló.
- docs/openapi.yaml incluye todos los endpoints con sus códigos de respuesta y coincide con las rutas.
- Las funciones con reglas de negocio tienen TSDoc.
- El README tiene una sección «Próximos pasos» (pagos, envíos, notificaciones, app nativa).
'@
  },
  @{
    titulo = "Bitácora, impacto de la IA y cheatsheet"
    labels = @("docs", "prio-media", "est-s")
    cuerpo = @'
**Como** equipo, **quiero** registrar decisiones e impacto de la IA mientras trabajamos, **para** poder defenderlas en la demo.

**Estimación:** S

**Criterios de aceptación**
- docs/bitacora.md tiene una entrada por decisión importante (fecha, quién, herramienta, prompt, decisión, cómo se verificó), escrita durante el proyecto.
- docs/impacto.md mide al menos 5 tareas (estimado sin IA, real con IA, errores, retrabajo).
- Cada skill de .agents/skills/ tiene nombre, descripción y fue usada al menos una vez.
- docs/cheatsheet.md cabe en una página.
'@
  }
)

# ---------- Crear issues y sumarlos al proyecto ----------
foreach ($h in $historias) {
  $payload = @{ title = $h.titulo; body = $h.cuerpo; labels = $h.labels } | ConvertTo-Json -Depth 4
  $resp = $payload | gh api "repos/$repo/issues" -X POST --input - | ConvertFrom-Json
  gh project item-add $ProyectoNumero --owner $Owner --url $resp.html_url | Out-Null
  Write-Host ("#{0} {1}" -f $resp.number, $h.titulo)
}

Write-Host "Listo: $($historias.Count) historias creadas y agregadas al proyecto $ProyectoNumero."