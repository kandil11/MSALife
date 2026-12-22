'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useAuth } from './AuthContext';

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (config: Record<string, unknown>) => void;
          renderButton: (el: HTMLElement, options: Record<string, unknown>) => void;
        };
      };
    };
  }
}

interface GoogleMsaButtonProps {
  onSuccess: () => void;
  onError: (msg: string) => void;
}

export function GoogleMsaButton({ onSuccess, onError }: GoogleMsaButtonProps) {
  const { loginWithGoogle } = useAuth();
  const buttonRef = useRef<HTMLDivElement>(null);
  const [busy, setBusy] = useState(false);
  const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;

  useEffect(() => {
    if (!clientId || !buttonRef.current) return;

    const initGoogle = () => {
      if (!window.google?.accounts?.id || !buttonRef.current) return;
      buttonRef.current.innerHTML = '';
      window.google.accounts.id.initialize({
        client_id: clientId,
        hd: 'msa.edu.eg',
        callback: async (response: { credential?: string }) => {
          if (!response?.credential) {
            onError('Google did not return a sign-in credential.');
            return;
          }
          setBusy(true);
          const result = await loginWithGoogle(response.credential);
          setBusy(false);
          if (result.ok) {
            onSuccess();
          } else {
            onError(result.error || 'Only official @msa.edu.eg Google accounts are allowed.');
          }
        },
      });
      window.google.accounts.id.renderButton(buttonRef.current, {
        theme: 'outline',
        size: 'large',
        text: 'continue_with',
        shape: 'pill',
        width: 360,
      });
    };

    if (window.google?.accounts?.id) {
      initGoogle();
      return;
    }

    const existing = document.getElementById('google-gsi-script');
    if (existing) {
      existing.addEventListener('load', initGoogle);
      return () => existing.removeEventListener('load', initGoogle);
    }

    const script = document.createElement('script');
    script.id = 'google-gsi-script';
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = initGoogle;
    document.head.appendChild(script);
  }, [clientId, loginWithGoogle, onSuccess, onError]);

  if (!clientId) {
    return (
      <div className="rounded-xl border border-border bg-muted/50 px-3.5 py-2.5 text-center text-xs text-muted-foreground">
        <p className="font-medium text-foreground">MSA Google Sign-In (@msa.edu.eg only)</p>
        <p className="text-[11px] mt-0.5">
          Add <code className="font-mono">NEXT_PUBLIC_GOOGLE_CLIENT_ID</code> to enable 1-click MSA
          Google login.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-1.5">
      <div className="flex justify-center">
        <div ref={buttonRef} className={busy ? 'opacity-60 pointer-events-none' : ''} />
      </div>
      <p className="text-center text-[11px] text-muted-foreground">
        Restricted to official <strong className="text-foreground">@msa.edu.eg</strong> accounts
      </p>
    </div>
  );
}
