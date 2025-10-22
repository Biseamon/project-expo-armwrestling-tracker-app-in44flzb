# Build stage
FROM mcr.microsoft.com/dotnet/sdk:8.0 AS build
WORKDIR /src

# Copy csproj and restore dependencies
COPY ["ArmwrestlingTrackerApi/ArmwrestlingTrackerApi.csproj", "ArmwrestlingTrackerApi/"]
RUN dotnet restore "ArmwrestlingTrackerApi/ArmwrestlingTrackerApi.csproj"

# Copy everything else and build
COPY . .
WORKDIR "/src/ArmwrestlingTrackerApi"
RUN dotnet build "ArmwrestlingTrackerApi.csproj" -c Release -o /app/build

# Publish stage
FROM build AS publish
RUN dotnet publish "ArmwrestlingTrackerApi.csproj" -c Release -o /app/publish /p:UseAppHost=false

# Runtime stage
FROM mcr.microsoft.com/dotnet/aspnet:8.0 AS final
WORKDIR /app
EXPOSE 80
EXPOSE 443

COPY --from=publish /app/publish .

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD curl -f http://localhost/health || exit 1

ENTRYPOINT ["dotnet", "ArmwrestlingTrackerApi.dll"]
