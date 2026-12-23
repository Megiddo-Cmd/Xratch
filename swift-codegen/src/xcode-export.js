import JSZip from '@turbowarp/jszip';
import {generateSwiftFromUIAst, validateSwiftSource} from './ui-codegen.js';
import {validateUIAst} from './ui-ast.js';

const safeName = value => String(value || 'XratchApp').replace(/[^a-zA-Z0-9_]/g, '').replace(/^[^a-zA-Z_]/, '') || 'XratchApp';
const plistEscape = value => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&apos;');
const id = value => {
    let hash = 2166136261;
    for (const ch of value) hash = Math.imul(hash ^ ch.charCodeAt(0), 16777619);
    return (hash >>> 0).toString(16).toUpperCase().padStart(8, '0').repeat(3).slice(0, 24);
};
const pbxQuote = value => `"${String(value).replaceAll('\\', '\\\\').replaceAll('"', '\\"')}"`;

const makeProjectFile = ({appName, bundleIdentifier, deploymentTarget}) => {
    const appSwift = `import SwiftUI\n\n@main\nstruct ${appName}App: App {\n    var body: some Scene {\n        WindowGroup {\n            ContentView()\n        }\n    }\n}\n`;
    const paths = [
        ['appSwift', `Sources/${appName}App.swift`, 'sourcecode.swift'],
        ['contentSwift', 'Sources/ContentView.swift', 'sourcecode.swift'],
        ['infoPlist', 'Info.plist', 'text.plist.xml'],
        ['assetCatalog', 'Assets.xcassets', 'folder.assetcatalog']
    ];
    const refs = Object.fromEntries(paths.map(([key, path]) => [key, id(`${appName}:${path}`)]));
    const buildFiles = Object.fromEntries(paths.map(([key, path]) => [key, id(`${appName}:build:${path}`)]));
    const targetId = id(`${appName}:target`);
    const projectId = id(`${appName}:project`);
    const mainGroup = id(`${appName}:group:main`);
    const productsGroup = id(`${appName}:group:products`);
    const productRef = id(`${appName}:product`);
    const sourcesPhase = id(`${appName}:phase:sources`);
    const frameworksPhase = id(`${appName}:phase:frameworks`);
    const resourcesPhase = id(`${appName}:phase:resources`);
    const projectConfigList = id(`${appName}:configlist:project`);
    const targetConfigList = id(`${appName}:configlist:target`);
    const projectDebug = id(`${appName}:config:project:debug`);
    const projectRelease = id(`${appName}:config:project:release`);
    const targetDebug = id(`${appName}:config:target:debug`);
    const targetRelease = id(`${appName}:config:target:release`);
    const buildRef = (key, path) => `\t\t${buildFiles[key]} /* ${path} in ${key === 'assetCatalog' ? 'Resources' : 'Sources'} */ = {isa = PBXBuildFile; fileRef = ${refs[key]}; };`;
    const fileRef = (key, path, type) => `\t\t${refs[key]} /* ${path.split('/').pop()} */ = {isa = PBXFileReference; lastKnownFileType = ${type}; path = ${pbxQuote(path)}; sourceTree = "<group>"; };`;
    const projectSettings = `ALWAYS_SEARCH_USER_PATHS = NO; CLANG_ENABLE_MODULES = YES; IPHONEOS_DEPLOYMENT_TARGET = ${pbxQuote(deploymentTarget)}; SDKROOT = iphoneos; SWIFT_VERSION = 5.0;`;
    const targetSettings = `ASSETCATALOG_COMPILER_GLOBAL_ACCENT_COLOR_NAME = AccentColor; GENERATE_INFOPLIST_FILE = NO; INFOPLIST_FILE = Info.plist; IPHONEOS_DEPLOYMENT_TARGET = ${pbxQuote(deploymentTarget)}; PRODUCT_BUNDLE_IDENTIFIER = ${pbxQuote(bundleIdentifier)}; PRODUCT_NAME = "$(TARGET_NAME)"; SWIFT_VERSION = 5.0; SUPPORTED_PLATFORMS = "iphoneos iphonesimulator"; TARGETED_DEVICE_FAMILY = "1,2";`;
    const objects = [
        `${buildRef('appSwift', paths[0][1])}`,
        `${buildRef('contentSwift', paths[1][1])}`,
        `${buildRef('assetCatalog', paths[3][1])}`,
        ...paths.map(([key, path, type]) => fileRef(key, path, type)),
        `\t\t${productRef} /* ${appName}.app */ = {isa = PBXFileReference; explicitFileType = wrapper.application; includeInIndex = 0; path = ${pbxQuote(`${appName}.app`)}; sourceTree = BUILT_PRODUCTS_DIR; };`,
        `\t\t${mainGroup} = {isa = PBXGroup; children = (${refs.appSwift}, ${refs.contentSwift}, ${refs.infoPlist}, ${refs.assetCatalog}, ${productsGroup}, ); sourceTree = "<group>"; };`,
        `\t\t${productsGroup} = {isa = PBXGroup; children = (${productRef}, ); name = Products; sourceTree = "<group>"; };`,
        `\t\t${sourcesPhase} /* Sources */ = {isa = PBXSourcesBuildPhase; buildActionMask = 2147483647; files = (${buildFiles.appSwift}, ${buildFiles.contentSwift}, ); runOnlyForDeploymentPostprocessing = 0; };`,
        `\t\t${frameworksPhase} /* Frameworks */ = {isa = PBXFrameworksBuildPhase; buildActionMask = 2147483647; files = (); runOnlyForDeploymentPostprocessing = 0; };`,
        `\t\t${resourcesPhase} /* Resources */ = {isa = PBXResourcesBuildPhase; buildActionMask = 2147483647; files = (${buildFiles.assetCatalog}, ); runOnlyForDeploymentPostprocessing = 0; };`,
        `\t\t${targetId} /* ${appName} */ = {isa = PBXNativeTarget; buildConfigurationList = ${targetConfigList}; buildPhases = (${sourcesPhase}, ${frameworksPhase}, ${resourcesPhase}, ); buildRules = (); dependencies = (); name = ${pbxQuote(appName)}; productName = ${pbxQuote(appName)}; productReference = ${productRef}; productType = "com.apple.product-type.application"; };`,
        `\t\t${projectId} /* Project object */ = {isa = PBXProject; attributes = {BuildIndependentTargetsInParallel = YES; LastUpgradeCheck = 1600; TargetAttributes = {${targetId} = {CreatedOnToolsVersion = 16.0; }; }; }; buildConfigurationList = ${projectConfigList}; compatibilityVersion = "Xcode 14.0"; developmentRegion = en; hasScannedForEncodings = 0; knownRegions = (en, Base, ); mainGroup = ${mainGroup}; productRefGroup = ${productsGroup}; projectDirPath = ""; projectRoot = ""; targets = (${targetId}, ); };`,
        `\t\t${projectConfigList} /* Build configuration list for PBXProject */ = {isa = XCConfigurationList; buildConfigurations = (${projectDebug}, ${projectRelease}, ); defaultConfigurationIsVisible = 0; defaultConfigurationName = Release; };`,
        `\t\t${targetConfigList} /* Build configuration list for PBXNativeTarget */ = {isa = XCConfigurationList; buildConfigurations = (${targetDebug}, ${targetRelease}, ); defaultConfigurationIsVisible = 0; defaultConfigurationName = Release; };`,
        `\t\t${projectDebug} /* Debug */ = {isa = XCBuildConfiguration; buildSettings = {${projectSettings} DEBUG_INFORMATION_FORMAT = dwarf; }; name = Debug; };`,
        `\t\t${projectRelease} /* Release */ = {isa = XCBuildConfiguration; buildSettings = {${projectSettings} SWIFT_COMPILATION_MODE = wholemodule; }; name = Release; };`,
        `\t\t${targetDebug} /* Debug */ = {isa = XCBuildConfiguration; buildSettings = {${targetSettings} SWIFT_ACTIVE_COMPILATION_CONDITIONS = DEBUG; }; name = Debug; };`,
        `\t\t${targetRelease} /* Release */ = {isa = XCBuildConfiguration; buildSettings = {${targetSettings} }; name = Release; };`
    ].join('\n');
    const pbxproj = `// !$*UTF8*$!\n{\n\tarchiveVersion = 1;\n\tclasses = {};\n\tobjectVersion = 56;\n\tobjects = {\n${objects}\n\t};\n\trootObject = ${projectId} /* Project object */;\n}\n`;
    return {appSwift, pbxproj, refs, buildFiles};
};

export const buildXcodeProjectFiles = ({
    ast,
    appName = 'XratchApp',
    bundleIdentifier,
    deploymentTarget = '18.0',
    projectType = 'ios-app',
    blockDiagnostics = []
} = {}) => {
    const name = safeName(appName);
    const bundle = bundleIdentifier || `com.example.${name.toLowerCase()}`;
    const uiDiagnostics = validateUIAst(ast);
    const generated = generateSwiftFromUIAst(ast);
    const availabilityDiagnostics = [];
    const pending = ast ? [ast] : [];
    const visited = new Set();
    let usesNavigationStack = false;
    while (pending.length) {
        const node = pending.pop();
        if (!node || typeof node !== 'object' || visited.has(node)) continue;
        visited.add(node);
        if (node.type === 'NavigationStack') usesNavigationStack = true;
        if (Array.isArray(node.children)) pending.push(...node.children);
    }
    const targetVersion = Number.parseFloat(deploymentTarget);
    if (usesNavigationStack && Number.isFinite(targetVersion) && targetVersion < 16) {
        availabilityDiagnostics.push({severity: 'error', path: 'deploymentTarget', message: 'NavigationStack requires iOS 16.0 or later; raise the deployment target before exporting.'});
    }
    if (Number.isFinite(targetVersion) && (targetVersion < 18 || targetVersion > 26)) {
        availabilityDiagnostics.push({
            severity: 'warning',
            path: 'deploymentTarget',
            message: `Configured deployment target (${deploymentTarget}) is outside the recommended 18.0–26.0 range.`
        });
    }
    const project = makeProjectFile({appName: name, bundleIdentifier: bundle, deploymentTarget});
    const infoPlist = `<?xml version="1.0" encoding="UTF-8"?>\n<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">\n<plist version="1.0"><dict>\n<key>CFBundleDisplayName</key><string>${plistEscape(name)}</string>\n<key>CFBundleIdentifier</key><string>${plistEscape(bundle)}</string>\n<key>CFBundleName</key><string>${plistEscape(name)}</string>\n<key>CFBundlePackageType</key><string>APPL</string>\n<key>UILaunchScreen</key><dict/>\n<key>UISupportedInterfaceOrientations</key><array><string>UIInterfaceOrientationPortrait</string><string>UIInterfaceOrientationLandscapeLeft</string><string>UIInterfaceOrientationLandscapeRight</string></array>\n<key>LSRequiresIPhoneOS</key><true/>\n</dict></plist>\n`;
    const files = {
        [`${name}/Sources/${name}App.swift`]: project.appSwift,
        [`${name}/Sources/ContentView.swift`]: generated.code,
        [`${name}/Info.plist`]: infoPlist,
        [`${name}/Assets.xcassets/Contents.json`]: JSON.stringify({info: {author: 'xcode', version: 1}}, null, 2),
        [`${name}/Assets.xcassets/AppIcon.appiconset/Contents.json`]: JSON.stringify({images: [], info: {author: 'xcode', version: 1}}, null, 2),
        [`${name}.xcodeproj/project.pbxproj`]: project.pbxproj,
        [`${name}/README.md`]: `# ${name}\n\nOpen ${name}.xcodeproj in Xcode on macOS. This archive contains a native Swift/SwiftUI project; HTML/CSS is used only by Xratch's design preview. The preview is an approximation and is not pixel-identical to SwiftUI.\n\nNo compilation, signing, IPA generation, installation, or deployment was performed by Xratch. Configure any signing identity in Xcode if needed.\n\nProject type: ${projectType}\nBundle identifier: ${bundle}\nMinimum deployment target: ${deploymentTarget}\nSupported device families: iPhone and iPad\n`
    };
    const validation = validateXcodeProjectFiles(files, {bundleIdentifier: bundle, deploymentTarget});
    return {files, diagnostics: [...blockDiagnostics, ...availabilityDiagnostics, ...uiDiagnostics, ...generated.diagnostics, ...validation], projectName: name, projectType};
};

export const validateXcodeProjectFiles = (files, {bundleIdentifier, deploymentTarget} = {}) => {
    const diagnostics = [];
    files = files || {};
    const required = ['Info.plist', 'Assets.xcassets/Contents.json', 'Assets.xcassets/AppIcon.appiconset/Contents.json', 'Sources/ContentView.swift'];
    const projectKey = Object.keys(files || {}).find(path => path.endsWith('.xcodeproj/project.pbxproj'));
    const sourceKey = Object.keys(files || {}).find(path => path.endsWith('/Sources/ContentView.swift'));
    if (!projectKey) diagnostics.push({severity: 'error', path: 'project', message: 'Xcode project file is missing.'});
    if (!sourceKey) diagnostics.push({severity: 'error', path: 'project', message: 'Generated ContentView.swift is missing.'});
    const top = sourceKey ? sourceKey.split('/')[0] : 'XratchApp';
    for (const suffix of required) if (!files[`${top}/${suffix}`]) diagnostics.push({severity: 'error', path: `${top}/${suffix}`, message: 'Required project file is missing.'});
    for (const path of Object.keys(files || {})) {
        if (path.startsWith('/') || path.split('/').includes('..')) diagnostics.push({severity: 'error', path, message: 'Archive path must be relative and must not traverse directories.'});
    }
    const content = files?.[sourceKey] || '';
    diagnostics.push(...validateSwiftSource(content).map(item => ({...item, path: `${top}/Sources/ContentView.swift`})));
    const plist = files?.[`${top}/Info.plist`] || '';
    if (!plist.includes('<plist') || !plist.includes('</plist>') || !plist.includes('<dict>') || !plist.includes('</dict>')) {
        diagnostics.push({severity: 'error', path: `${top}/Info.plist`, message: 'Info.plist is not a well-formed plist document.'});
    }
    for (const requiredKey of ['CFBundleIdentifier', 'CFBundlePackageType', 'UILaunchScreen', 'LSRequiresIPhoneOS']) {
        if (!plist.includes(`<key>${requiredKey}</key>`)) diagnostics.push({severity: 'error', path: `${top}/Info.plist`, message: `Required Info.plist key ${requiredKey} is missing.`});
    }
    if (bundleIdentifier && !plist.includes(`<string>${plistEscape(bundleIdentifier)}</string>`)) diagnostics.push({severity: 'error', path: `${top}/Info.plist`, message: 'Info.plist bundle identifier does not match the project setting.'});
    const assetManifests = [
        `${top}/Assets.xcassets/Contents.json`,
        `${top}/Assets.xcassets/AppIcon.appiconset/Contents.json`
    ];
    for (const manifestPath of assetManifests) {
        try {
            const manifest = JSON.parse(files[manifestPath]);
            for (const image of manifest.images || []) {
                if (!image.filename) diagnostics.push({severity: 'error', path: manifestPath, message: 'Asset image entry is missing a filename.'});
                else {
                    const assetPath = `${manifestPath.slice(0, manifestPath.lastIndexOf('/'))}/${image.filename}`;
                    if (!files[assetPath]) diagnostics.push({severity: 'error', path: assetPath, message: 'Asset catalog references a missing image file.'});
                }
            }
            if (manifestPath.endsWith('AppIcon.appiconset/Contents.json') && !(manifest.images || []).length) {
                diagnostics.push({severity: 'warning', path: manifestPath, message: 'AppIcon asset structure is included without artwork; add an app icon in Xcode.'});
            }
        } catch (error) {
            diagnostics.push({severity: 'error', path: manifestPath, message: 'Asset catalog Contents.json is missing or invalid JSON.'});
        }
    }
    if (bundleIdentifier && !/^[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+$/.test(bundleIdentifier)) diagnostics.push({severity: 'error', path: 'bundleIdentifier', message: 'Bundle identifier must use reverse-DNS segments.'});
    if (!/^\d+\.\d+$/.test(String(deploymentTarget || ''))) diagnostics.push({severity: 'error', path: 'deploymentTarget', message: 'Deployment target must be a version such as 17.0.'});
    if (projectKey) {
        const pbxproj = files[projectKey];
        const objectDefinitions = [...pbxproj.matchAll(/^\s*([A-F0-9]{24})\s*(?:\/\*.*?\*\/\s*)?=/gm)].map(match => match[1]);
        const objectIds = new Set(objectDefinitions);
        if (objectIds.size !== objectDefinitions.length) diagnostics.push({severity: 'error', path: projectKey, message: 'PBX project contains duplicate object identifiers.'});
        const root = pbxproj.match(/rootObject\s*=\s*([A-F0-9]{24})/);
        if (!root || !objectIds.has(root[1])) diagnostics.push({severity: 'error', path: projectKey, message: 'PBX project root object reference is missing.'});
        for (const match of pbxproj.matchAll(/\b[A-F0-9]{24}\b/g)) {
            if (!objectIds.has(match[0])) diagnostics.push({severity: 'error', path: projectKey, message: `Unresolved project object reference ${match[0]}.`});
        }
        for (const expected of ['ContentView.swift', 'Info.plist', 'Assets.xcassets']) {
            if (!pbxproj.includes(expected)) diagnostics.push({severity: 'error', path: projectKey, message: `Project file does not reference ${expected}.`});
        }
        for (const setting of ['IPHONEOS_DEPLOYMENT_TARGET', 'PRODUCT_BUNDLE_IDENTIFIER', 'INFOPLIST_FILE', 'TARGETED_DEVICE_FAMILY', 'SWIFT_VERSION']) {
            if (!pbxproj.includes(`${setting} =`)) diagnostics.push({severity: 'error', path: projectKey, message: `Required Xcode build setting ${setting} is missing.`});
        }
        for (const match of pbxproj.matchAll(/isa = PBXFileReference;[^}]*?path = "([^"]+)";[^}]*?sourceTree = "([^"]+)"/g)) {
            const [, referencedPath, sourceTree] = match;
            if (sourceTree === '<group>' && referencedPath !== 'Assets.xcassets' && !files[`${top}/${referencedPath}`]) {
                diagnostics.push({severity: 'error', path: `${top}/${referencedPath}`, message: 'Xcode project references a missing file.'});
            }
            if (sourceTree === '<group>' && referencedPath === 'Assets.xcassets' && !Object.keys(files).some(path => path.startsWith(`${top}/Assets.xcassets/`))) {
                diagnostics.push({severity: 'error', path: `${top}/${referencedPath}`, message: 'Xcode project references a missing asset catalog.'});
            }
        }
    }
    return diagnostics;
};

export const createXcodeProjectZip = async options => {
    const result = buildXcodeProjectFiles(options);
    if (result.diagnostics.some(item => item.severity === 'error')) return {...result, zip: null};
    const zip = new JSZip();
    for (const [path, content] of Object.entries(result.files)) zip.file(path, content);
    return {...result, zip: await zip.generateAsync({type: 'blob', compression: 'DEFLATE', compressionOptions: {level: 6}})};
};

export const fileMapToZip = async files => {
    const zip = new JSZip();
    for (const [path, content] of Object.entries(files)) zip.file(path, content);
    return zip.generateAsync({type: 'blob', compression: 'DEFLATE', compressionOptions: {level: 6}});
};
