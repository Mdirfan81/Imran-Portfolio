import { Component, type ReactNode } from "react";

/**
 * Keeps one broken part from blanking the whole site: a 3D viewer that can't
 * start (no GPU memory, a lost download) shows its fallback image instead.
 */
class ErrorBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

export default ErrorBoundary;
