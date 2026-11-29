'use client';

import { Component } from 'react';

export class FlowErrorBoundary extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <section className="engine-wrapper" role="alert">
        <p>The booking form could not load. Refresh the page to try again.</p>
        <button type="button" className="btn btn--secondary" onClick={() => window.location.reload()}>Reload booking form</button>
      </section>
    );
  }
}
