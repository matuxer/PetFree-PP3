# ---------- Etapa 1: compilación ----------
FROM eclipse-temurin:21-jdk AS build

WORKDIR /build

COPY .mvn/ .mvn/
COPY mvnw pom.xml ./
RUN chmod +x mvnw && ./mvnw dependency:go-offline -B

COPY src/ src/
RUN ./mvnw clean package -DskipTests -B

# ---------- Etapa 2: ejecución ----------
FROM eclipse-temurin:21-jre-alpine AS runtime

WORKDIR /app

# Usuario sin privilegios
RUN addgroup -S petfree && adduser -S petfree -G petfree

COPY --from=build /build/target/*.jar app.jar
RUN chown petfree:petfree app.jar

USER petfree

EXPOSE 8080

ENTRYPOINT ["sh", "-c", "java $JAVA_OPTS -jar app.jar"]
