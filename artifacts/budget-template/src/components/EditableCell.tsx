import { useState, useRef, useEffect } from "react";
import { formatCurrency, cn } from "@/lib/utils";

interface EditableCellProps {
  value: number;
  onSave: (value: number) => void;
  isSaving: boolean;
  tabIndex?: number;
}

export function EditableCell({ value, onSave, isSaving, tabIndex }: EditableCellProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [editValue, setEditValue] = useState(value.toString());
  const inputRef = useRef<HTMLInputElement>(null);

  // Sync state when props change
  useEffect(() => {
    setEditValue(value.toString());
  }, [value]);

  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [isEditing]);

  const handleSave = () => {
    setIsEditing(false);
    const numValue = parseFloat(editValue);
    if (!isNaN(numValue) && numValue !== value) {
      onSave(numValue);
    } else {
      // Revert if invalid
      setEditValue(value.toString());
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSave();
    }
    if (e.key === 'Escape') {
      setIsEditing(false);
      setEditValue(value.toString());
    }
  };

  if (isEditing) {
    return (
      <div className="absolute inset-0 z-20">
        <input
          ref={inputRef}
          type="number"
          value={editValue}
          onChange={(e) => setEditValue(e.target.value)}
          onBlur={handleSave}
          onKeyDown={handleKeyDown}
          className="w-full h-full px-3 py-2 text-right bg-background border-2 border-primary outline-none focus:ring-4 focus:ring-primary/20 font-mono text-sm shadow-lg rounded-sm"
          disabled={isSaving}
        />
      </div>
    );
  }

  return (
    <div 
      className={cn(
        "w-full h-full min-h-[44px] px-3 py-2.5 flex items-center justify-end font-mono text-sm cursor-text group-hover:bg-primary/5 transition-colors relative",
        value === 0 ? "text-muted-foreground/40" : "text-foreground font-medium",
        isSaving && "opacity-50"
      )}
      onClick={() => !isSaving && setIsEditing(true)}
      tabIndex={tabIndex || 0}
      onFocus={() => !isSaving && setIsEditing(true)}
    >
      {value === 0 ? '-' : formatCurrency(value)}
      {/* Subtle hover indicator */}
      <div className="absolute inset-0 border-2 border-transparent group-hover:border-primary/20 pointer-events-none rounded-sm" />
    </div>
  );
}
