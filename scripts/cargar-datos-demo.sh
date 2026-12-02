#!/bin/bash
# Carga datos de prueba para la demo: 5 paseadores con horarios, 5 dueños con mascotas,
# solicitudes en distintos estados y algunas reseñas.
#
# Uso (con la app levantada y la base sin estos usuarios, por ejemplo después de
# "docker compose down -v" y volver a levantar):
#     bash scripts/cargar-datos-demo.sh
#
# Todos los usuarios tienen la contraseña: petfree123
# Usa la API (así los datos pasan por las mismas validaciones que la app) y psql para lo
# que la API no permite: dar las cuentas por verificadas y mover al pasado los paseos ya hechos.
# Requiere curl y jq.

set -e
cd "$(dirname "$0")/.."

A=${API:-http://localhost:8080/api}
J='Content-Type: application/json'
CLAVE=petfree123
DB_USER=$(grep -E '^DB_USER=' .env | cut -d= -f2)
DB_NAME=$(grep -E '^DB_NAME=' .env | cut -d= -f2)

sql() { docker compose exec -T db psql -U "$DB_USER" -d "$DB_NAME" -tAq -c "$1"; }
post() {
  local auth=()
  [ -n "${3:-}" ] && auth=(-H "Authorization: Bearer $3")
  curl -sSf "$A$1" -H "$J" "${auth[@]}" -d "${2:-}"
}
login() { post /auth/login "{\"email\":\"$1\",\"password\":\"$CLAVE\"}" | jq -r .token; }

# ---------- Usuarios ----------
# paseador email nombre apellido departamento experiencia telefono descripcion
paseador() {
  post /auth/register "{\"nombre\":\"$2\",\"apellido\":\"$3\",\"email\":\"$1\",\"password\":\"$CLAVE\",\"telefono\":\"$6\",\"rol\":\"PASEADOR\",\"departamentoId\":$4,\"perfilPaseador\":{\"departamentoOperativoId\":$4,\"experienciaAnios\":$5,\"descripcion\":\"$7\"}}" >/dev/null
}
# dueno email nombre apellido departamento telefono
dueno() {
  post /auth/register "{\"nombre\":\"$2\",\"apellido\":\"$3\",\"email\":\"$1\",\"password\":\"$CLAVE\",\"telefono\":\"$5\",\"rol\":\"DUENO\",\"departamentoId\":$4}" >/dev/null
}

echo "Creando usuarios..."
paseador sofia.fernandez@example.com Sofía Fernández 1 4 "+54 261 555-1001" "Amo los perros grandes. Paseos por el Parque General San Martín."
paseador diego.torres@example.com Diego Torres 3 2 "+54 261 555-1002" "Estudiante de veterinaria. Paseos tranquilos, ideales para perros mayores."
paseador valentina.ruiz@example.com Valentina Ruiz 4 6 "+54 261 555-1003" "Peluquería canina y felina. También acompaño a la veterinaria."
paseador martin.sosa@example.com Martín Sosa 7 1 "+54 261 555-1004" "Me encanta correr: ideal para perros con mucha energía."
paseador camila.vega@example.com Camila Vega 9 3 "+54 261 555-1005" "Paseos en grupos chicos, como máximo 3 perros a la vez."
dueno juan.perez@example.com Juan Pérez 1 "+54 261 444-2001"
dueno maria.gomez@example.com María Gómez 3 "+54 261 444-2002"
dueno carlos.lopez@example.com Carlos López 4 "+54 261 444-2003"
dueno ana.martinez@example.com Ana Martínez 10 "+54 261 444-2004"
dueno lucas.rodriguez@example.com Lucas Rodríguez 7 "+54 261 444-2005"

# Las cuentas de prueba se dan por verificadas (en la app real se hace con el link del mail).
sql "UPDATE usuarios SET email_verificado = TRUE; DELETE FROM tokens_verificacion;"

uid() { sql "SELECT id FROM usuarios WHERE email = '$1'"; }
SOFIA=$(uid sofia.fernandez@example.com); DIEGO=$(uid diego.torres@example.com)
VALEN=$(uid valentina.ruiz@example.com); MARTIN=$(uid martin.sosa@example.com); CAMILA=$(uid camila.vega@example.com)
T_SOFIA=$(login sofia.fernandez@example.com); T_DIEGO=$(login diego.torres@example.com)
T_VALEN=$(login valentina.ruiz@example.com); T_MARTIN=$(login martin.sosa@example.com); T_CAMILA=$(login camila.vega@example.com)
T_JUAN=$(login juan.perez@example.com); T_MARIA=$(login maria.gomez@example.com); T_CARLOS=$(login carlos.lopez@example.com)
T_ANA=$(login ana.martinez@example.com); T_LUCAS=$(login lucas.rodriguez@example.com)

# ---------- Disponibilidad ----------
echo "Cargando horarios de los paseadores..."
# franjas "dias" "desde" "hasta" [más ternas...] → JSON
franjas() {
  local items=()
  while [ $# -gt 0 ]; do
    for d in $1; do items+=("{\"diaSemana\":$d,\"horaDesde\":\"$2\",\"horaHasta\":\"$3\"}"); done
    shift 3
  done
  (IFS=,; echo "{\"franjas\":[${items[*]}]}")
}
put_franjas() { curl -sSf -X PUT "$A/paseadores/me/disponibilidad" -H "$J" -H "Authorization: Bearer $1" -d "$2" >/dev/null; }
put_franjas "$T_SOFIA"  "$(franjas "1 2 3 4 5" 08:00 12:00 "1 2 3 4 5" 16:00 20:00)"
put_franjas "$T_DIEGO"  "$(franjas "1 3 5" 09:00 13:00 "6" 09:00 14:00)"
put_franjas "$T_VALEN"  "$(franjas "1 2 3 4 5 6" 10:00 18:00)"
put_franjas "$T_MARTIN" "$(franjas "2 4" 07:00 11:00 "6" 08:00 12:00)"
put_franjas "$T_CAMILA" "$(franjas "1 2 3 4 5" 14:00 20:00)"

# ---------- Mascotas ----------
echo "Cargando mascotas..."
mascota() { post /mascotas "$2" "$1" | jq -r .id; }
FIRULAIS=$(mascota "$T_JUAN" '{"nombre":"Firulais","especie":"PERRO","raza":"Labrador","edadAnios":5,"observaciones":"Tira de la correa al ver gatos."}')
MICHI=$(mascota "$T_JUAN" '{"nombre":"Michi","especie":"GATO","raza":"Siamés","edadAnios":3}')
LUNA=$(mascota "$T_MARIA" '{"nombre":"Luna","especie":"PERRO","raza":"Border Collie","edadAnios":2,"observaciones":"Mucha energía, le encanta la pelota."}')
ROCKY=$(mascota "$T_CARLOS" '{"nombre":"Rocky","especie":"PERRO","raza":"Bulldog francés","edadAnios":7,"observaciones":"No tolera el calor: paseos cortos y a la sombra."}')
PELUSA=$(mascota "$T_CARLOS" '{"nombre":"Pelusa","especie":"GATO","edadAnios":1}')
TOBY=$(mascota "$T_ANA" '{"nombre":"Toby","especie":"PERRO","raza":"Caniche","edadAnios":10}')
MAX=$(mascota "$T_LUCAS" '{"nombre":"Max","especie":"PERRO","raza":"Mestizo","edadAnios":4}')
COCO=$(mascota "$T_LUCAS" '{"nombre":"Coco","especie":"OTRO","raza":"Conejo","edadAnios":2}')

# ---------- Solicitudes ----------
echo "Creando solicitudes..."
# Los turnos se calculan desde hoy: el próximo día hábil de la semana pedida.
proximo() { # proximo <día de la semana 1-7> <semanas extra> <HH:MM>
  local d=$(( ($1 - $(date +%u) + 7) % 7 ))
  if [ "$d" -eq 0 ]; then d=7; fi
  date -d "+$(( d + 7 * $2 )) days" +%Y-%m-%dT$3
}
# solicitud <token dueño> <paseador> <mascota> <tipo> <fecha> [duracion|direccion]
solicitud() {
  local extra
  if [ "$4" = 1 ]; then extra="\"duracionHoras\":$6"; else extra="\"direccion\":\"$6\""; fi
  post /solicitudes "{\"paseadorId\":$2,\"mascotaId\":$3,\"tipoServicioId\":$4,\"fechaHoraInicio\":\"$5\",$extra}" "$1" | jq -r .id
}
accion() { curl -sSf -X POST "$A/solicitudes/$2/$3" -H "Authorization: Bearer $1" >/dev/null; }
# paseo_hecho <id> <token paseador> <token dueño> <fecha pasada> <puntaje|-> [comentario]
paseo_hecho() {
  sql "UPDATE solicitudes_servicio SET fecha_hora_inicio = TIMESTAMP '$4' WHERE id = $1"
  accion "$2" "$1" iniciar; accion "$2" "$1" finalizar
  sql "UPDATE solicitudes_servicio SET created_at = TIMESTAMP '$4' - INTERVAL '3 days',
         iniciado_en = TIMESTAMP '$4' + INTERVAL '2 minutes',
         finalizado_en = TIMESTAMP '$4' + COALESCE(duracion_horas, 1) * INTERVAL '1 hour' WHERE id = $1"
  if [ "$5" != "-" ]; then
    post "/calificaciones/solicitud/$1" "{\"puntaje\":$5,\"comentario\":\"$6\"}" "$3" >/dev/null
    sql "UPDATE calificaciones SET created_at = TIMESTAMP '$4' + INTERVAL '3 hours' WHERE solicitud_id = $1"
  fi
}
# completa <token dueño> <token paseador> <id> → acepta y confirma
completa() { accion "$2" "$3" aceptar; accion "$1" "$3" confirmar; }

hace() { date -d "-$1 days" +%Y-%m-%dT$2; }

# Paseos ya hechos (se crean a futuro y se mueven al pasado), la mayoría con reseña.
S=$(solicitud "$T_JUAN"   $SOFIA  $FIRULAIS 1 "$(proximo 4 0 09:00)" 1);   completa "$T_JUAN"   "$T_SOFIA"  $S; paseo_hecho $S "$T_SOFIA"  "$T_JUAN"   "$(hace 12 09:00)" 5 "Súper puntual. Firulais volvió feliz y cansado."
S=$(solicitud "$T_MARIA"  $SOFIA  $LUNA     1 "$(proximo 5 0 17:00)" 1.5); completa "$T_MARIA"  "$T_SOFIA"  $S; paseo_hecho $S "$T_SOFIA"  "$T_MARIA"  "$(hace 7 17:00)" 4 "Muy buena onda. La próxima, un paseo más largo."
S=$(solicitud "$T_CARLOS" $DIEGO  $ROCKY    1 "$(proximo 5 0 10:00)" 1);   completa "$T_CARLOS" "$T_DIEGO"  $S; paseo_hecho $S "$T_DIEGO"  "$T_CARLOS" "$(hace 9 10:00)" 5 "Cuidó muchísimo a Rocky con el calor."
S=$(solicitud "$T_LUCAS"  $DIEGO  $MAX      1 "$(proximo 6 0 09:00)" 1);   completa "$T_LUCAS"  "$T_DIEGO"  $S; paseo_hecho $S "$T_DIEGO"  "$T_LUCAS"  "$(hace 2 09:00)" -
S=$(solicitud "$T_ANA"    $VALEN  $TOBY     2 "$(proximo 4 0 11:00)" "Av. San Martín 1250, Maipú"); completa "$T_ANA" "$T_VALEN" $S; paseo_hecho $S "$T_VALEN" "$T_ANA" "$(hace 13 11:00)" 5 "Toby quedó hermoso. Súper recomendable."
S=$(solicitud "$T_JUAN"   $VALEN  $MICHI    2 "$(proximo 5 0 11:00)" "Belgrano 980, Capital"); completa "$T_JUAN" "$T_VALEN" $S; paseo_hecho $S "$T_VALEN" "$T_JUAN" "$(hace 6 11:00)" 4 "Muy prolija con Michi, que no es fácil."
S=$(solicitud "$T_LUCAS"  $MARTIN $MAX      1 "$(proximo 4 0 07:00)" 2);   completa "$T_LUCAS"  "$T_MARTIN" $S; paseo_hecho $S "$T_MARTIN" "$T_LUCAS"  "$(hace 11 07:00)" 3 "Max lo disfrutó, pero llegó 10 minutos tarde."

# Solicitudes a futuro, en distintos estados.
S=$(solicitud "$T_JUAN"   $SOFIA  $FIRULAIS 1 "$(proximo 4 1 10:00)" 1)                      # pendiente
S=$(solicitud "$T_MARIA"  $DIEGO  $LUNA     1 "$(proximo 5 1 09:30)" 1); accion "$T_DIEGO" $S aceptar   # aceptada
S=$(solicitud "$T_ANA"    $CAMILA $TOBY     1 "$(proximo 3 1 15:00)" 0.5); completa "$T_ANA" "$T_CAMILA" $S   # confirmada
S=$(solicitud "$T_CARLOS" $VALEN  $PELUSA   3 "$(proximo 6 1 12:00)" "Clínica Patitas, Perú 450, Guaymallén")  # pendiente
S=$(solicitud "$T_CARLOS" $MARTIN $ROCKY    1 "$(proximo 6 1 09:00)" 1); accion "$T_CARLOS" $S cancelar  # cancelada
S=$(solicitud "$T_LUCAS"  $CAMILA $COCO     1 "$(proximo 4 1 16:00)" 0.5); accion "$T_CAMILA" $S rechazar # rechazada

echo "Listo."
sql "SELECT rol, count(*) FROM usuarios GROUP BY rol ORDER BY rol"
sql "SELECT estado, count(*) FROM solicitudes_servicio GROUP BY estado ORDER BY estado"
echo "Contraseña de todos los usuarios de prueba: $CLAVE"
