"use client";

import { useState } from "react";
import { toast } from "react-toastify";
import {
  ModalCancelButton,
  ModalField,
  ModalFooter,
  ModalForm,
  ModalInput,
  ModalLabel,
  ModalShell,
  ModalSubmit,
  modalActionMessage,
  modalFieldClass,
} from "@/components/ui/general-modal";
import { cn } from "@/lib/utils";
import { useEditarCliente } from "../lib/hooks";
import type { Cliente, ClienteInput } from "../lib/zod";

const AREA_CODES = ["+502", "+503", "+504", "+505", "+506", "+507", "+52", "+1"] as const;

interface EditarClienteProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  cliente: Cliente | null;
}

function parseClienteTelefono(telefonoRaw: string | null | undefined): {
  areaCode: (typeof AREA_CODES)[number];
  telefono: string;
} {
  if (!telefonoRaw || telefonoRaw === "No registrado") {
    return { areaCode: "+502", telefono: "" };
  }
  const telStr = telefonoRaw.trim();
  const match = telStr.match(/^(\+\d{1,4})\s?(.*)$/);
  if (match) {
    const code = AREA_CODES.find((c) => c === match[1]) ?? "+502";
    return { areaCode: code, telefono: match[2] };
  }
  return { areaCode: "+502", telefono: telStr };
}

function EditarClienteForm({
  onClose,
  onSuccess,
  cliente,
}: {
  onClose: () => void;
  onSuccess: () => void;
  cliente: Cliente;
}) {
  const initialTel = parseClienteTelefono(cliente.telefono);
  const [nombre, setNombre] = useState(cliente.nombre || "");
  const [email, setEmail] = useState(
    cliente.email === "No registrado" ? "" : cliente.email || "",
  );
  const [telefono, setTelefono] = useState(initialTel.telefono);
  const [areaCode, setAreaCode] = useState<(typeof AREA_CODES)[number]>(
    initialTel.areaCode,
  );
  const [direccion, setDireccion] = useState(
    cliente.direccion === "No registrada" ? "" : cliente.direccion || "",
  );
  const [nit, setNit] = useState(cliente.nit === "C/F" ? "" : cliente.nit || "");
  const [validationError, setValidationError] = useState<string | null>(null);

  const { mutateAsync: editarCliente, isPending } = useEditarCliente();

  const handleClose = () => {
    setValidationError(null);
    onClose();
  };

  const buildInput = (): ClienteInput => ({
    nombre: nombre.trim(),
    email: email.trim(),
    telefono: telefono.trim() ? `${areaCode} ${telefono.trim()}` : "",
    direccion: direccion.trim(),
    nit: nit.trim(),
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError(null);

    if (!nombre.trim()) {
      setValidationError("El nombre es requerido");
      return;
    }

    try {
      await editarCliente({ id: cliente.id, data: buildInput() });
      toast.success("Cliente actualizado correctamente.");
      onSuccess();
      handleClose();
    } catch (err: unknown) {
      const code = err instanceof Error ? err.message : undefined;
      toast.error(modalActionMessage(code, "No se pudo actualizar el cliente."));
    }
  };

  return (
    <ModalForm onSubmit={handleSubmit}>
      <ModalField>
        <ModalLabel htmlFor="editar-cliente-nombre">Nombre Completo *</ModalLabel>
        <ModalInput
          id="editar-cliente-nombre"
          value={nombre}
          onChange={(e) => setNombre(e.target.value)}
          required
        />
        {validationError ? (
          <p className="text-xs font-bold text-red-500">{validationError}</p>
        ) : null}
      </ModalField>

      <ModalField>
        <ModalLabel htmlFor="editar-cliente-email">Correo Electrónico</ModalLabel>
        <ModalInput
          id="editar-cliente-email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
      </ModalField>

      <ModalField>
        <ModalLabel htmlFor="editar-cliente-telefono">Teléfono</ModalLabel>
        <div className="flex gap-2">
          <select
            value={areaCode}
            onChange={(e) => setAreaCode(e.target.value as (typeof AREA_CODES)[number])}
            className={cn(
              "h-10 w-24 shrink-0 rounded-lg bg-transparent px-2 text-sm text-foreground outline-none transition-colors focus-visible:outline-none",
              modalFieldClass,
            )}
          >
            {AREA_CODES.map((code) => (
              <option key={code} value={code}>
                {code}
              </option>
            ))}
          </select>
          <ModalInput
            id="editar-cliente-telefono"
            value={telefono}
            onChange={(e) => setTelefono(e.target.value)}
            className="flex-1"
          />
        </div>
      </ModalField>

      <ModalField>
        <ModalLabel htmlFor="editar-cliente-direccion">Dirección</ModalLabel>
        <ModalInput
          id="editar-cliente-direccion"
          value={direccion}
          onChange={(e) => setDireccion(e.target.value)}
        />
      </ModalField>

      <ModalField>
        <ModalLabel htmlFor="editar-cliente-nit">NIT</ModalLabel>
        <ModalInput
          id="editar-cliente-nit"
          value={nit}
          onChange={(e) => setNit(e.target.value)}
        />
      </ModalField>

      <ModalFooter>
        <ModalCancelButton onClick={handleClose} disabled={isPending} />
        <ModalSubmit disabled={isPending} />
      </ModalFooter>
    </ModalForm>
  );
}

export function EditarCliente({ isOpen, onClose, onSuccess, cliente }: EditarClienteProps) {
  return (
    <ModalShell
      isOpen={isOpen}
      onClose={onClose}
      title="Editar Cliente"
      subtitle="Actualización de datos"
      maxWidth="max-w-md"
    >
      {isOpen && cliente ? (
        <EditarClienteForm
          key={`${cliente.id}-${isOpen}`}
          cliente={cliente}
          onClose={onClose}
          onSuccess={onSuccess}
        />
      ) : null}
    </ModalShell>
  );
}
