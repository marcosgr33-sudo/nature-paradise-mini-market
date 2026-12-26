# Nature Paradise · Self check-in — piloto no publicado

Este módulo se mantiene en una rama independiente. No abre el portón ni modifica la guía pública, el Mini Market ni la base de datos de producción. No instalar el SQL ni desplegar la función sin validar un entorno de pruebas.

## Flujo previsto

- Los huéspedes reciben su enlace privado en Airbnb el día anterior (o el día de llegada). El anfitrión genera una referencia de reserva, dormitorio y ventana de validez en checkin-admin.html. El mensaje de prueba no se usa con huéspedes reales.
- checkin.html muestra español, inglés, francés y alemán y enlaza a la guía existente.
- El token de 256 bits viaja en el fragmento de la URL; la validación y el consumo se realizan por POST, nunca por carga de la página o una vista previa de Airbnb. La base conserva únicamente su hash.
- La función comprueba la ventana de validez y ejecuta una única actualización condicional para registrar el uso. Revocación previa al uso solo por administradores expresamente autorizados.
- El resultado es una simulación registrada, nunca una confirmación del movimiento del portón. Las páginas usan la URL del proyecto y su llave **publicable** existente; no hay credenciales privadas en este repositorio.

## Antes de habilitar el piloto

1. Probar la migración en una instancia aislada, sin aplicar el esquema a la base productiva. Limitar la función a sus tablas propias; configurar el origen y URL de pruebas.
2. Autorizar expresamente una cuenta administrativa existente de Supabase en gate_admins. El acceso al Mini Market por sí solo no autoriza a administrar el portón.
3. Desplegar la función de pruebas con verify_jwt=false: la propia función exige el token de reserva para acciones de huésped, y valida el JWT con Auth y gate_admins para cualquier acción administrativa.
4. Ejecutar pruebas de login no autorizado, acceso fuera de horario, enlace inválido, doble clic, concurrencia, revocación, vencimiento, error del servidor y vista previa del enlace. Verificar en la base que solamente se registra un consumo. Probar en iPhone y Android.
5. Ajustar el nombre y la contraseña del Wi-Fi de huéspedes, las instrucciones de devolución del control y un medio de contacto de respaldo. No almacenar datos sensibles innecesarios.

## Antes de cualquier conexión física

- Confirmar modelo y firmware del dispositivo eWeLink, tipo de orden disponible y estado del portón. Una orden que alterna abrir/parar/cerrar **no** se puede tratar como abrir. Un técnico debe verificar que la instalación es apta para apertura remota, los sensores y las protecciones funcionan, hay un modo de salida independiente y el portón no queda bloqueado por fallos de conectividad.
- Activar eWeLink Advanced y configurar una escena compatible exclusivamente de apertura. La URL del webhook es una credencial: nunca ponerla en el enlace del huésped, HTML, GitHub, mensajes ni capturas. Guardarla solo como secreto del servicio backend.
- Definir una señal confiable de estado/apertura, protección contra comandos simultáneos de distintas reservas y comportamiento seguro ante un resultado incierto. No reintentar automáticamente órdenes con resultado desconocido.
- Cambiar la ejecución piloto por un adaptador verificado y habilitado explícitamente por la administración. Mantener registro de solicitud y, por separado, resultado del dispositivo; no afirmar que el portón se abrió solo por recibir HTTP 200. Realizar pruebas presenciales con un responsable antes de entregar accesos a huéspedes.
- Wi-Fi de huéspedes separado de la red del control y administración; si el punto exterior está cerca de la bomba, emplear instalación y equipo adecuados al entorno y probar la cobertura desde la calle.

## Estado de este borrador

Sintaxis de los módulos JavaScript del frontend comprobada localmente. Aún faltan pruebas de integración contra Supabase y revisión operativa del portón. No se ha desplegado ni ejecutado ninguna orden real.
