"use client";

import type { User } from "@supabase/supabase-js";

import { useState, useEffect, useCallback } from "react";
import { Trash2, Fingerprint, Plus, Check, X } from "lucide";
import { Fingerprint as FingerprintIcon } from "lucide-react";
import { toast } from "react-toastify";
import {
  ModalShell,
  ModalField,
  ModalLabel,
  ModalInput,
  ModalFooter,
  ModalConfirmDelete,
} from "@/components/ui/general-modal";
import { SigetActionButton, sigetAccent } from "@/components/ui/siget-action-button";
import { formatFechaHora24Gt } from "@/lib/fechas-gt";
import {
  getRegistrationOptions,
  verifyRegistration,
  getPasskeys,
  removePasskey,
  PasskeyDevice,
} from "@/components/(base)/(auth)/login/passkeys/passkeys-actions";
import { startRegistration } from "@simplewebauthn/browser";

interface PassKeysModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: User | null;
}

export default function ModalPasskeys({
  isOpen,
  onClose,
  user,
}: PassKeysModalProps) {
  const [passkeys, setPasskeys] = useState<PasskeyDevice[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [passkeyToDelete, setPasskeyToDelete] = useState<{
    id: string;
    name: string;
  } | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [deviceName, setDeviceName] = useState("");
  const passkeyCount = passkeys.length;

  const fetchPasskeys = useCallback(async () => {
    if (!user) return;
    const data = await getPasskeys();
    setPasskeys(data);
  }, [user]);

  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    void (async () => {
      if (!user) return;
      const data = await getPasskeys();
      if (!cancelled) {
        setPasskeys(data);
        setShowAddForm(false);
        setDeviceName("");
        setPasskeyToDelete(null);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isOpen, user]);

  const confirmDeletePasskey = async () => {
    if (!passkeyToDelete) return;
    setIsDeleting(true);
    try {
      const ok = await removePasskey(passkeyToDelete.id);
      if (ok) {
        setPasskeys((prev) => prev.filter((p) => p.id !== passkeyToDelete.id));
        toast.success("Dispositivo eliminado.");
        setPasskeyToDelete(null);
      } else {
        toast.error("No se pudo eliminar el dispositivo.");
      }
    } finally {
      setIsDeleting(false);
    }
  };

  const handleRegisterPasskey = async () => {
    if (passkeyCount >= 3) {
      toast.warn("Solo puedes tener un máximo de 3 dispositivos seguros.");
      return;
    }

    if (!deviceName.trim()) {
      toast.warn("Ingresa un nombre para el dispositivo.");
      return;
    }

    setIsLoading(true);
    try {
      const options = await getRegistrationOptions();
      const attestation = await startRegistration({ optionsJSON: options });
      await verifyRegistration(attestation, deviceName);

      toast.success("¡Dispositivo registrado correctamente!");
      setDeviceName("");
      setShowAddForm(false);
      await fetchPasskeys();
    } catch (err: unknown) {
      const error = err as { name?: string; message?: string };
      console.error(err);
      if (error.name === "NotAllowedError") {
        toast.warn("Registro cancelado por el usuario.");
      } else {
        toast.error(error.message || "Error al registrar el dispositivo.");
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <ModalShell
      isOpen={isOpen}
      onClose={onClose}
      title={passkeyToDelete ? "Eliminar dispositivo" : "Acceso Biométrico / PIN"}
      subtitle={
        passkeyToDelete
          ? undefined
          : "Inicia sesión sin contraseña usando huella, rostro o PIN."
      }
      maxWidth="max-w-md"
    >
      {passkeyToDelete ? (
        <ModalConfirmDelete
          title="¿Eliminar dispositivo?"
          itemDetails={{ nombre: passkeyToDelete.name }}
          description="Se revocará el acceso biométrico o PIN desde este dispositivo."
          warningText="Tendrás que registrarlo nuevamente si deseas volver a usarlo."
          confirmText="Eliminar"
          pending={isDeleting}
          onConfirm={confirmDeletePasskey}
          onCancel={() => setPasskeyToDelete(null)}
        />
      ) : (
        <div className="space-y-4">
          {passkeys.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 text-center text-texto-tenue">
              <FingerprintIcon className="size-12 mb-3 opacity-20" />
              <p className="text-sm font-medium">No hay dispositivos registrados.</p>
              <p className="text-xs opacity-70 mt-1 max-w-[250px]">
                Añade tu huella, rostro o PIN para iniciar sesión de forma rápida
                y segura.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {passkeys.map((pk) => (
                <div
                  key={pk.id}
                  className="flex items-center justify-between p-4 rounded-xl bg-background border border-border/50"
                >
                  <div className="flex flex-col min-w-0">
                    <span className="text-sm font-bold text-foreground truncate">
                      {pk.device_name}
                    </span>
                    <span className="text-xs text-texto-tenue mt-0.5">
                      {formatFechaHora24Gt(pk.created_at)}
                    </span>
                  </div>
                  <SigetActionButton
                    label="Quitar"
                    accentColor={sigetAccent.quitar}
                    morphFrom={Trash2}
                    morphTo={Trash2}
                    morphOnHover={false}
                    onClick={() =>
                      setPasskeyToDelete({ id: pk.id, name: pk.device_name })
                    }
                    className="w-auto shrink-0"
                  />
                </div>
              ))}
            </div>
          )}

          {showAddForm ? (
            <div className="space-y-3 pt-2 border-t border-border/50">
              <ModalField>
                <ModalLabel htmlFor="passkey-add-name">
                  Nombre del dispositivo
                </ModalLabel>
                <ModalInput
                  id="passkey-add-name"
                  type="text"
                  placeholder="Ej. Mi iPhone"
                  value={deviceName}
                  onChange={(e) => setDeviceName(e.target.value)}
                  disabled={isLoading}
                  autoFocus
                />
              </ModalField>
              <ModalFooter>
                <SigetActionButton
                  label="Cancelar"
                  accentColor={sigetAccent.cancelar}
                  morphFrom={X}
                  morphTo={X}
                  morphOnHover={false}
                  onClick={() => {
                    setShowAddForm(false);
                    setDeviceName("");
                  }}
                  disabled={isLoading}
                  className="w-auto shrink-0"
                />
                <SigetActionButton
                  label={isLoading ? "Esperando" : "Registrar"}
                  accentColor={sigetAccent.crear}
                  morphFrom={Fingerprint}
                  morphTo={Check}
                  onClick={handleRegisterPasskey}
                  disabled={isLoading || !deviceName.trim()}
                  ariaBusy={isLoading}
                  className="w-auto shrink-0"
                />
              </ModalFooter>
            </div>
          ) : (
            <SigetActionButton
              label="Agregar"
              accentColor={sigetAccent.crear}
              morphFrom={Plus}
              morphTo={Fingerprint}
              onClick={() => {
                if (passkeyCount >= 3) {
                  toast.warn(
                    "Has alcanzado el límite de 3 dispositivos. Elimina uno para agregar otro.",
                  );
                  return;
                }
                setShowAddForm(true);
              }}
              disabled={isLoading || passkeyCount >= 3}
              className="w-full"
            />
          )}

          {passkeyCount >= 3 && !showAddForm && (
            <p className="text-etiqueta text-center text-texto-tenue px-2">
              Has alcanzado el límite de 3 dispositivos. Elimina uno para
              agregar otro.
            </p>
          )}
        </div>
      )}
    </ModalShell>
  );
}
