declare global {
  interface Window {
    AFRAME: {
      THREE: any;
      registerComponent: (name: string, definition: Record<string, any>) => void;
      registerShader: (name: string, definition: Record<string, any>) => void;
      components: Record<string, any>;
      shaders: Record<string, any>;
    };
    THREE?: any;
  }
}

export {};
