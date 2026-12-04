import { execSync } from 'child_process';
import path from 'path';
import fs from 'fs';
import { flipFuses, FuseVersion, FuseV1Options } from '@electron/fuses';

export default async function afterPack({ appOutDir, packager }) {
    const platformName = packager.platform.name;

    // Remove Next.js SWC native binaries that don't belong on this target platform.
    // They are bundled because `next` is in dependencies, but only the host-platform
    // binary is ever used at runtime in the Electron app.
    const nextDir = path.join(appOutDir,
        platformName === 'mac'
            ? `${packager.appInfo.productName}.app/Contents/Resources`
            : 'resources',
        'app.asar.unpacked/node_modules/@next'
    );

    if (fs.existsSync(nextDir)) {
        const keepPrefix = platformName === 'mac' ? 'swc-darwin'
            : platformName === 'windows' ? 'swc-win32'
            : 'swc-linux';

        for (const entry of fs.readdirSync(nextDir)) {
            if (entry.startsWith('swc-') && !entry.startsWith(keepPrefix)) {
                const fullPath = path.join(nextDir, entry);
                fs.rmSync(fullPath, { recursive: true, force: true });
                console.log(`  • removed foreign SWC binary  path=${fullPath}`);
            }
        }
    }

    // Seguridad (hallazgo 13-10): activar los "fuses" de Electron en el ejecutable
    // empaquetado. Se hace aquí, antes de armar el instalador y de la firma ad-hoc de Mac.
    const productName = packager.appInfo.productFilename;
    const electronBinary = platformName === 'mac'
        ? path.join(appOutDir, `${productName}.app`)
        : platformName === 'windows'
            ? path.join(appOutDir, `${productName}.exe`)
            : path.join(appOutDir, packager.executableName);
    await flipFuses(electronBinary, {
        version: FuseVersion.V1,
        resetAdHocDarwinSignature: platformName === 'mac',
        [FuseV1Options.RunAsNode]: false,                          // no usar el .exe como intérprete de Node
        [FuseV1Options.EnableNodeCliInspectArguments]: false,      // sin --inspect (depurador remoto)
        [FuseV1Options.EnableEmbeddedAsarIntegrityValidation]: true, // verificar que app.asar no fue alterado
        [FuseV1Options.OnlyLoadAppFromAsar]: true,                 // cargar la app solo desde app.asar
    });
    console.log(`  • electron fuses applied  path=${electronBinary}`);

    if (platformName !== 'mac') return;

    const appPath = path.join(appOutDir, `${packager.appInfo.productName}.app`);
    console.log(`  • ad-hoc signing  path=${appPath}`);
    execSync(`codesign --deep --force --sign - "${appPath}"`, { stdio: 'inherit' });
    console.log(`  • ad-hoc signing complete`);
}
