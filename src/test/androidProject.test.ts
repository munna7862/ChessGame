import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";

/**
 * Phase 14 · Sprint 01: the Android project's settings. The built APK is
 * checked in CI (scripts/android/check_apk.sh); these fail earlier and say
 * which file is wrong.
 * Reference: docs/testing/test_cases_catalog_P14_S01.md (TC-P14S01-05, -06, -08)
 */

const rootDir = path.resolve(__dirname, "../..");
const read = (file: string) =>
  fs.readFileSync(path.join(rootDir, file), "utf-8");

describe("Android project (P14-S01)", () => {
  it("TC-P14S01-05: declares no permission and no backup", () => {
    const manifest = read("android/app/src/main/AndroidManifest.xml");
    expect(manifest).not.toMatch(/<uses-permission/);
    expect(manifest).toContain('android:allowBackup="false"');
    expect(manifest).toContain('android:fullBackupContent="false"');
    expect(manifest).not.toContain("usesCleartextTraffic");
    // Android 12 and newer read these rules instead.
    expect(manifest).toContain(
      'android:dataExtractionRules="@xml/data_extraction_rules"'
    );
    const rules = read(
      "android/app/src/main/res/xml/data_extraction_rules.xml"
    );
    for (const kind of ["cloud-backup", "device-transfer"]) {
      const body = new RegExp(`<${kind}>([\\s\\S]*)</${kind}>`).exec(
        rules
      )?.[1];
      for (const domain of ["root", "file", "database", "sharedpref"]) {
        expect(body, kind).toContain(`<exclude domain="${domain}" />`);
      }
      expect(body, kind).not.toContain("<include");
    }
  });

  it("TC-P14S01-05: the page and the Windows app have one content security policy", () => {
    const page =
      /http-equiv="Content-Security-Policy"\s+content="([^"]+)"/.exec(
        read("index.html")
      )?.[1];
    const tauri = JSON.parse(read("src-tauri/tauri.conf.json")).app.security
      .csp as string;
    expect(page).toBeDefined();
    expect(page).toBe(tauri);
  });

  it("TC-P14S01-06: the Android workflow is read-only, uses no secret and pins its actions", () => {
    const workflow = read(".github/workflows/android.yml");
    expect(workflow).toMatch(/^permissions:\n {2}contents: read$/m);
    expect(workflow).not.toMatch(/\bsecrets\./);
    const uses = [...workflow.matchAll(/uses:\s*(\S+)/g)].map(
      (m) => m[1] ?? ""
    );
    expect(uses.length).toBeGreaterThan(0);
    for (const action of uses) expect(action).toMatch(/@[0-9a-f]{40}$/);
  });

  it("TC-P14S01-08: the app id, the WebView floor and the page to show below it", () => {
    const config = read("capacitor.config.ts");
    expect(config).toContain('appId: "io.github.munna7862.chessforge"');
    expect(config).toContain("minWebViewVersion: 91");
    const errorPage = /errorPath: "([^"]+)"/.exec(config)?.[1] ?? "";
    expect(read(`public/${errorPage}`)).toContain("Android System WebView");
    const gradle = read("android/app/build.gradle");
    expect(gradle).toContain('applicationId "io.github.munna7862.chessforge"');
    expect(gradle).toContain('applicationIdSuffix ".debug"');
    // The version comes from package.json; no number of its own.
    expect(gradle).not.toMatch(/versionName\s+"/);
    expect(gradle).not.toMatch(/versionCode\s+\d/);
  });
});
