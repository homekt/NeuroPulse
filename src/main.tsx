/**
 * 程式名稱：main.tsx
 * 生成日期：2026-12-05
 * 生成時間：16:00
 * 程式用途：掛載 React 19 StrictMode 根節點與全域樣式表
 */

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
