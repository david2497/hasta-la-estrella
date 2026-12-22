import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// Rutas relativas: GitHub Pages sirve el juego en /hasta-la-estrella/, no en la raíz.
export default defineConfig({ base: './', plugins: [react()] });
