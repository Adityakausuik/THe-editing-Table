/* global console */
import React from "react";
import Button from "../components/ui/Button.jsx";
import Container from "../components/ui/Container.jsx";

export class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
    this.handleReset = this.handleReset.bind(this);
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, errorInfo) {
    if (import.meta.env.DEV) {
      console.error("ErrorBoundary caught an error:", error, errorInfo);
    }
  }

  handleReset() {
    this.setState({ hasError: false });
  }

  render() {
    if (this.state.hasError) {
      if (this.props.variant === "section") {
        return (
          <section className="py-12 px-4 bg-[#F4EFE6]/70 border-b border-[#D8D2C2]/60 text-forest">
            <Container className="text-center space-y-3 max-w-lg">
              <p className="text-xs font-semibold uppercase tracking-widest text-[#4E6347]">
                Section Notice
              </p>
              <p className="text-sm text-sage-muted">
                We couldn&apos;t load {this.props.sectionName ? `the ${this.props.sectionName} section` : "this section"} right now.
              </p>
              <div className="pt-1">
                <Button variant="secondary" showArrow={false} onClick={this.handleReset}>
                  Try Again
                </Button>
              </div>
            </Container>
          </section>
        );
      }

      return (
        <section className="min-h-svh flex items-center justify-center bg-sage-bg text-forest py-24">
          <Container className="text-center space-y-6 max-w-xl">
            <span className="text-xs font-semibold uppercase tracking-widest text-site">
              Application Notice
            </span>
            <h1 className="font-heading text-4xl sm:text-5xl font-normal">
              Something Went Unexpectedly Wrong
            </h1>
            <p className="text-sage-muted">
              We encountered an issue rendering this page. Please try refreshing or return to the homepage.
            </p>
            <div className="flex justify-center gap-4 pt-4">
              <Button href="/" variant="primary" onClick={this.handleReset}>
                Return to Homepage
              </Button>
            </div>
          </Container>
        </section>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
