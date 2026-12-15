#!/usr/bin/env bash
set -eu
idea="${IDEA_HOME:-$HOME/Applications/IntelliJ IDEA.app/Contents}"
export JAVA_HOME="${JAVA_HOME:-$idea/jbr/Contents/Home}"
compiler="${KOTLINC:-$idea/plugins/Kotlin/kotlinc/bin/kotlinc}"
gson="${GSON_JAR:-$idea/lib/intellij.libraries.gson.jar}"
mkdir -p private
"$compiler" backend/GridExtract.kt -cp "$gson" -include-runtime -d private/importer.jar
"$JAVA_HOME/bin/java" -cp "private/importer.jar:$gson" GridExtractKt "$@"
