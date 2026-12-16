const { withProjectBuildGradle } = require("expo/config-plugins");

// Expo's root plugin evaluates the subprojects, so the block has to come before it.
const anchor = 'apply plugin: "expo-root-project"';
// Most native libraries ignore CMAKE_VERSION and use the Android Gradle plugin's default CMake,
// which fails on long Windows paths. Without the variable the build does not change.
const gradle = `// withCmakeVersion
def cmakeVersion = System.getenv("CMAKE_VERSION")
if (cmakeVersion) {
  subprojects { project ->
    ["com.android.application", "com.android.library"].each { id ->
      project.plugins.withId(id) {
        project.extensions.getByName("androidComponents").finalizeDsl { android ->
          android.externalNativeBuild.cmake.version = cmakeVersion
        }
      }
    }
  }
}

`;

module.exports = (config) =>
    withProjectBuildGradle(config, (result) => {
        const { contents } = result.modResults;
        if (contents.includes("// withCmakeVersion")) return result;
        if (!contents.includes(anchor)) {
            throw new Error(`withCmakeVersion: ${anchor} is missing from android/build.gradle.`);
        }
        result.modResults.contents = contents.replace(anchor, () => gradle + anchor);
        return result;
    });
