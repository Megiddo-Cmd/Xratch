import React from 'react';
import {generateSwift} from '../../swift-codegen/src/index.js';
import {generateSwiftFromUIAst} from '../../swift-codegen/src/ui-codegen.js';
import {useUIProject} from '../lib/ui-project-context.jsx';
import styles from '../components/gui/gui.css';

const snapshot = vm => ({
    targets: (vm?.runtime?.targets || []).map(target => ({
        name: target.getName ? target.getName() : target.sprite?.name,
        isStage: Boolean(target.isStage),
        blocks: target.blocks?._blocks || {}
    }))
});

const SwiftCodeTab = ({vm}) => {
    const {ast, blockDiagnostics} = useUIProject();
    const [copied, setCopied] = React.useState(false);
    const [copyError, setCopyError] = React.useState('');
    const result = React.useMemo(() => generateSwiftFromUIAst(ast), [ast]);
    const scratchDiagnostics = React.useMemo(() => generateSwift(snapshot(vm)).diagnostics, [vm]);
    const diagnostics = [...blockDiagnostics, ...result.diagnostics, ...scratchDiagnostics];
    const copyCode = async () => {
        try {
            await navigator.clipboard.writeText(result.code);
            setCopied(true);
            setCopyError('');
            window.setTimeout(() => setCopied(false), 1500);
        } catch (error) {
            setCopyError('Clipboard access is unavailable in this context.');
        }
    };
    return (
        <section className={styles.swiftPanel} aria-label="Generated Swift code">
            <header className={styles.swiftHeader}>
                <div><strong>{'SwiftUI'}</strong><span>{'Generated from the shared UI AST used by Designer and Preview'}</span></div>
                <button type="button" onClick={copyCode} disabled={!result.code}>{copied ? 'Copied' : 'Copy code'}</button>
            </header>
            <pre className={styles.swiftCode}><code>{result.code || 'Unable to generate SwiftUI. See diagnostics below.'}</code></pre>
            <div className={styles.swiftDiagnostics} role="status">
                <strong>{diagnostics.length ? `${diagnostics.length} generation note(s)` : 'No generation issues'}</strong>
                {diagnostics.map((item, index) => <p key={`${item.opcode || item.path || 'note'}-${index}`}>
                    {item.opcode ? <code>{item.opcode}</code> : <code>{item.path || item.severity}</code>}{': '}{item.message}
                </p>)}
                {copyError ? <p>{copyError}</p> : null}
            </div>
        </section>
    );
};

export default SwiftCodeTab;
