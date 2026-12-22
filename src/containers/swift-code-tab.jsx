import React from 'react';
import {generateSwift} from '../../swift-codegen/src/index.js';
import styles from '../components/gui/gui.css';

const snapshot = vm => ({
    targets: (vm?.runtime?.targets || []).map(target => ({
        name: target.getName ? target.getName() : target.sprite?.name,
        isStage: Boolean(target.isStage),
        blocks: target.blocks?._blocks || {}
    }))
});

class SwiftCodeTab extends React.Component {
    constructor (props) {
        super(props);
        this.state = {result: generateSwift(snapshot(props.vm)), copied: false};
        this.refreshTimer = null;
        this.refresh = this.refresh.bind(this);
        this.copyCode = this.copyCode.bind(this);
    }

    componentDidMount () {
        this.props.vm.addListener('workspaceUpdate', this.refresh);
        this.props.vm.addListener('PROJECT_CHANGED', this.refresh);
    }

    componentWillUnmount () {
        this.props.vm.removeListener('workspaceUpdate', this.refresh);
        this.props.vm.removeListener('PROJECT_CHANGED', this.refresh);
        if (this.refreshTimer) clearTimeout(this.refreshTimer);
    }

    refresh () {
        if (this.refreshTimer) clearTimeout(this.refreshTimer);
        this.refreshTimer = setTimeout(() => {
            this.setState({result: generateSwift(snapshot(this.props.vm)), copied: false});
        }, 120);
    }

    async copyCode () {
        try {
            await navigator.clipboard.writeText(this.state.result.code);
            this.setState({copied: true});
            setTimeout(() => this.setState({copied: false}), 1500);
        } catch (error) {
            this.setState({copyError: 'Clipboard access is unavailable in this context.'});
        }
    }

    render () {
        const {code, diagnostics} = this.state.result;
        return (
            <section className={styles.swiftPanel} aria-label="Generated Swift code">
                <header className={styles.swiftHeader}>
                    <div>
                        <strong>{'SwiftUI'}</strong>
                        <span>{'Generated from supported blocks'}</span>
                    </div>
                    <button type="button" onClick={this.copyCode}>
                        {this.state.copied ? 'Copied' : 'Copy code'}
                    </button>
                </header>
                <pre className={styles.swiftCode}><code>{code}</code></pre>
                <div className={styles.swiftDiagnostics} role="status">
                    <strong>{diagnostics.length ? `${diagnostics.length} generation note(s)` : 'No generation issues'}</strong>
                    {diagnostics.map((item, index) => (
                        <p key={`${item.opcode}-${index}`}>
                            <code>{item.opcode}</code>{': '}{item.message}
                        </p>
                    ))}
                    {this.state.copyError ? <p>{this.state.copyError}</p> : null}
                </div>
            </section>
        );
    }
}

export default SwiftCodeTab;
