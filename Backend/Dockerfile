# BiblioSmart API - imagen de produccion
# Etapa 1: compilar el JAR con Maven y Java 21
FROM maven:3.9-eclipse-temurin-21 AS build
WORKDIR /build
COPY pom.xml .
RUN mvn -q -B -DskipTests dependency:go-offline
COPY src ./src
RUN mvn -q -B -DskipTests package

# Etapa 2: imagen minima para ejecutar
FROM eclipse-temurin:21-jre
WORKDIR /app
RUN useradd --system --uid 1001 appuser
COPY --from=build /build/target/*.jar /app/app.jar
RUN mkdir -p /app/archivos-dev && chown -R appuser:appuser /app
USER appuser
EXPOSE 8081
# Ajustado al plan gratuito de Render (512 MB).
ENV JAVA_TOOL_OPTIONS="-Xms64m -Xmx256m -XX:MaxMetaspaceSize=128m -XX:ReservedCodeCacheSize=64m -XX:+UseSerialGC"
ENTRYPOINT ["java", "-jar", "/app/app.jar"]
