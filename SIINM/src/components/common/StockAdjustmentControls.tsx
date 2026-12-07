import React, { useState } from "react";
import {
  Building2,
  Check,
  Loader2,
  PackageCheck,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export interface StockAdjustmentItem {
  id: string | number;
  medicamento: string;
  clave_ssa?: string;
  lote: string;
  fecha_caducidad?: string;
  currentStock: number;
  newStock: number;
  clinicaNombre?: string;
}

interface StockInlineEditorProps {
  value: number;
  itemName: string;
  disabled?: boolean;
  onChange: (newValue: number) => void;
  onRequestConfirm: (resolvedValue: number) => void;
  onCancel: () => void;
}

/**
 * Control compacto en línea para ajustar el stock de una fila de tabla
 * con botones - / + y entrada directa por teclado (mismo comportamiento que Surtir Receta).
 */
export const StockInlineEditor: React.FC<StockInlineEditorProps> = ({
  value,
  itemName,
  disabled = false,
  onChange,
  onRequestConfirm,
  onCancel,
}) => {
  // null indica mostrar el valor numérico actual; "" permite vaciar temporalmente al escribir
  const [draftValue, setDraftValue] = useState<string | null>(null);
  const inputValue = draftValue ?? String(value);

  const stepValue = (delta: number) => {
    if (disabled) return;
    const base =
      draftValue === "" ? value : Math.max(0, parseInt(inputValue, 10) || 0);
    const next = Math.max(0, base + delta);
    onChange(next);
    setDraftValue(null);
  };

  const handleInputChange = (raw: string) => {
    if (!/^\d*$/.test(raw)) return;

    if (raw === "") {
      setDraftValue("");
      return;
    }

    const parsed = Math.max(0, parseInt(raw, 10) || 0);
    onChange(parsed);
    setDraftValue(null);
  };

  const resolveAndNormalize = (): number => {
    if (draftValue === "") {
      setDraftValue(null);
      return value;
    }
    const parsed = Math.max(0, parseInt(inputValue, 10) || 0);
    if (parsed !== value) {
      onChange(parsed);
    }
    setDraftValue(null);
    return parsed;
  };

  const handleConfirmTrigger = () => {
    if (disabled) return;
    const resolved = resolveAndNormalize();
    onRequestConfirm(resolved);
  };

  const currentNumeric =
    draftValue === "" ? value : Math.max(0, parseInt(inputValue, 10) || 0);

  return (
    <div className="flex items-center gap-1.5">
      <div className="flex items-center bg-white border border-slate-200 rounded-xl overflow-hidden shadow-2xs focus-within:border-blue-400 focus-within:ring-2 focus-within:ring-blue-500/20">
        <button
          type="button"
          onClick={() => stepValue(-1)}
          disabled={disabled || currentNumeric <= 0}
          title="Disminuir"
          className="px-2.5 py-1 text-slate-600 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed font-bold transition-colors cursor-pointer"
        >
          -
        </button>
        <input
          type="text"
          inputMode="numeric"
          aria-label={`Nuevo stock para ${itemName}`}
          disabled={disabled}
          value={inputValue}
          onFocus={(e) => e.currentTarget.select()}
          onChange={(e) => handleInputChange(e.target.value)}
          onBlur={() => resolveAndNormalize()}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              handleConfirmTrigger();
            } else if (e.key === "Escape") {
              e.preventDefault();
              onCancel();
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              stepValue(1);
            } else if (e.key === "ArrowDown") {
              e.preventDefault();
              stepValue(-1);
            }
          }}
          className="w-16 px-1.5 py-1 text-xs font-bold text-slate-800 text-center bg-transparent border-x border-slate-200 focus:outline-none focus:bg-blue-50/40"
        />
        <button
          type="button"
          onClick={() => stepValue(1)}
          disabled={disabled}
          title="Aumentar"
          className="px-2.5 py-1 text-slate-600 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed font-bold transition-colors cursor-pointer"
        >
          +
        </button>
      </div>

      <Button
        type="button"
        size="icon"
        variant="ghost"
        onClick={handleConfirmTrigger}
        disabled={disabled}
        title="Confirmar ajuste"
        className="h-8 w-8 text-emerald-600 hover:bg-emerald-50 hover:text-emerald-700"
      >
        {disabled ? (
          <Loader2 className="w-4 h-4 animate-spin" />
        ) : (
          <Check className="w-4 h-4" />
        )}
      </Button>

      <Button
        type="button"
        size="icon"
        variant="destructive"
        onClick={onCancel}
        disabled={disabled}
        title="Cancelar edición"
        className="h-8 w-8"
      >
        <X className="w-4 h-4" />
      </Button>
    </div>
  );
};

interface StockAdjustConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  item: StockAdjustmentItem | null;
  isSubmitting: boolean;
  onConfirm: () => void;
}

/**
 * Diálogo de confirmación de ajuste de stock con el mismo diseño que Entrada de Insumos y Surtir Receta.
 */
export const StockAdjustConfirmDialog: React.FC<
  StockAdjustConfirmDialogProps
> = ({ open, onOpenChange, item, isSubmitting, onConfirm }) => {
  if (!item) return null;

  const diff = item.newStock - item.currentStock;
  const diffStyles =
    diff > 0
      ? {
          box: "bg-emerald-50/50 border-emerald-100",
          text: "text-emerald-700",
          label: `+${diff}`,
        }
      : diff < 0
        ? {
            box: "bg-amber-50/60 border-amber-200/70",
            text: "text-amber-700",
            label: `${diff}`,
          }
        : {
            box: "bg-slate-50 border-slate-200",
            text: "text-slate-600",
            label: "0",
          };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base md:text-lg font-bold text-slate-800">
            <PackageCheck className="w-5 h-5 text-blue-600" />
            <span>Confirmar Ajuste de Stock</span>
          </DialogTitle>
          <DialogDescription className="text-xs text-slate-500">
            Verifica el nuevo stock del insumo antes de aplicarlo al inventario
            y registrarlo en la bitácora.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          {/* Tarjeta de Clínica y tipo de movimiento */}
          {item.clinicaNombre && (
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-lg bg-blue-100 text-blue-700 shrink-0">
                    <Building2 className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                      Clínica
                    </span>
                    <span className="text-xs font-bold text-slate-800">
                      {item.clinicaNombre}
                    </span>
                  </div>
                </div>

                <Badge className="bg-blue-600 text-white text-[10px] self-start sm:self-center">
                  Ajuste de inventario
                </Badge>
              </div>
            </div>
          )}

          {/* Resumen de cambio de existencias */}
          <div className="grid grid-cols-3 gap-3">
            <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-xl">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                Stock Actual
              </span>
              <span className="text-base font-extrabold text-slate-700">
                {item.currentStock} piezas
              </span>
            </div>
            <div className="p-2.5 bg-blue-50/50 border border-blue-100 rounded-xl">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                Nuevo Stock
              </span>
              <span className="text-base font-extrabold text-blue-700">
                {item.newStock} piezas
              </span>
            </div>
            <div className={`p-2.5 border rounded-xl ${diffStyles.box}`}>
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                Diferencia
              </span>
              <span className={`text-base font-extrabold ${diffStyles.text}`}>
                {diffStyles.label} piezas
              </span>
            </div>
          </div>

          {/* Tabla de detalle del insumo */}
          <div>
            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
              Detalle del Insumo
            </p>
            <ScrollArea className="max-h-56 border border-slate-200 rounded-xl overflow-hidden">
              <Table>
                <TableHeader className="bg-slate-100/70 sticky top-0">
                  <TableRow>
                    <TableHead className="text-[11px] font-bold text-slate-700">
                      Medicamento
                    </TableHead>
                    <TableHead className="text-[11px] font-bold text-slate-700">
                      Clave SSA
                    </TableHead>
                    <TableHead className="text-[11px] font-bold text-slate-700">
                      Lote
                    </TableHead>
                    <TableHead className="text-[11px] font-bold text-slate-700">
                      Caducidad
                    </TableHead>
                    <TableHead className="text-[11px] font-bold text-slate-700 text-right">
                      Nuevo Stock
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  <TableRow className="text-xs hover:bg-slate-50/60">
                    <TableCell className="font-semibold text-slate-800">
                      {item.medicamento}
                    </TableCell>
                    <TableCell className="font-mono text-slate-500 text-[11px]">
                      {item.clave_ssa || "Sin clave"}
                    </TableCell>
                    <TableCell className="font-mono font-bold text-slate-700">
                      {item.lote}
                    </TableCell>
                    <TableCell className="text-slate-600">
                      {item.fecha_caducidad || "N/A"}
                    </TableCell>
                    <TableCell className="text-right font-extrabold text-blue-600">
                      {item.newStock} pzas
                    </TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            </ScrollArea>
          </div>
        </div>

        <DialogFooter className="gap-2 sm:gap-0 pt-2 border-t border-slate-100">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isSubmitting}
          >
            Cancelar
          </Button>
          <Button
            type="button"
            onClick={onConfirm}
            disabled={isSubmitting}
            className="bg-blue-600 hover:bg-blue-700 text-white font-bold gap-2"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Guardando...</span>
              </>
            ) : (
              <>
                <Check className="w-4 h-4" />
                <span>Confirmar Ajuste</span>
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
