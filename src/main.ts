import './styles/tokens.css';
import './styles/layout.css';
import { initUI } from './ui/controls';

function supportsWebGL(): boolean {
  try {
    const test = document.createElement('canvas');
    return Boolean(
      window.WebGLRenderingContext &&
        (test.getContext('webgl2') || test.getContext('webgl'))
    );
  } catch {
    return false;
  }
}

initUI();

const params = new URLSearchParams(window.location.search);
const disable3D = params.get('no3d') === '1';

if (disable3D || !supportsWebGL()) {
  document.body.classList.add('no-webgl');
} else {
  // Let HTML text paint first, then fetch and initialize the 3D observatory chunk.
  const startWorld = () => {
    const canvas = document.getElementById('observatory-canvas') as HTMLCanvasElement | null;
    if (!canvas) return;
    import('./world/stage')
      .then(({ mountWorld }) => mountWorld(canvas))
      .then((mounted) => {
        if (!mounted) {
          document.body.classList.add('no-webgl');
        }
      })
      .catch(() => {
        document.body.classList.add('no-webgl');
      });
  };

  requestAnimationFrame(() => {
    window.setTimeout(startWorld, 0);
  });
}
