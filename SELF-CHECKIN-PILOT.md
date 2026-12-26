# Nature Paradise · Self check-in — piloto de prueba

Este piloto no puede abrir el portón: el backend no ejecuta ninguna petición al proveedor. Usa dos tablas aisladas de prueba dentro del proyecto existente, sin modificar tablas, vistas o página del Mini Market. La guía pública no enlaza estas páginas de prueba.

## Flujo previsto

- Los huéspedes reciben su enlace privado en Airbnb el día anterior (o el día de llegada). El anfitrión genera una referencia de reserva, dormitorio y ventana de validez en checkin-admin.html. El mensaje de prueba no se usa con huéspedes reales.
- checkin.html muestra español, inglés, francés y alemán y enlaza a la guía existente.
- El token de 256 bits viaja en el fragmento de la URL; la validación y el consumo se realizan por POST, nunca por carga de la página o una vista previa de Airbnb. La base conserva únicamente su hash.
- La función comprueba la ventana de validez y ejecuta una única actualización condicional para registrar el uso. Revocación previa al uso solo por administradores expresamente autorizados.
- El resultado es una simulación registrada, nunca una confirmación del movimiento del portón. Las páginas usan la URL del proyecto y su llave **publicable** existente; no hay credenciales privadas en este repositorio.

## Antes de habilitar el piloto

1. La migración aislada fue aplicada al proyecto existente; se comprobó la actualización de un solo uso en una transacción revertida y que ambos roles de cliente carecen de permisos sobre las tablas.
2. El propietario autorizó expresamente reutilizar la única cuenta administradora del Mini Market; se registró en gate_admins. El acceso al Mini Market por sí solo no otorga acceso al portón.
3. Función de pruebas desplegada con verify_jwt=false: la propia función exige el token de reserva para acciones de huésped, y valida el JWT con Auth y gate_admins para cualquier acción administrativa.
4. Ejecutar pruebas de login no autorizado, acceso fuera de horario, enlace inválido, doble clic, concurrencia, revocación, vencimiento, error del servidor y vista previa del enlace. Verificar en la base que solamente se registra un consumo. Probar en iPhone y Android.
5. Ajustar el nombre y la contraseña del Wi-Fi de huéspedes, las instrucciones de devolución del control y un medio de contacto de respaldo. No almacenar datos sensibles innecesarios.

## Antes de cualquier conexión física

- Confirmar modelo y firmware del dispositivo eWeLink, tipo de orden disponible y estado del portón. Una orden que alterna abrir/parar/cerrar **no** se puede tratar como abrir. Un técnico debe verificar que la instalación es apta para apertura remota, los sensores y las protecciones funcionan, hay un modo de salida independiente y el portón no queda bloqueado por fallos de conectividad.
- Activar eWeLink Advanced y configurar una escena compatible exclusivamente de apertura. La URL del webhook es una credencial: nunca ponerla en el enlace del huésped, HTML, GitHub, mensajes ni capturas. Guardarla solo como secreto del servicio backend.
- Definir una señal confiable de estado/apertura, protección contra comandos simultáneos de distintas reservas y comportamiento seguro ante un resultado incierto. No reintentar automáticamente órdenes con resultado desconocido.
- Cambiar la ejecución piloto por un adaptador verificado y habilitado explícitamente por la administración. Mantener registro de solicitud y, por separado, resultado del dispositivo; no afirmar que el portón se abrió solo por recibir HTTP 200. Realizar pruebas presenciales con un responsable antes de entregar accesos a huéspedes.
- Wi-Fi de huéspedes separado de la red del control y administración; si el punto exterior está cerca de la bomba, emplear instalación y equipo adecuados al entorno y probar la cobertura desde la calle.

## Estado de este borrador

Sintaxis frontend y cuatro pruebas automáticas con servicios simulados comprobadas. La función de prueba está desplegada; se comprobó el consumo único y los permisos de tablas en Supabase. El panel comprueba únicamente la presencia y estructura de la URL de eWeLink sin exponerla o activarla. La prueba presencial de extremo a extremo y la activación física siguen pendientes; esta versión NO ejecuta órdenes reales.
