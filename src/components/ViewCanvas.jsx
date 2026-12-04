import React, { Suspense, Component } from 'react';
import { Canvas } from '@react-three/fiber';
import { View } from '@react-three/drei';
import { isWebGLAvailable } from '@/utils/webgl';

class WebGLErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return null;
    }
    return this.props.children;
  }
}

export default function ViewCanvas() {
  if (!isWebGLAvailable()) {
    return null;
  }

  return (
    <WebGLErrorBoundary>
      <Canvas
        style={{
          position: 'fixed',
          top: 0,
          left: '50%',
          transform: 'translateX(-50%)',
          width: '100vw',
          height: '100vh',
          overflow: 'hidden',
          pointerEvents: 'none',
          zIndex: 1,
        }}
        dpr={[1, 1.25]}
        gl={{ antialias: true, powerPreference: 'high-performance' }}
        camera={{
          fov: 30,
        }}
      >
        <Suspense fallback={null}>
          <View.Port />
        </Suspense>
      </Canvas>
    </WebGLErrorBoundary>
  );
}
