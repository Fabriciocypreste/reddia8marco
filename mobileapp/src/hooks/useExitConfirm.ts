/**
 * useExitConfirm.ts — Hook that manages the TV exit-confirmation dialog.
 *
 * Extraído de LegacyApp.tsx para isolar a lógica de confirmação de saída da TV.
 */

import { useState, useEffect } from 'react';
import { Page } from '../types';
import { useSpatialNav } from './useSpatialNavigation';
import { playSelectSound, playBackSound } from '../utils/soundEffects';

interface UseExitConfirmOptions {
  currentPage: Page;
  onBack: () => void;
}

export function useExitConfirm({ currentPage, onBack }: UseExitConfirmOptions) {
  const [showExitConfirm, setShowExitConfirm] = useState(false);
  const { pushFocusTrap, popFocusTrap } = useSpatialNav();

  // Clear confirm when navigating away from Home
  useEffect(() => {
    if (currentPage !== Page.HOME) setShowExitConfirm(false);
  }, [currentPage]);

  // Trap focus inside modal when shown
  useEffect(() => {
    if (showExitConfirm) {
      pushFocusTrap('exit-confirm-modal');
      return () => popFocusTrap();
    }
  }, [showExitConfirm, pushFocusTrap, popFocusTrap]);

  const confirmExit = () => {
    playSelectSound();
    setShowExitConfirm(false);
    (window as any).__canExitApp = true;
  };

  const cancelExit = () => {
    playSelectSound();
    setShowExitConfirm(false);
  };

  const requestExit = () => {
    // Apenas mostrar confirmação se estiver em ambiente Android/TV
    // Em navegador web, não mostrar confirmação (permite navegação livre)
    const isCapacitor = !!(window as any).Capacitor;
    
    if (showExitConfirm) {
      (window as any).__canExitApp = true;
    } else if (isCapacitor) {
      // Apenas em Android/TV mostrar confirmação
      setShowExitConfirm(true);
    } else {
      // Em navegador web, permitir voltar sem confirmação
      (window as any).__canExitApp = true;
    }
  };

  return { showExitConfirm, setShowExitConfirm, confirmExit, cancelExit, requestExit };
}
