@echo off
setlocal
set "JAVA_EXE=C:\Program Files\Java\jdk-17\bin\java.exe"
if not exist "%JAVA_EXE%" set "JAVA_EXE=java"

set "M2E_DIR=C:\Users\Boyina Shashidhar\Downloads\sts-5.0.1.RELEASE\plugins"
if exist "%M2E_DIR%\org.eclipse.m2e.maven.runtime_3.9.1101.20251020-1549\jars" goto use_sts

set "EXT_MVN="
for /f "delims=" %%M in ('where mvn 2^>nul') do (
  if /I not "%%~dpM"=="%~dp0" if not defined EXT_MVN set "EXT_MVN=%%M"
)
if defined EXT_MVN goto use_global

echo Maven was not found on PATH and STS embedded Maven plugins were not found. 1>&2
exit /b 1

:use_global
call "%EXT_MVN%" %*
exit /b %ERRORLEVEL%

:use_sts
set "CP=%M2E_DIR%\slf4j.api_2.0.17.jar;%M2E_DIR%\slf4j.simple_2.0.17.jar;%M2E_DIR%\org.eclipse.m2e.maven.runtime_3.9.1101.20251020-1549\jars\*;%M2E_DIR%\org.apache.commons.cli_1.11.0.jar;%M2E_DIR%\jakarta.inject.jakarta.inject-api_1.0.5.jar;%M2E_DIR%\com.google.guava_33.5.0.jre.jar;%M2E_DIR%\com.google.guava.failureaccess_1.0.3.jar"
"%JAVA_EXE%" -Dmaven.multiModuleProjectDirectory="%CD%" -Dorg.slf4j.simpleLogger.defaultLogLevel=info -cp "%CP%" org.apache.maven.cli.MavenCli %*
exit /b %ERRORLEVEL%
