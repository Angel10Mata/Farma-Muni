"use client";

import { useState } from "react";
import { Check, Plus, Save, X } from "lucide";
import { toast } from "react-toastify";
import {
  ModalCancelButton,
  ModalField,
  ModalFooter,
  ModalForm,
  ModalInput,
  ModalLabel,
  ModalShell,
  ModalTextarea,
} from "@/components/ui/general-modal";
import { actionErrorMessage } from "@/components/ui/modal-toast";
import { SigetActionButton, sigetAccent } from "@/components/ui/siget-action-button";
import { useGuardarCatalogoInventario } from "../lib/hooks";

export interface CrearCatalogoProps {
  isOpen?: boolean;
  onClose: () => void;
  onSuccess: () => void;
  onAgregarGenerico?: (catalogoId: string, catalogoNombre: string) => void;
}

export function CrearCatalogo({
  isOpen = true,
  onClose,
  onSuccess,
  onAgregarGenerico,
}: CrearCatalogoProps) {
  const [nombre, setNombre] = useState("");
  const [descripcion, setDescripcion] = useState("");
  const [creado, setCreado] = useState<{ id: string; nombre: string } | null>(null);
  const { mutateAsync: guardarCatalogo, isPending } = useGuardarCatalogoInventario();

  const cerrar = () => {
    setNombre("");
    setDescripcion("");
    setCreado(null);
    onClose();
  };

  const guardar = async () => {
    const trimmed = nombre.trim();
    if (trimmed.length < 2) {
      toast.warn("Indica el nombre del principio activo (mínimo 2 caracteres).");
      return;
    }
    try {
      const descTrim = descripcion.trim();
      const res = await guardarCatalogo({
        data: {
          nombre: trimmed,
          descripcion: descTrim.length > 0 ? descTrim : null,
          activo: true,
        },
      });
      const id = res.id;
      toast.success(`«${trimmed}» quedó registrado en el catálogo.`);
      onSuccess();
      setNombre("");
      setDescripcion("");
      if (onAgregarGenerico && id) {
        setCreado({ id, nombre: trimmed });
      } else {
        cerrar();
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : undefined;
      const detail = (err as Error & { detail?: string }).detail;
      toast.error(
        actionErrorMessage({ error: message, detail }, "No se pudo guardar el catálogo."),
      );
    }
  };

  if (!isOpen) return null;

  return (
    <ModalShell
      isOpen={isOpen}
      onClose={cerrar}
      title={creado ? "¿Agregar concentración y forma?" : "Registrar producto de catálogo"}
      maxWidth="max-w-md"
    >
      {creado ? (
        <div className="space-y-4">
          <p className="text-sm text-texto-secundario">
            «{creado.nombre}» ya está registrado. Opcionalmente puedes definir su
            concentración y forma farmacéutica ahora o más tarde desde Inventario.
          </p>
          <ModalFooter className="justify-between gap-2">
            <SigetActionButton
              label="Cerrar"
              accentColor={sigetAccent.cancelar}
              morphFrom={X}
              morphTo={X}
              morphOnHover={false}
              onClick={cerrar}
              className="w-auto shrink-0"
            />
            <SigetActionButton
              label="Agregar"
              accentColor={sigetAccent.crear}
              morphFrom={Plus}
              morphTo={Check}
              onClick={() => {
                const target = creado;
                setCreado(null);
                onAgregarGenerico?.(target.id, target.nombre);
              }}
              className="w-auto shrink-0"
            />
          </ModalFooter>
        </div>
      ) : (
        <ModalForm onSubmit={(e) => e.preventDefault()} className="space-y-4">
          <ModalField>
            <ModalLabel htmlFor="cat-nombre">Nombre del catálogo *</ModalLabel>
            <ModalInput
              id="cat-nombre"
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              placeholder="Ej. Neomicina"
              autoFocus
            />
          </ModalField>
          <ModalField>
            <ModalLabel htmlFor="cat-descripcion">Descripción</ModalLabel>
            <ModalTextarea
              id="cat-descripcion"
              value={descripcion}
              onChange={(e) => setDescripcion(e.target.value)}
              placeholder="Comentario o notas sobre este catálogo (opcional)"
              rows={3}
            />
          </ModalField>
          <ModalFooter className="justify-between gap-2">
            <ModalCancelButton onClick={cerrar} />
            <SigetActionButton
              label="Guardar"
              accentColor={sigetAccent.guardar}
              morphFrom={Save}
              morphTo={Check}
              type="button"
              disabled={isPending}
              onClick={() => void guardar()}
              className="w-auto shrink-0"
            />
          </ModalFooter>
        </ModalForm>
      )}
    </ModalShell>
  );
}
